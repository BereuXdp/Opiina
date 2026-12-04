// Central de ajuda (ajuda.html): seções recolhíveis (<details>, abertas por padrão).
// Sem JS, tudo fica aberto e o botão "Recolher tudo" não aparece.
(() => {
  const secoes = [...document.querySelectorAll('.ajuda-secao')];
  const controles = document.querySelector('[data-ajuda-controles]');
  const botao = document.querySelector('[data-ajuda-alternar]');
  if (!secoes.length || !botao) return;
  controles.hidden = false;

  const atualizar = () => {
    const todasFechadas = secoes.every((s) => !s.open);
    botao.textContent = todasFechadas ? 'Abrir tudo' : 'Recolher tudo';
    botao.setAttribute('aria-pressed', String(todasFechadas));
  };
  botao.addEventListener('click', () => {
    const abrir = secoes.every((s) => !s.open);
    secoes.forEach((s) => { s.open = abrir; });
    atualizar();
  });
  secoes.forEach((s) => s.addEventListener('toggle', atualizar));

  // Link do índice (ou endereço com #secao) abre a seção, mesmo se estiver recolhida
  const abrirAlvo = () => {
    const alvo = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (alvo && alvo.matches('.ajuda-secao') && !alvo.open) { alvo.open = true; alvo.scrollIntoView(); }
  };
  document.querySelectorAll('.ajuda-indice a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
    const alvo = document.getElementById(a.getAttribute('href').slice(1));
    if (alvo) alvo.open = true;
  }));
  window.addEventListener('hashchange', abrirAlvo);
  abrirAlvo();
})();
