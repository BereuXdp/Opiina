// Opiina — configurar o canal de denúncias (protótipo, 2026-12-03).
// Mesmo formato da criação de pesquisa: 4 etapas, prévia ao vivo no celular, salvar rascunho e publicar.
// D, $, $$, esc, icone, avisar e confirmar vêm de painel.js; a configuração, de canal-config.js.
// Tudo dentro de uma função: os nomes daqui não vazam para o escopo global.

(() => {
  const tela = $('[data-canal-editor]');
  if (!tela || !pode('denuncias')) return;   // sem acesso, painel.js já trocou o conteúdo

  const form = $('[data-canal-form]');
  const previa = $('[data-previa]');
  const statusBarra = $('[data-barra-status]');
  // Vários canais (2026-12-03): ?id=CN-1 edita um da lista; sem id, é um canal novo (começa como rascunho)
  const canais = canaisLer();
  const origem = canais.find((c) => c.id === new URLSearchParams(location.search).get('id'));
  const quandoFoi = (ms) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
  if (origem?.status === 'arquivado') {
    tela.innerHTML = `
      <section class="cartao breve">
        <span class="breve__icone" aria-hidden="true">${icone('cadeado')}</span>
        <h1 class="cabeca__titulo">Este canal está arquivado</h1>
        <p><strong>${esc(origem.nome)}</strong> foi arquivado em ${quandoFoi(origem.arquivadoEm)} e não recebe relatos. Para editar, restaure o canal na lista.</p>
        <div class="breve__acoes"><a class="btn btn--primario" href="canais.html?status=arquivado">Voltar para Canais</a></div>
      </section>`;
    document.title = 'Canal arquivado — Opiina';
    return;
  }
  const noAr = origem?.status === 'publicado';
  const estado = structuredClone(origem || canalNovo(canalProximoId(canais)));
  let uid = 0;
  let alterado = false;
  estado.perguntas.forEach((q) => { q.uid = ++uid; q.opcoes = q.opcoes?.length ? q.opcoes : ['', '']; });

  // Título, trilha e situação no topo
  const tituloPagina = !origem ? 'Novo canal' : noAr ? 'Editar canal' : 'Editar rascunho';
  $('.cabeca__titulo', tela).textContent = tituloPagina;
  $('.trilha', tela).innerHTML = `<a href="denuncias.html">Denúncias</a><span aria-hidden="true">›</span><a href="canais.html">Canais</a><span aria-hidden="true">›</span><span>${tituloPagina}</span>`;
  document.title = `${tituloPagina} — Opiina`;
  $('[data-canal-situacao]').innerHTML = !origem
    ? 'Monte o canal e acompanhe na prévia como quem relata vai ver. Ele só recebe relatos depois de publicado.'
    : noAr
      ? `No ar desde ${quandoFoi(origem.publicadoEm)}. As mudanças valem para quem relatar depois de publicar; os relatos que já chegaram não mudam.`
      : `Rascunho criado em ${quandoFoi(origem.criadoEm)}. Ainda não recebe relatos.`;
  // Canal no ar: as mudanças são publicadas direto (sem rascunho), como uma atualização
  if (noAr) {
    $('[data-salvar-rascunho]').hidden = true;
    $('[data-publicar]').textContent = 'Publicar alterações';
  }
  $('[data-cancelar]').href = 'canais.html';

  // ----- 1 · Sobre o canal -----
  form.titulo.value = estado.nome;
  form.abertura.value = estado.abertura;
  form.fim.value = estado.fim;

  const caixasUnidades = $('[data-unidades-opcoes]');
  caixasUnidades.innerHTML = D.unidades.map((u) => `
    <label class="unidade-opcao"><input type="checkbox" name="unidades" value="${esc(u)}"${estado.unidades.includes(u) ? ' checked' : ''}><span>${icone('loja')}${esc(u)}</span></label>`).join('');
  const marcarTodas = $('[data-marcar-todas]');
  const selPrevia = $('[data-previa-unidade]');
  let unidadePrevia = '';   // '' = link geral (sem unidade escolhida)
  function atualizarUnidades() {
    marcarTodas.textContent = estado.unidades.length === D.unidades.length ? 'Desmarcar todas' : 'Marcar todas';
    const caixa = $('[data-unidades-links]');
    caixa.hidden = !estado.unidades.length;
    caixa.innerHTML = `<p class="unidades-links__titulo">${estado.unidades.length === 1 ? 'Link' : `${estado.unidades.length} links`} do canal:</p>
      <ul>${estado.unidades.map((u) => `<li><span>${esc(u)}</span><code>${esc(canalLink(estado, u).replace('https://', ''))}</code></li>`).join('')}</ul>`;
    if (unidadePrevia && !estado.unidades.includes(unidadePrevia)) unidadePrevia = '';
    $('[data-previa-unidade-campo]').hidden = !estado.unidades.length;
    selPrevia.innerHTML = `<option value="">Link geral (sem unidade)</option>${estado.unidades.map((u) => `<option${u === unidadePrevia ? ' selected' : ''}>${esc(u)}</option>`).join('')}`;
  }
  marcarTodas.addEventListener('click', () => {
    const marcar = estado.unidades.length !== D.unidades.length;
    $$('input', caixasUnidades).forEach((c) => { c.checked = marcar; });
    caixasUnidades.dispatchEvent(new Event('input', { bubbles: true }));
  });
  selPrevia.addEventListener('change', () => { unidadePrevia = selPrevia.value; desenharPrevia(); });

  // ----- 2 · Categorias -----
  const todas = D.denunciaCategorias.filter((c) => c !== 'Outro');
  const chip = (c, marcada, propria = false) => propria
    ? `<span class="cat-opcao cat-opcao--propria"><span>${esc(c)}</span><button class="botao-icone" type="button" aria-label="Remover a categoria ${esc(c)}" data-remover-categoria="${esc(c)}">${icone('fechar')}</button></span>`
    : `<label class="cat-opcao"><input type="checkbox" name="categoria" value="${esc(c)}"${marcada ? ' checked' : ''}><span>${esc(c)}</span></label>`;
  function desenharCategorias(focar) {
    $('[data-cat-cliente]').innerHTML = todas.slice(0, CANAL_QTD_CLIENTE).map((c) => chip(c, estado.categorias.includes(c))).join('');
    $('[data-cat-trabalho]').innerHTML = todas.slice(CANAL_QTD_CLIENTE).map((c) => chip(c, estado.categorias.includes(c))).join('');
    $('[data-cat-proprias]').innerHTML = estado.proprias.map((c) => chip(c, true, true)).join('');
    const n = estado.categorias.length + estado.proprias.length + 1;
    $('[data-sub-categorias]').textContent = `${n} categorias no formulário, com "Outro".`;
    if (focar) $(focar)?.focus();
  }
  const campoNova = $('[data-nova-categoria]');
  const erroNova = $('#nova-categoria-erro');
  function adicionarCategoria() {
    const nome = campoNova.value.trim().replace(/\s+/g, ' ');
    const existe = [...todas, 'Outro', ...estado.proprias].some((c) => c.toLowerCase() === nome.toLowerCase());
    const erro = !nome ? 'Escreva o nome da categoria.' : existe ? 'Essa categoria já existe.' : '';
    erroNova.hidden = !erro;
    erroNova.textContent = erro;
    if (erro) { campoNova.setAttribute('aria-invalid', 'true'); campoNova.focus(); return; }
    campoNova.removeAttribute('aria-invalid');
    estado.proprias.push(nome);
    campoNova.value = '';
    desenharCategorias();
    $('#categorias-erro').hidden = true;
    avisar(`Categoria "${nome}" adicionada`);
    marcarAlterado();
    campoNova.focus();
  }
  $('[data-adicionar-categoria]').addEventListener('click', adicionarCategoria);
  campoNova.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarCategoria(); } });
  campoNova.addEventListener('input', () => { if (!erroNova.hidden) { erroNova.hidden = true; campoNova.removeAttribute('aria-invalid'); } });
  $('[data-cat-proprias]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remover-categoria]');
    if (!b) return;
    estado.proprias = estado.proprias.filter((c) => c !== b.dataset.removerCategoria);
    desenharCategorias();
    avisar('Categoria removida');
    marcarAlterado();
    campoNova.focus();
  });

  // ----- 3 · Identificação e campos -----
  const CHAVES = ['anonimo', 'comNome', 'pedirContato', 'perguntarOnde', 'perguntarQuando'];
  CHAVES.forEach((k) => { form[k].checked = Boolean(estado[k]); });
  function ajustarIdentificacao() {
    form.pedirContato.disabled = !form.comNome.checked;
    if (!form.comNome.checked) form.pedirContato.checked = false;
    if (form.anonimo.checked || form.comNome.checked) $('#ident-erro').hidden = true;
  }
  ajustarIdentificacao();

  // ----- 4 · Perguntas extras (texto livre ou escolha única) -----
  const TIPOS_CANAL = [
    { valor: 'texto', nome: 'Texto livre', icone: 'texto' },
    { valor: 'escolha', nome: 'Escolha única', icone: 'escolha' },
  ];
  const listaPerguntas = $('[data-perguntas]');
  function htmlPergunta(q, i) {
    const total = estado.perguntas.length;
    const tipos = TIPOS_CANAL.map((t) => `
      <label class="tipo"><input type="radio" name="tipo-${q.uid}" value="${t.valor}"${q.tipo === t.valor ? ' checked' : ''} data-campo="tipo">${icone(t.icone)}${t.nome}</label>`).join('');
    const opcoes = q.tipo !== 'escolha' ? '' : `
      <div class="campo">
        <span class="campo__rotulo" id="op-rotulo-${q.uid}">Opções de resposta</span>
        <div class="opcoes" role="group" aria-labelledby="op-rotulo-${q.uid}">
          ${q.opcoes.map((o, j) => `
            <div class="opcao"><span class="opcao__marca" aria-hidden="true"></span>
              <input type="text" value="${esc(o)}" placeholder="Opção ${j + 1}" aria-label="Opção ${j + 1}" data-campo="opcao" data-j="${j}"${q.erroOpcoes ? ` aria-invalid="true" aria-describedby="op-erro-${q.uid}"` : ''}>
              <button class="botao-icone" type="button" aria-label="Remover opção ${j + 1}" data-remover-opcao="${j}"${q.opcoes.length <= 2 ? ' disabled' : ''}>${icone('fechar')}</button></div>`).join('')}
        </div>
        ${q.erroOpcoes ? `<p class="campo__erro" id="op-erro-${q.uid}">Preencha pelo menos 2 opções.</p>` : ''}
        <button class="btn btn--fantasma" type="button" data-adicionar-opcao style="justify-self:start">${icone('mais')}Adicionar opção</button>
      </div>`;
    return `<div class="pergunta" data-uid="${q.uid}">
      <div class="pergunta__topo">
        <span class="pergunta__num" aria-hidden="true">${i + 1}</span>
        <h3 class="pergunta__rotulo">Pergunta extra ${i + 1}</h3>
        <div class="pergunta__ferramentas">
          <button class="botao-icone" type="button" data-mover="-1" aria-label="Subir pergunta ${i + 1}"${i === 0 ? ' disabled' : ''}>${icone('cima')}</button>
          <button class="botao-icone" type="button" data-mover="1" aria-label="Descer pergunta ${i + 1}"${i === total - 1 ? ' disabled' : ''}>${icone('baixo')}</button>
          <button class="botao-icone" type="button" data-remover aria-label="Remover pergunta ${i + 1}">${icone('lixeira')}</button>
        </div>
      </div>
      <div class="campo">
        <label for="titulo-${q.uid}">Pergunta <span class="obrigatorio" aria-hidden="true">*</span></label>
        <input id="titulo-${q.uid}" type="text" value="${esc(q.titulo)}" placeholder="Ex.: Alguém mais viu o que aconteceu?" data-campo="titulo"${q.erroTitulo ? ` aria-invalid="true" aria-describedby="titulo-${q.uid}-erro"` : ''}>
        ${q.erroTitulo ? `<p class="campo__erro" id="titulo-${q.uid}-erro">Escreva a pergunta.</p>` : ''}
      </div>
      <fieldset class="tipos"><legend>Tipo de resposta</legend>${tipos}</fieldset>
      ${opcoes}
      <div class="chaves chaves--linha">
        <label class="chave"><input type="checkbox" data-campo="obrigatoria"${q.obrigatoria ? ' checked' : ''}><span class="chave__texto">Resposta obrigatória</span></label>
      </div>
    </div>`;
  }
  function desenharPerguntas(focar) {
    listaPerguntas.innerHTML = estado.perguntas.map(htmlPergunta).join('');
    const n = estado.perguntas.length;
    $('[data-sub-perguntas]').textContent = n ? `${n} pergunta${n > 1 ? 's' : ''} extra${n > 1 ? 's' : ''}, depois do relato.` : 'Nenhuma pergunta extra. Elas aparecem depois do relato.';
    if (focar) $(focar)?.focus();
  }
  const perguntaDo = (el) => estado.perguntas.find((q) => q.uid === Number(el.closest('[data-uid]').dataset.uid));
  listaPerguntas.addEventListener('input', (e) => {
    const campo = e.target.dataset.campo;
    if (!campo) return;
    const q = perguntaDo(e.target);
    if (campo === 'titulo') {
      q.titulo = e.target.value;
      if (q.erroTitulo && q.titulo.trim()) { delete q.erroTitulo; e.target.removeAttribute('aria-invalid'); document.getElementById(`titulo-${q.uid}-erro`)?.remove(); }
    }
    if (campo === 'opcao') q.opcoes[Number(e.target.dataset.j)] = e.target.value;
    if (campo === 'obrigatoria') q.obrigatoria = e.target.checked;
    if (campo === 'tipo') { q.tipo = e.target.value; delete q.erroOpcoes; desenharPerguntas(`[data-uid="${q.uid}"] input[value="${q.tipo}"]`); }
    marcarAlterado();
  });
  listaPerguntas.addEventListener('click', (e) => {
    const alvo = e.target.closest('button');
    if (!alvo || !alvo.closest('[data-uid]')) return;
    const q = perguntaDo(alvo);
    const i = estado.perguntas.indexOf(q);
    if (alvo.hasAttribute('data-mover')) {
      const passo = Number(alvo.dataset.mover);
      estado.perguntas.splice(i, 1);
      estado.perguntas.splice(i + passo, 0, q);
      const fim = i + passo === 0 || i + passo === estado.perguntas.length - 1;
      desenharPerguntas(`[data-uid="${q.uid}"] [data-mover="${fim ? -passo : passo}"]`);
      avisar(`Pergunta movida para a posição ${i + passo + 1}`);
    } else if (alvo.hasAttribute('data-remover')) {
      estado.perguntas.splice(i, 1);
      desenharPerguntas('[data-adicionar]');
      avisar('Pergunta removida');
    } else if (alvo.hasAttribute('data-adicionar-opcao')) {
      q.opcoes.push('');
      desenharPerguntas(`[data-uid="${q.uid}"] [data-j="${q.opcoes.length - 1}"]`);
    } else if (alvo.hasAttribute('data-remover-opcao')) {
      q.opcoes.splice(Number(alvo.dataset.removerOpcao), 1);
      desenharPerguntas(`[data-uid="${q.uid}"] [data-adicionar-opcao]`);
    } else return;
    marcarAlterado();
  });
  function adicionarPergunta(titulo = '') {
    const q = { uid: ++uid, titulo, tipo: 'texto', obrigatoria: false, opcoes: ['', ''] };
    estado.perguntas.push(q);
    desenharPerguntas(`#titulo-${q.uid}`);
    marcarAlterado();
  }
  $('[data-adicionar]').addEventListener('click', () => adicionarPergunta());
  $$('[data-sugestao]').forEach((b) => b.addEventListener('click', () => adicionarPergunta(b.textContent.trim())));

  // ----- Campos fixos, unidades, categorias e chaves -----
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.closest('[data-perguntas]') || t.matches('[data-nova-categoria]')) return;
    if (['titulo', 'abertura', 'fim'].includes(t.name)) {
      estado[t.name === 'titulo' ? 'nome' : t.name] = t.value;
      if (t.name === 'titulo' && t.value.trim()) { t.removeAttribute('aria-invalid'); $('#titulo-erro').hidden = true; }
    } else if (t.name === 'unidades' || t === caixasUnidades) {
      estado.unidades = $$('input:checked', caixasUnidades).map((c) => c.value);
      if (estado.unidades.length) $('#unidades-erro').hidden = true;
      atualizarUnidades();
    } else if (t.name === 'categoria') {
      estado.categorias = $$('input[name="categoria"]:checked', form).map((c) => c.value);
      if (estado.categorias.length + estado.proprias.length) $('#categorias-erro').hidden = true;
      desenharCategorias();
      $(`input[name="categoria"][value="${CSS.escape(t.value)}"]`, form)?.focus();
    } else if (CHAVES.includes(t.name)) {
      ajustarIdentificacao();
      CHAVES.forEach((k) => { estado[k] = form[k].checked; });
    } else return;
    marcarAlterado();
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  // ----- Prévia (como quem relata vê) -----
  // Mostra o formulário montado com a configuração; dá para escolher anônimo/com nome e responder.
  const cli = { ident: null, resp: {}, falta: false, enviado: false };
  const respondida = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  function htmlExtra(q) {
    const v = cli.resp[q.uid];
    const falta = cli.falta && q.obrigatoria && !respondida(v);
    const titulo = `${q.titulo.trim() ? esc(q.titulo) : '<span class="cli__vazio">Sua pergunta aparece aqui</span>'}${q.obrigatoria ? '<span class="obrigatorio" aria-label="obrigatória">*</span>' : ''}`;
    const resposta = q.tipo === 'escolha'
      ? `<div class="cli__opcoes" role="group" aria-labelledby="cp-t-${q.uid}">${(q.opcoes.filter((o) => o.trim()).length ? q.opcoes.filter((o) => o.trim()) : ['Opção 1', 'Opção 2'])
        .map((o, i) => `<button type="button" class="cli__opcao" data-resp="${q.uid}" data-valor="${i}" aria-pressed="${v === i}">${esc(o)}</button>`).join('')}</div>`
      : `<textarea class="cli__caixa" rows="2" data-texto="${q.uid}" aria-labelledby="cp-t-${q.uid}" placeholder="Escreva aqui">${esc(v || '')}</textarea>`;
    return `<div class="cli__q${falta ? ' cli__q--falta' : ''}"><p class="cli__q-titulo" id="cp-t-${q.uid}">${titulo}</p>${resposta}${falta ? '<p class="cli__erro">Responda esta pergunta.</p>' : ''}</div>`;
  }
  function htmlFormulario() {
    const so = estado.anonimo && !estado.comNome ? 'anonima' : !estado.anonimo && estado.comNome ? 'identificada' : null;
    const ident = so || cli.ident || (estado.anonimo ? 'anonima' : 'identificada');
    const cats = canalCategoriasDo(estado);
    return `
      <div class="cli__marca"><img src="../assets/icons/logo-opiina-64.png" alt="">${esc(D.empresa)}${unidadePrevia ? ` · ${esc(unidadePrevia)}` : ''}</div>
      <div>
        <p class="cli__titulo">${estado.nome.trim() ? esc(estado.nome) : '<span class="cli__vazio">Nome do canal</span>'}</p>
        ${estado.abertura.trim() ? `<p class="cli__desc">${esc(estado.abertura)}</p>` : ''}
      </div>
      <ul class="canal__garantias">
        ${estado.anonimo ? `<li>${icone('cadeado')}<span><strong>Você pode ficar anônimo.</strong></span></li>` : ''}
        <li>${icone('ok')}<span><strong>Sem login.</strong></span></li>
        <li>${icone('lista')}<span><strong>Você recebe um protocolo.</strong></span></li>
      </ul>
      <div class="cli__q"><label class="cli__q-titulo" for="cp-cat">Sobre o que é a denúncia? <span class="obrigatorio" aria-label="obrigatória">*</span></label>
        <select class="cli__campo" id="cp-cat"><option>Escolha uma categoria</option>${cats.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
        <span class="canal-previa__conta">${cats.length} categorias</span></div>
      ${estado.perguntarOnde ? `<div class="cli__q"><label class="cli__q-titulo" for="cp-onde">Onde aconteceu?</label>
        <select class="cli__campo" id="cp-onde"><option value="">Prefiro não dizer</option>${estado.unidades.map((u) => `<option${u === unidadePrevia ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></div>` : ''}
      ${estado.perguntarQuando ? '<div class="cli__q"><label class="cli__q-titulo" for="cp-quando">Quando aconteceu? <span class="cli-pop__opcional">(opcional)</span></label><input class="cli__campo" id="cp-quando" type="date"></div>' : ''}
      <div class="cli__q"><label class="cli__q-titulo" for="cp-resumo">Resumo em uma frase <span class="obrigatorio" aria-label="obrigatória">*</span></label><input class="cli__campo" id="cp-resumo"></div>
      <div class="cli__q"><label class="cli__q-titulo" for="cp-relato">O que aconteceu? <span class="obrigatorio" aria-label="obrigatória">*</span></label><textarea class="cli__caixa" id="cp-relato" rows="3"></textarea></div>
      ${estado.perguntas.map(htmlExtra).join('')}
      ${so ? `<p class="canal-previa__so">${so === 'anonima' ? `${icone('cadeado')}O envio é sempre anônimo.` : `${icone('pessoa')}O envio é sempre com nome.`}</p>` : `
      <div class="cli__q" role="group" aria-labelledby="cp-ident"><p class="cli__q-titulo" id="cp-ident">Como você quer enviar?</p>
        <div class="cli__opcoes">
          <button type="button" class="cli__opcao" data-ident="anonima" aria-pressed="${ident === 'anonima'}">Anônimo</button>
          <button type="button" class="cli__opcao" data-ident="identificada" aria-pressed="${ident === 'identificada'}">Com meu nome</button>
        </div></div>`}
      ${ident === 'identificada' ? `<div class="cli__q"><label class="cli__q-titulo" for="cp-nome">Seu nome <span class="obrigatorio" aria-label="obrigatória">*</span></label><input class="cli__campo" id="cp-nome" autocomplete="off"></div>
        ${estado.pedirContato ? '<div class="cli__q"><label class="cli__q-titulo" for="cp-contato">WhatsApp ou e-mail <span class="obrigatorio" aria-label="obrigatória">*</span></label><input class="cli__campo" id="cp-contato" autocomplete="off"></div>' : ''}` : ''}
      ${cli.falta ? '<p class="cli__erro cli__erro--geral" role="alert">Responda as perguntas marcadas com *.</p>' : ''}
      <button type="button" class="cli__enviar" data-cp="enviar">Enviar denúncia</button>`;
  }
  function htmlFim() {
    return `
      <div class="cli__fim">
        <span class="cli__fim-icone" aria-hidden="true">${icone('ok')}</span>
        <h3 class="cli__titulo" tabindex="-1" data-cp-fim>Denúncia enviada</h3>
        <p class="cli__desc">Protocolo <strong>DEN-TESTE</strong>. Guarde este número para acompanhar.</p>
        ${estado.fim.trim() ? `<p class="cli__desc">${esc(estado.fim)}</p>` : ''}
        <button type="button" class="cli-pop__depois" data-cp="refazer">Testar de novo</button>
      </div>`;
  }
  function desenharPrevia() {
    previa.innerHTML = cli.enviado ? htmlFim() : htmlFormulario();
  }
  $('.celular').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ident) { cli.ident = b.dataset.ident; desenharPrevia(); $(`[data-ident="${b.dataset.ident}"]`, previa)?.focus(); return; }
    if (b.dataset.resp) { cli.resp[b.dataset.resp] = Number(b.dataset.valor); desenharPrevia(); return; }
    if (b.dataset.cp === 'enviar') {
      cli.falta = estado.perguntas.some((q) => q.obrigatoria && !respondida(cli.resp[q.uid]));
      if (!cli.falta) cli.enviado = true;
      desenharPrevia();
      (cli.enviado ? $('[data-cp-fim]', previa) : $('.cli__q--falta button, .cli__q--falta textarea', previa))?.focus();
    }
    if (b.dataset.cp === 'refazer') { cli.enviado = false; cli.resp = {}; cli.falta = false; desenharPrevia(); }
  });
  $('.celular').addEventListener('input', (e) => { if (e.target.dataset.texto) cli.resp[e.target.dataset.texto] = e.target.value; });

  // ----- Estado alterado e barra de ações -----
  function marcarAlterado() {
    alterado = true;
    statusBarra.textContent = 'Alterações não salvas';
    cli.enviado = false;
    desenharPrevia();
  }

  // ----- Validação -----
  function validar({ completo }) {
    let primeiro = null;
    const falhou = (el) => { primeiro = primeiro || el; };
    if (!estado.nome.trim()) { form.titulo.setAttribute('aria-invalid', 'true'); $('#titulo-erro').hidden = false; falhou(form.titulo); }
    if (completo) {
      if (!estado.unidades.length) { $('#unidades-erro').hidden = false; falhou($('input', caixasUnidades)); }
      if (!estado.categorias.length && !estado.proprias.length) { $('#categorias-erro').hidden = false; falhou($('input[name="categoria"]', form)); }
      if (!estado.anonimo && !estado.comNome) { $('#ident-erro').hidden = false; falhou(form.anonimo); }
      estado.perguntas.forEach((q) => {
        q.erroTitulo = !q.titulo.trim();
        q.erroOpcoes = q.tipo === 'escolha' && q.opcoes.filter((o) => o.trim()).length < 2;
        if (!q.erroTitulo) delete q.erroTitulo;
        if (!q.erroOpcoes) delete q.erroOpcoes;
      });
      desenharPerguntas();
      const q = estado.perguntas.find((x) => x.erroTitulo || x.erroOpcoes);
      if (q) falhou($(q.erroTitulo ? `#titulo-${q.uid}` : `[data-uid="${q.uid}"] [data-j]`));
    }
    if (primeiro) {
      const n = $$('.campo__erro:not([hidden])', form).length;
      statusBarra.textContent = `Corrija ${n === 1 ? 'o item destacado' : `os ${n} itens destacados`} para continuar.`;
      primeiro.focus();
      primeiro.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    return !primeiro;
  }

  // Grava o canal na lista e volta para Canais (como a pesquisa)
  function guardar(status) {
    const registro = {
      ...estado,
      status,
      nome: estado.nome.trim(), abertura: estado.abertura.trim(), fim: estado.fim.trim(),
      perguntas: estado.perguntas.map(({ titulo, tipo, obrigatoria, opcoes }) => ({
        titulo: titulo.trim(), tipo, obrigatoria, ...(tipo === 'escolha' ? { opcoes: opcoes.filter((o) => o.trim()) } : {}),
      })),
      editadoEm: Date.now(),
      publicadoEm: status === 'publicado' ? (estado.publicadoEm || Date.now()) : null,
    };
    const i = canais.findIndex((c) => c.id === registro.id);
    if (i >= 0) canais[i] = registro; else canais.push(registro);
    canaisGuardar(canais);
    alterado = false;
    location.href = `canais.html?msg=${noAr ? 'atualizado' : status}&id=${encodeURIComponent(registro.id)}`;
  }

  $('[data-salvar-rascunho]').addEventListener('click', () => {
    if (validar({ completo: false })) guardar('rascunho');
  });

  $('[data-publicar]').addEventListener('click', async () => {
    if (!validar({ completo: true })) return;
    const linha = (rotulo, valor) => `<span class="revisar__item"><span>${rotulo}</span><strong>${valor}</strong></span>`;
    const ident = estado.anonimo && estado.comNome ? 'Anônimo ou com nome' : estado.anonimo ? 'Só anônimo' : 'Só com nome';
    const n = estado.perguntas.length;
    const ok = await confirmar({
      titulo: noAr ? 'Publicar as alterações?' : 'Publicar o canal?',
      texto: `${noAr ? 'Quem abrir o canal depois disso já vê a versão nova. Os relatos que já chegaram não mudam.' : 'Depois de publicado, o canal passa a receber relatos pelos links e QR Codes de cada unidade.'}
        <span class="revisar">
          ${linha('Nome', esc(estado.nome.trim()))}
          ${linha(estado.unidades.length > 1 ? 'Unidades' : 'Unidade', `${esc(estado.unidades.join(', '))} (${estado.unidades.length} link${estado.unidades.length > 1 ? 's' : ''})`)}
          ${linha('Categorias', `${canalCategoriasDo(estado).length}, com "Outro"`)}
          ${linha('Envio', ident)}
          ${linha('Perguntas extras', n ? String(n) : 'Nenhuma')}
        </span>`,
      botao: 'Publicar', icone: 'alerta', botaoVoltar: 'Voltar e revisar',
      exigir: 'Revisei o canal e a prévia. Está tudo certo.',
    });
    if (!ok) {
      statusBarra.textContent = 'Revise as 4 etapas e a prévia ao lado. Quando estiver tudo certo, clique em Publicar.';
      return;
    }
    guardar('publicado');
  });

  // Apagar o rascunho de dentro do editor (só rascunho já salvo)
  const apagar = $('[data-descartar-rascunho]');
  apagar.hidden = !(origem && !noAr);
  apagar.lastChild.textContent = 'Apagar rascunho';
  apagar.addEventListener('click', async () => {
    const ok = await confirmar({
      titulo: 'Apagar este rascunho?',
      texto: `<strong>${esc(origem.nome || 'Canal sem nome')}</strong> será apagado. Não dá para desfazer.`,
      botao: 'Apagar', perigo: true, icone: 'lixeira',
    });
    if (!ok) return apagar.focus();
    canaisGuardar(canais.filter((c) => c.id !== origem.id));
    alterado = false;
    location.href = 'canais.html?msg=apagado';
  });

  $('[data-cancelar]').addEventListener('click', async (e) => {
    if (!alterado) return;
    e.preventDefault();
    const destino = e.currentTarget.href;
    const ok = await confirmar({
      titulo: 'Sair sem salvar?',
      texto: 'As alterações do canal serão perdidas. Para guardar e continuar depois, use "Salvar rascunho".',
      botao: 'Sair sem salvar', perigo: true,
    });
    if (ok) { alterado = false; location.href = destino; } else $('[data-cancelar]').focus();
  });
  window.addEventListener('beforeunload', (e) => { if (alterado) e.preventDefault(); });

  atualizarUnidades();
  desenharCategorias();
  desenharPerguntas();
  desenharPrevia();
})();
