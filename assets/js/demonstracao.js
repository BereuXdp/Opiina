// Pedido de demonstração (home, #demonstracao — 2026-12-07).
// Monta a mensagem com o que a pessoa preencheu e abre o WhatsApp do Opiina; nada vai para servidor.
// ?plano=start|pro|redes|essencial (vindo dos botões "Quero o …" das landings) já marca o interesse.
(() => {
  const form = document.querySelector('[data-demo-form]');
  if (!form) return;
  const NUMERO = '5585997604444';
  const ok = form.querySelector('[data-demo-ok]');
  const interesse = form.querySelector('#demo-interesse');

  const plano = new URLSearchParams(location.search).get('plano');
  if (plano && interesse.querySelector(`option[value="${CSS.escape(plano)}"]`)) interesse.value = plano;

  const obrigatorios = [...form.querySelectorAll('[required]')];
  const marcar = (campo, errado) => {
    const erro = document.getElementById(campo.getAttribute('aria-describedby'));
    campo.setAttribute('aria-invalid', String(errado));
    if (erro) erro.hidden = !errado;
  };
  obrigatorios.forEach((c) => c.addEventListener('input', () => { if (c.value.trim()) marcar(c, false); }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const vazios = obrigatorios.filter((c) => !c.value.trim());
    obrigatorios.forEach((c) => marcar(c, vazios.includes(c)));
    if (vazios.length) { vazios[0].focus(); return; }

    const v = (nome) => form.elements[nome].value.trim();
    const textoInteresse = interesse.options[interesse.selectedIndex].text;
    const msg = [
      'Olá! Vim pelo site do Opiina e quero ver uma demonstração.',
      '',
      `Nome: ${v('nome')}`,
      `Casa: ${v('casa')}`,
      `Unidades: ${v('unidades')}`,
      `Sou: ${v('papel')}`,
      `Quero ver: ${textoInteresse}`,
    ].join('\n');
    const url = `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
    const janela = window.open(url, '_blank');   // com 'noopener' o navegador devolve null e não dá para saber se abriu
    if (janela) janela.opener = null;
    ok.hidden = false;
    ok.innerHTML = janela
      ? 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.'
      : `Não conseguimos abrir o WhatsApp sozinhos. <a href="${url}" target="_blank" rel="noopener">Toque aqui para abrir</a>.`;
  });
})();
