// Barra de ação fixa no celular (2026-12-08, "deixe o site nota 10"): "Testar 7 dias grátis" + WhatsApp sempre à mão.
// Aparece depois que o topo sai da tela e some quando os planos, o formulário ou o CTA final estão na tela
// (eles já têm os mesmos botões). Só em telas até 900px (CSS). Sem JS, a barra não aparece.
(() => {
  const barra = document.querySelector('[data-barra-acao]');
  if (!barra) return;
  const topo = document.querySelector('#inicio');
  const conflitos = [...document.querySelectorAll('#planos, #demonstracao, #comecar, .rodape')];
  const vistos = new Set();
  let topoNaTela = true;

  const atualizar = () => {
    const mostrar = !topoNaTela && vistos.size === 0;
    barra.classList.toggle('barra-acao--visivel', mostrar);
    barra.toggleAttribute('inert', !mostrar);
    document.body.classList.toggle('com-barra-acao', mostrar);
  };

  if (topo) {
    new IntersectionObserver(([e]) => { topoNaTela = e.isIntersecting; atualizar(); }, { rootMargin: '0px 0px -40% 0px' }).observe(topo);
  } else topoNaTela = false;

  const obs = new IntersectionObserver((itens) => {
    itens.forEach((e) => (e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)));
    atualizar();
  });
  conflitos.forEach((el) => obs.observe(el));
  atualizar();
})();
