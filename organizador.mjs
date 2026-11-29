import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

const base = '/organizador';
const lifetime = 8 * 60 * 60;
const types = new Map([['image/jpeg','jpg'], ['image/png','png'], ['application/pdf','pdf']]);
const clock = new Intl.DateTimeFormat('pt-BR', {
  timeZone:'America/Sao_Paulo', dateStyle:'short', timeStyle:'medium', hour12:false
});

function equal(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a,b);
}

function signature(secret, expires) {
  return createHmac('sha256', secret).update('organizador:' + expires).digest('hex');
}

function validSession(cookie, secret, now) {
  const match = /(?:^|;\s*)organizador=(\d{1,12})\.([a-f0-9]{64})(?:;|$)/.exec(cookie);
  return match && Number(match[1]) > now && equal(signature(secret,match[1]),match[2]);
}

function escapeHtml(value) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'","&#39;");
}

function guestCard(guest) {
  const name = escapeHtml(guest.name);
  const url = base + '/comprovantes/' + guest.id;
  const paid = guest.paid ? 'Pago em ' + clock.format(new Date(guest.paid)) : 'Pagamento pendente';
  let receipt = '';
  if (guest.paid && types.has(guest.mime)) {
    receipt = guest.mime === 'application/pdf'
      ? '<a class="document" href="'+url+'">Baixar comprovante em PDF</a>'
      : '<a class="preview" href="'+url+'" target="_blank" rel="noopener"><img loading="lazy" src="'+url+'" alt="Abrir comprovante de '+name+' em tamanho original"></a>';
  }
  return '<article><h2>'+name+'</h2><p>Confirmado em '+clock.format(new Date(guest.confirmed))+
    '</p><p class="payment">'+paid+'</p>'+receipt+'</article>';
}

function page(content) {
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Organizador · Aniversário Jr</title><link rel="stylesheet" href="/organizador/estilo.css">'+
    '<script src="/organizador/acesso.js" defer></script></head><body><main><header><p>Aniversário Jr · 12/12/2026</p>'+
    '<h1>Área do organizador</h1></header>'+content+'</main></body></html>';
}

export async function organizerRoute(req,res,url,db,readBody) {
  const secret = (process.env.ORGANIZER_KEY || '').trim();
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if (!/^[a-f0-9]{64}$/.test(secret)) { res.writeHead(404).end(); return; }

  const now = Math.floor(Date.now()/1000);
  const authorized = validSession(req.headers.cookie || '',secret,now);
  if (req.method === 'GET' && url === base) {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    if (!authorized) {
      res.writeHead(401).end(page('<p id="message" role="status">Para acessar, abra seu link privado de organizador.</p>'));
      return;
    }
    const guests = db.prepare('SELECT rowid AS id,name,confirmed,paid,mime FROM guests ORDER BY confirmed,rowid').all();
    res.end(page('<p>'+guests.length+' '+(guests.length === 1 ? 'presença confirmada' : 'presenças confirmadas')+'</p>'+
      '<div class="guests">'+guests.map(guestCard).join('')+'</div>'));
    return;
  }
  if (req.method === 'GET' && [base+'/acesso.js',base+'/estilo.css'].includes(url)) {
    const js = url.endsWith('.js');
    res.setHeader('Content-Type',js ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8');
    res.end(readFileSync(new URL(js ? './public/organizador.js' : './public/organizador.css',import.meta.url)));
    return;
  }
  if (req.method === 'POST' && url === base+'/sessao') {
    if (req.headers['x-organizador'] !== '1' || !equal((await readBody(req,128)).toString('utf8'),secret)) {
      res.writeHead(403).end();
      return;
    }
    const expires = String(now+lifetime);
    const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
    res.setHeader('Set-Cookie','organizador='+expires+'.'+signature(secret,expires)+'; Path=/organizador; HttpOnly; SameSite=Strict; Max-Age='+lifetime+secure);
    res.writeHead(204).end();
    return;
  }
  if (!authorized) { res.writeHead(403).end(); return; }
  const match = /^\/organizador\/comprovantes\/([1-9]\d{0,14})$/.exec(url);
  if (req.method === 'GET' && match) {
    const file = db.prepare('SELECT mime,receipt FROM guests WHERE rowid=? AND paid IS NOT NULL').get(Number(match[1]));
    if (file?.receipt && types.has(file.mime)) {
      res.setHeader('Content-Type',file.mime);
      res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox; frame-ancestors 'none'");
      const disposition = file.mime === 'application/pdf' ? 'attachment' : 'inline';
      res.setHeader('Content-Disposition',disposition+'; filename="comprovante-'+match[1]+'.'+types.get(file.mime)+'"');
      res.end(file.receipt);
      return;
    }
  }
  res.writeHead(404).end();
}
