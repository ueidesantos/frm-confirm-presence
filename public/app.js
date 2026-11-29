const el = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat('pt-BR', {timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'medium',hour12:false});
const stamp = iso => clock.format(new Date(iso)).replace(',','');
let busy = false;
async function request(url, options) {
  const response = await fetch('/api/'+url,options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
function render(guests) {
  const mine = guests.find(guest => guest.mine);
  el('count').textContent = guests.length;
  el('rsvp').hidden = Boolean(mine);
  el('payment').hidden = !mine || Boolean(mine.paid);
  if (mine) {
    el('title').textContent = 'Presença confirmada!';
    el('intro').textContent = mine.paid ? mine.name+', seu comprovante foi recebido. Status: pago.' : mine.name+', você está na lista. Já pagou? Envie o comprovante abaixo.';
  }
  const people = el('people');
  people.replaceChildren();
  if (!guests.length) {
    people.innerHTML = '<div class="empty"><strong>A lista está aberta</strong><small>Seja a primeira pessoa a confirmar presença.</small></div>';
  }
  const lines = ['🔥 Aniversário Jr · DIA 12/12/2026','Lista de presença',''];
  for (const guest of guests) {
    const row = document.createElement('div');
    row.className = 'guest';
    const name = document.createElement('strong');
    name.textContent = guest.name;
    const time = document.createElement('small');
    time.textContent = 'Confirmado em '+stamp(guest.confirmed);
    const payment = document.createElement('small');
    payment.textContent = guest.paid ? 'Pago em '+stamp(guest.paid) : 'Pagamento pendente';
    row.append(name,time,payment);
    people.append(row);
    lines.push(guest.name+' → '+time.textContent+' | '+(guest.paid ? '*PAGO* em '+stamp(guest.paid) : 'Pagamento pendente'));
  }
  el('share').hidden = !guests.length;
  el('share').href = 'https://wa.me/?text='+encodeURIComponent(lines.join('\n'));
}
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    render(await request('lista'));
    el('confirm').disabled = false;
  } catch {
    el('status').textContent = 'Falha ao atualizar a lista. Confira a conexão.';
  } finally { busy = false; }
}
async function submit(event) {
  event.preventDefault();
  if (busy) return;
  const form = event.currentTarget;
  const confirming = form.id === 'rsvp';
  const value = confirming ? el('nome').value.trim() : el('receipt').files[0];
  if (!value || value.size > 5*1024*1024) {
    el('status').textContent = confirming ? 'Informe seu nome.' : 'Escolha um arquivo de até 5 MB.';
    return;
  }
  let payload = value;
  if (confirming) {
    const input = el('celular');
    const phone = input.value.replace(/[ ()-]/g,'');
    if (!/^(?:\+?55)?[1-9][0-9]9[0-9]{8}$/.test(phone)) {
      input.setCustomValidity('Informe um celular com DDD, como (11) 91234-5678.');
      input.reportValidity();
      return;
    }
    payload = JSON.stringify({name:value, phone});
  }
  busy = true;
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    render(await request(confirming ? 'confirmar' : 'comprovante',{method:'POST',headers:{'X-Convite':'1'},body:payload}));
    el('status').textContent = 'Lista atualizada. Compartilhe no grupo pelo botão do WhatsApp.';
  } catch (error) {
    el('status').textContent = error.message;
  } finally { busy = false; button.disabled = false; }
}
el('celular').addEventListener('input', event => event.target.setCustomValidity(''));
el('rsvp').addEventListener('submit',submit);
el('payment').addEventListener('submit',submit);
await refresh();
setInterval(() => { if (!document.hidden) refresh(); },15000);
