// Pedido de demonstração (home, #demonstracao — 2026-12-07).
// Monta a mensagem com o que a pessoa preencheu e abre o WhatsApp do Opiina; nada vai para servidor.
// ?plano=start|pro|redes|essencial já marca o interesse; ?teste=1 troca os textos para o pedido de teste grátis.
(() => {
  const form = document.querySelector('[data-demo-form]');
  if (!form) return;
  const NUMERO = '5585997604444';
  const ok = form.querySelector('[data-demo-ok]');
  const interesse = form.querySelector('#demo-interesse');

  const busca = new URLSearchParams(location.search);
  // ?teste=1 (botões "Testar 7 dias grátis" das landings, cliente 2026-12-08): o mesmo formulário pede o teste grátis
  const teste = busca.get('teste') === '1';
  if (teste) {
    const por = (sel, html) => { const el = document.querySelector(sel); if (el) el.innerHTML = html; };
    por('[data-demo-tag]', 'Teste grátis');
    por('[data-demo-titulo]', 'Comece seus <em>7 dias grátis.</em>');
    por('[data-demo-lede]', 'Mande seus dados pelo WhatsApp. A gente cria a sua conta, configura a pesquisa e o canal de denúncias e libera o painel por 7 dias, sem cobrança.');
    por('[data-demo-cartao]', 'Nada é cobrado nos 7 dias');
    por('[data-demo-rotulo]', 'Qual plano você quer testar?');
    por('[data-demo-enviar]', 'Pedir meu teste grátis pelo WhatsApp');
    document.querySelector('[data-demo-alternativa]')?.setAttribute('hidden', '');
    const livre = document.querySelector('.demo-form__nota a');   // 'Prefere escrever do seu jeito?' também pede o teste
    if (livre) livre.href = 'https://wa.me/5585997604444?text=' + encodeURIComponent('Olá! Vim pelo site do Opiina e quero testar 7 dias grátis.');
  }
  const plano = busca.get('plano');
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
      teste ? 'Olá! Vim pelo site do Opiina e quero testar 7 dias grátis.' : 'Olá! Vim pelo site do Opiina e quero ver uma demonstração.',
      '',
      `Nome: ${v('nome')}`,
      `Casa: ${v('casa')}`,
      `Unidades: ${v('unidades')}`,
      `Sou: ${v('papel')}`,
      `${teste ? 'Quero testar' : 'Quero ver'}: ${textoInteresse}`,
    ].join('\n');
    const url = `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
    window.opiinaEvento?.(teste ? 'pedido_teste_gratis' : 'pedido_demonstracao', 'Lead', { interesse: interesse.value, tipo: teste ? 'teste' : 'demonstracao' });   // medição (analytics.js)
    const janela = window.open(url, '_blank');   // com 'noopener' o navegador devolve null e não dá para saber se abriu
    if (janela) janela.opener = null;
    ok.hidden = false;
    ok.innerHTML = janela
      ? 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar: respondemos no mesmo dia.'
      : `Não conseguimos abrir o WhatsApp sozinhos. <a href="${url}" target="_blank" rel="noopener">Toque aqui para abrir</a>.`;
  });
})();
