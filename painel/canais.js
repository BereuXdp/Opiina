// Opiina — lista de canais de denúncia (protótipo, 2026-12-03), no mesmo formato da lista de Pesquisas.
// Cartões com situação (No ar · Rascunho · Arquivado), unidades com link e QR Code, relatos recebidos e ações.
// D, $, $$, esc, icone, avisar e confirmar vêm de painel.js; os canais, de canal-config.js; abrirLinks, de qrcode.js.

(() => {
  const tela = $('[data-canais]');
  if (!tela || !pode('denuncias')) return;

  const canais = canaisLer();
  const params = new URLSearchParams(location.search);
  let filtro = ['publicado', 'rascunho', 'arquivado'].includes(params.get('status')) ? params.get('status') : 'todos';
  const grade = $('[data-canais-lista]');
  const vazio = $('[data-canais-vazio]');
  const NOMES = { publicado: 'No ar', rascunho: 'Rascunho', arquivado: 'Arquivado' };
  const CLASSE = { publicado: 'publicada', rascunho: 'rascunho', arquivado: 'arquivada' };   // mesmas cores das pesquisas
  const ordem = { rascunho: 0, publicado: 1, arquivado: 2 };
  const dataHora = (ms) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');

  // Relatos de cada canal (mesma lista de Denúncias, nesta aba)
  const denuncias = (() => {
    try { const s = JSON.parse(sessionStorage.getItem('opiina-demo-denuncias-v2')); if (Array.isArray(s) && s.length) return s; } catch { /* exemplos */ }
    return D.denuncias;
  })();
  const relatos = (c) => denuncias.filter((d) => canalDaDenuncia(d) === c.id).length;

  function cartao(c) {
    const n = relatos(c);
    const nomeUnidades = c.unidades.length === D.unidades.length ? 'Todas as unidades' : c.unidades.join(', ');
    const envio = c.anonimo && c.comNome ? 'Anônimo ou com nome' : c.anonimo ? 'Só anônimo' : 'Só com nome';
    const meta = `
      <span>${icone('loja')}${esc(nomeUnidades || 'Sem unidade')}</span>
      <span>${icone('lista')}${canalCategoriasDo(c).length} categorias</span>
      <span>${icone('cadeado')}${envio}</span>
      ${c.perguntas.length ? `<span>${icone('pesquisas')}${c.perguntas.length} pergunta${c.perguntas.length > 1 ? 's' : ''} extra${c.perguntas.length > 1 ? 's' : ''}</span>` : ''}
      <span>${icone('relogio')}${c.status === 'rascunho' ? `Salvo em ${dataHora(c.editadoEm)}` : `No ar desde ${dataHora(c.publicadoEm)}`}</span>
      ${c.status === 'arquivado' ? `<span>${icone('arquivar')}Arquivado em ${dataHora(c.arquivadoEm)}</span>` : ''}`;
    const varias = c.unidades.length > 1;
    let acoes;
    if (c.status === 'publicado') {
      acoes = `
        <button class="btn btn--primario" type="button" data-acao="links" data-id="${c.id}" aria-haspopup="dialog">${icone('link')}Links${varias ? ` (${c.unidades.length})` : ''}</button>
        <a class="btn btn--secundario" href="canal-editar.html?id=${encodeURIComponent(c.id)}">${icone('editar')}Editar</a>
        <button class="btn btn--secundario" type="button" data-acao="arquivar" data-id="${c.id}">${icone('arquivar')}Arquivar</button>`;
    } else if (c.status === 'rascunho') {
      acoes = `
        <a class="btn btn--primario" href="canal-editar.html?id=${encodeURIComponent(c.id)}">${icone('editar')}Continuar editando</a>
        <button class="btn btn--perigo btn--icone" type="button" data-acao="apagar" data-id="${c.id}" aria-label="Apagar rascunho ${esc(c.nome || c.id)}" title="Apagar">${icone('lixeira')}</button>`;
    } else {
      acoes = `
        <button class="btn btn--secundario" type="button" data-acao="restaurar" data-id="${c.id}">Restaurar</button>`;
    }
    const numero = c.status === 'rascunho'
      ? `<div class="pq-cartao__numero"><span>Ainda não publicado: sem link para quem relata.${varias ? ` Ao publicar, cada unidade ganha o próprio link (${c.unidades.length} links).` : ''}</span></div>`
      : `<div class="pq-cartao__numero"><strong>${n}</strong><span>${n === 1 ? 'relato recebido' : 'relatos recebidos'}</span>${n ? ` <a class="link-texto" href="denuncias.html?aba=lista&canal=${encodeURIComponent(c.id)}">Ver na lista</a>` : ''}</div>
        ${c.status === 'publicado' ? `<div class="pq-unidades" aria-label="Link e QR Code por unidade">${c.unidades.map((u) => `
          <button class="pq-unidade" type="button" data-acao="links" data-id="${c.id}" data-unidade="${esc(u)}" aria-haspopup="dialog">${icone('qr')}${esc(u)}<span class="visualmente-oculto">: link e QR Code</span></button>`).join('')}</div>` : ''}`;
    return `<li><article class="cartao pq-cartao"${params.get('id') === c.id ? ' data-novo' : ''} aria-labelledby="cn-${c.id}">
      <div class="pq-cartao__topo"><span class="status status--${CLASSE[c.status]}">${NOMES[c.status]}</span><span class="pq-cartao__id">${c.id}</span></div>
      <div><h2 class="pq-cartao__nome" id="cn-${c.id}">${esc(c.nome || 'Canal sem nome')}</h2>${c.abertura ? `<p class="cn-cartao__abertura">${esc(c.abertura)}</p>` : ''}<p class="pq-cartao__meta">${meta}</p></div>
      ${numero}
      <div class="pq-cartao__acoes">${acoes}</div>
    </article></li>`;
  }

  function desenhar() {
    const itens = canais
      .filter((c) => filtro === 'todos' || c.status === filtro)
      .sort((a, b) => ordem[a.status] - ordem[b.status] || (b.editadoEm || 0) - (a.editadoEm || 0));
    grade.innerHTML = itens.map(cartao).join('');
    vazio.hidden = itens.length > 0;
    $$('[data-filtro]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro));
      $('.alternar__total', b).textContent = b.dataset.filtro === 'todos' ? canais.length : canais.filter((c) => c.status === b.dataset.filtro).length;
    });
  }

  $$('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
    filtro = b.dataset.filtro;
    history.replaceState(null, '', filtro === 'todos' ? location.pathname : `?status=${filtro}`);
    desenhar();
  }));

  function abrirLinksDo(c, unidade) {
    abrirLinks({
      titulo: 'Links do canal',
      sub: `${c.nome} (${c.id}). ${c.unidades.length > 1 ? 'Cada unidade tem o próprio link e QR Code: você sabe de qual casa veio cada relato.' : `Leva direto ao canal de ${c.unidades[0]}.`}`,
      itens: c.unidades.map((u) => ({ nome: u, link: canalLink(c, u), arquivo: `qrcode-${canalSlug(c.nome)}-${canalSlug(u)}.png`, abrir: canalLinkLocal(c, u) })),
      inicial: Math.max(0, c.unidades.indexOf(unidade)),
      rotuloAbrir: 'Abrir o canal',
    });
    // Protótipo: abre na mesma aba, para o relato enviado aparecer em Denúncias (os dados ficam na aba)
    $('[data-qr-abrir]')?.removeAttribute('target');
  }

  grade.addEventListener('click', async (e) => {
    const botao = e.target.closest('[data-acao]');
    if (!botao) return;
    const c = canais.find((x) => x.id === botao.dataset.id);
    const acao = botao.dataset.acao;
    if (acao === 'links') { abrirLinksDo(c, botao.dataset.unidade); return; }
    if (acao === 'arquivar') {
      const n = relatos(c);
      const ok = await confirmar({
        titulo: 'Arquivar este canal?',
        texto: `<strong>${esc(c.nome)}</strong> para de receber relatos e os links deixam de funcionar.${n ? ` Os ${n} relatos que já chegaram continuam em Denúncias.` : ''} Dá para restaurar depois.`,
        botao: 'Arquivar', icone: 'arquivar',
      });
      if (!ok) return botao.focus();
      c.status = 'arquivado';
      c.arquivadoEm = Date.now();
      avisar('Canal arquivado');
    }
    if (acao === 'restaurar') {
      c.status = 'publicado';
      c.arquivadoEm = null;
      avisar('Canal restaurado: os links voltam a funcionar');
    }
    if (acao === 'apagar') {
      const ok = await confirmar({
        titulo: 'Apagar este rascunho?',
        texto: `<strong>${esc(c.nome || 'Canal sem nome')}</strong> será apagado. Não dá para desfazer.`,
        botao: 'Apagar', perigo: true, icone: 'lixeira',
      });
      if (!ok) return botao.focus();
      canais.splice(canais.indexOf(c), 1);
      avisar('Rascunho apagado');
    }
    canaisGuardar(canais);
    desenhar();
    $('[data-novo-canal]').focus();
  });

  desenhar();
  // Voltando do editor: avisa e, se publicou, já abre os links para divulgar
  const msg = params.get('msg');
  const mensagens = { publicado: 'Canal publicado. Pegue o link e o QR Code de cada unidade.', atualizado: 'Alterações publicadas', rascunho: 'Rascunho salvo', apagado: 'Rascunho apagado' };
  if (mensagens[msg]) {
    avisar(mensagens[msg]);
    $('[data-novo]')?.scrollIntoView({ block: 'center' });
    const recem = canais.find((c) => c.id === params.get('id'));
    history.replaceState(null, '', location.pathname);
    if (msg === 'publicado' && recem) abrirLinksDo(recem);
  }
})();
