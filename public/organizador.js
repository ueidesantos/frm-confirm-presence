async function enter() {
  const key = location.hash.slice(1);
  if (!key) return;
  history.replaceState(null,'',location.pathname);
  const message = document.getElementById('message');
  try {
    const response = await fetch('/organizador/sessao', {
      method:'POST', headers:{'X-Organizador':'1'}, body:key
    });
    if (!response.ok) throw new Error();
    location.replace('/organizador');
  } catch {
    if (message) message.textContent = 'Falha ao acessar. Abra novamente seu link privado de organizador.';
  }
}
enter();
