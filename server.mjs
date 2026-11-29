import { organizerRoute } from './organizador.mjs';
import { sendReceipt } from './comprovante.mjs';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dir = process.env.DATA_DIR || path.join(root, 'data');
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(path.join(dir, 'convites.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS guests (owner TEXT PRIMARY KEY, name TEXT NOT NULL, confirmed TEXT NOT NULL, paid TEXT, receipt BLOB, mime TEXT)');
if (!db.prepare('PRAGMA table_info(guests)').all().some(column => column.name === 'phone')) {
  db.exec('ALTER TABLE guests ADD COLUMN phone TEXT');
}
const assets = new Map([['/', ['index.html','text/html; charset=utf-8']], ['/style.css',['style.css','text/css']], ['/app.js',['app.js','text/javascript']], ['/brasa.jpg',['brasa.jpg','image/jpeg']]]);
function fail(status, message) { throw Object.assign(new Error(message), {status}); }
async function body(req, limit) {
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail(413, 'O arquivo ultrapassa o tamanho permitido.');
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}
const server = http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options','nosniff');
    if (url === '/organizador' || url.startsWith('/organizador/')) {
      await organizerRoute(req,res,url,db,body);
      return;
    }
    if (req.method === 'GET' && assets.has(url)) {
      const [file,type] = assets.get(url);
      res.setHeader('Content-Type',type);
      return res.end(readFileSync(path.join(root,'public',file)));
    }
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    let session = /(?:^|; )convite=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
    if (!session && url === '/api/lista' && req.method === 'GET') {
      session = randomBytes(32).toString('hex');
      res.setHeader('Set-Cookie','convite='+session+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000'+(process.env.COOKIE_SECURE === '1' ? '; Secure' : ''));
    }
    if (!session) fail(403,'Reabra o convite e permita os cookies para continuar.');
    const owner = createHash('sha256').update(session).digest('hex');
    if (req.method === 'GET' && url === '/api/comprovante') {
      const file = db.prepare('SELECT mime,receipt FROM guests WHERE owner=? AND paid IS NOT NULL').get(owner);
      sendReceipt(res,file,'meu-comprovante');
      return;
    }
    if (req.method === 'POST' && req.headers['x-convite'] !== '1') fail(403,'Pedido inválido.');
    if (req.method === 'POST' && url === '/api/confirmar') {
      const raw = await body(req,1024);
      let entry;
      try { entry = JSON.parse(raw.toString('utf8')); }
      catch { fail(400,'Informe seu nome.'); }
      const name = typeof entry?.name === 'string' ? entry.name.trim().replace(/\s+/gu,' ') : '';
      if (!name || name.length > 80 || /[\p{Cc}\p{Cf}]/u.test(name)) fail(400,'Use um nome de até 80 caracteres.');
      db.prepare('INSERT INTO guests(owner,name,confirmed) VALUES(?,?,?) ON CONFLICT(owner) DO NOTHING').run(owner,name,new Date().toISOString());
    } else if (req.method === 'POST' && url === '/api/pagamento') {
      const guest = db.prepare('SELECT paid FROM guests WHERE owner=?').get(owner);
      if (!guest) fail(403,'Confirme sua presença primeiro.');
      if (!guest.paid) {
        db.prepare('UPDATE guests SET paid=? WHERE owner=? AND paid IS NULL').run(new Date().toISOString(),owner);
      }
    } else if (!(req.method === 'GET' && url === '/api/lista')) fail(404,'Página não encontrada.');
    const guests = db.prepare('SELECT name,confirmed,paid,owner=? AS mine,(owner=? AND receipt IS NOT NULL) AS myReceipt FROM guests ORDER BY confirmed,rowid').all(owner,owner);
    res.end(JSON.stringify(guests));
  } catch (error) {
    res.statusCode = error.status || 500;
    res.end(JSON.stringify({error:error.status ? error.message : 'Não foi possível concluir. Tente novamente.'}));
  }
});
server.listen(Number(process.env.PORT || 3000), () => console.log('Convite disponível na porta '+server.address().port));
