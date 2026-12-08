// Opiina — painel (protótipo). Sem dependências. Dados fictícios em dados.js.
// Estrutura: utilidades → estado das ocorrências → menu → Dashboard → Ocorrências.

const D = window.OPIINA_DEMO;

// Perfil de acesso da demonstração ("Ver como", no rodapé do menu). Guardado na aba.
// Cada perfil entra como um usuário de exemplo dele (Administrador → Ana, Marketing → Marina, Gestor → Bruno).
const CHAVE_PERFIL = 'opiina-demo-perfil';
// ?perfil=marketing no endereço também escolhe o perfil (útil para compartilhar e testar).
const perfilId = (() => {
  try {
    const daUrl = new URLSearchParams(location.search).get('perfil');
    if (D.perfis[daUrl]) sessionStorage.setItem(CHAVE_PERFIL, daUrl);
    const p = sessionStorage.getItem(CHAVE_PERFIL);
    return D.perfis[p] ? p : 'admin';
  } catch { return 'admin'; }
})();
const perfil = D.perfis[perfilId];
// Plano da conta (cliente, 2026-12-03): o Essencial (R$ 97) tem só o canal de denúncias; os planos completos
// (Start, Pro, Redes) têm tudo. Na demonstração: seletor "Plano da conta" no rodapé do menu ou ?plano=essencial.
const CHAVE_PLANO = 'opiina-demo-plano';
const ESSENCIAL = (() => {
  try {
    const daUrl = new URLSearchParams(location.search).get('plano');
    if (daUrl === 'essencial' || daUrl === 'completo') sessionStorage.setItem(CHAVE_PLANO, daUrl);
    return sessionStorage.getItem(CHAVE_PLANO) === 'essencial';
  } catch { return false; }
})();
const TELAS_ESSENCIAL = ['denuncias', 'configuracoes'];   // + Central de ajuda e Suporte, que são de todos
const doPlano = (tela) => !ESSENCIAL || TELAS_ESSENCIAL.includes(tela);
const pode = (tela) => perfil.telas.includes(tela) && doPlano(tela);
// No Essencial a entrada do painel é a visão geral de Denúncias (o Dashboard é da pesquisa NPS)
if (ESSENCIAL && document.body.dataset.tela === 'dashboard' && perfil.telas.includes('denuncias')) location.replace('denuncias.html');
// EU = nome original do usuário de exemplo: é a "identidade" (responsável nas ocorrências, "(você)").
// O nome mostrado pode ter sido trocado em Minha conta (guardado com as Configurações).
const EU = D.usuarios.find((x) => x.perfil === perfilId).nome;
const INDICE_EU = D.usuarios.findIndex((x) => x.nome === EU);
{
  let nome = EU;
  try { nome = JSON.parse(sessionStorage.getItem('opiina-demo-config'))?.usuarios?.[INDICE_EU]?.nome || EU; } catch { /* usa o original */ }
  D.usuario = { nome, primeiroNome: nome.split(' ')[0], perfil: perfil.pessoa };
}

// ---------- Utilidades ----------
const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

function esc(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const numero = (n) => n.toLocaleString('pt-BR');
const iniciais = (nome) => nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const slug = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '-');

// Escala de 0 a 10 (cliente, 2026-12-08): 9–10 promotor, 7–8 passivo, 0–6 detrator
function categoria(nota) {
  if (nota <= 6) return 'detrator';
  if (nota <= 8) return 'passivo';
  return 'promotor';
}

function diaRelativo(dias) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + dias);
  return d;
}
const dataCurta = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

function quando(dias) {
  if (dias === 0) return 'hoje';
  if (dias === -1) return 'ontem';
  return `há ${-dias} dias`;
}

function prazoInfo(oc) {
  if (oc.etapa === 'Resolvida') return { texto: 'Resolvida', classe: '' };
  if (oc.prazo < 0) return { texto: `Venceu há ${-oc.prazo} ${oc.prazo === -1 ? 'dia' : 'dias'}`, classe: 'prazo--vencido' };
  if (oc.prazo === 0) return { texto: 'Vence hoje', classe: 'prazo--hoje' };
  if (oc.prazo === 1) return { texto: 'Vence amanhã', classe: '' };
  return { texto: `Vence em ${dataCurta(diaRelativo(oc.prazo))}`, classe: '' };
}

// ---------- Movimento ----------
// Com "reduzir movimento" (ou aba oculta, onde o requestAnimationFrame fica parado), tudo vai direto ao valor final.
const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
// Desacelera no fim. O progresso é limitado a 0–1: o tempo do primeiro quadro pode vir
// um pouco ANTES do performance.now() de quando a animação foi marcada (daria valor negativo).
const suavizar = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);

// Conta do valor anterior (ou 0) até o novo
function animarNumero(el, alvo, { formato = String, duracao = 800, atraso = 0 } = {}) {
  const de = Number(el.dataset.valor ?? 0);
  el.dataset.valor = alvo;
  cancelAnimationFrame(el._quadro);
  clearTimeout(el._espera);
  if (semMovimento() || de === alvo) { el.textContent = formato(alvo); return; }
  el.textContent = formato(de);
  el._espera = setTimeout(() => {
    const inicio = performance.now();
    const passo = (agora) => {
      const p = (agora - inicio) / duracao;
      el.textContent = formato(Math.round(de + (alvo - de) * suavizar(p)));
      if (p < 1) el._quadro = requestAnimationFrame(passo);
    };
    el._quadro = requestAnimationFrame(passo);
  }, atraso);
}

// Barras: vão da largura anterior até a nova com a animação nativa do navegador (element.animate)
function animarLargura(el, de, para, atraso = 0) {
  el.style.width = para;
  if (semMovimento() || de === para) return;
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ width: de }, { width: para }], { duration: 750, delay: atraso, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
}

const icone = (nome) =>`<svg class="icone" aria-hidden="true"><use href="icones.svg#${nome}"/></svg>`;

function htmlResponsavel(nome) {
  if (!nome) return `<span class="responsavel responsavel--vazio"><span class="avatar avatar--p avatar--vazio" aria-hidden="true">?</span>Sem responsável</span>`;
  return `<span class="responsavel"><span class="avatar avatar--p" aria-hidden="true">${iniciais(nome)}</span>${esc(nome === EU ? `${nome} (você)` : nome)}</span>`;
}

const toast = $('[data-toast]');
let toastTempo;
function avisar(texto) {
  if (!toast) return;
  toast.textContent = texto;
  toast.removeAttribute('data-oculto');
  clearTimeout(toastTempo);
  toastTempo = setTimeout(() => toast.setAttribute('data-oculto', ''), 3200);
}

// Confirmação reutilizável (<dialog data-confirmar>): devolve true se a pessoa confirmar
// "exigir": texto de uma caixa que precisa ser marcada antes de liberar o botão (ações que destroem dados)
function confirmar({ titulo, texto, botao, perigo = false, icone: nomeIcone = 'alerta', exigir = '', botaoVoltar = 'Cancelar' }) {
  const dlg = $('[data-confirmar]');
  $('[data-c="titulo"]', dlg).textContent = titulo;
  $('[data-c="texto"]', dlg).innerHTML = texto;
  const ok = $('[data-c="ok"]', dlg);
  ok.textContent = botao;
  ok.className = `btn ${perigo ? 'btn--perigo-solido' : 'btn--primario'}`;
  let caixaExigir = $('[data-c="exigir"]', dlg);
  if (!caixaExigir) {
    caixaExigir = document.createElement('label');
    caixaExigir.className = 'confirmar__exigir';
    caixaExigir.dataset.c = 'exigir';
    caixaExigir.innerHTML = '<input type="checkbox"><span></span>';
    $('.confirmar__acoes', dlg).before(caixaExigir);
    $('input', caixaExigir).addEventListener('change', (e) => { ok.disabled = !e.target.checked; });
  }
  caixaExigir.hidden = !exigir;
  $('span', caixaExigir).textContent = exigir;
  $('input', caixaExigir).checked = false;
  ok.disabled = Boolean(exigir);
  const caixa = $('[data-c="icone"]', dlg);
  caixa.className = `confirmar__icone${perigo ? ' confirmar__icone--perigo' : ''}`;
  caixa.innerHTML = icone(nomeIcone);
  dlg.returnValue = '';
  dlg.showModal();
  const cancelar = $('[data-c="cancelar"]', dlg);
  cancelar.textContent = botaoVoltar;
  cancelar.focus();   // o padrão seguro fica com o foco
  // Responde ao clique nos botões (e ao Esc/fechar), sem depender só do evento "close",
  // que alguns navegadores atrasam em aba oculta. "feito" garante uma resposta só.
  return new Promise((resolver) => {
    let feito = false;
    const fim = (sim) => { if (!feito) { feito = true; resolver(sim); } };
    ok.onclick = () => { if (!ok.disabled) fim(true); };
    cancelar.onclick = () => fim(false);
    dlg.addEventListener('cancel', () => fim(false), { once: true });
    dlg.addEventListener('close', () => fim(dlg.returnValue === 'ok'), { once: true });
  });
}

// ---------- Estado das ocorrências ----------
// As mudanças feitas na gaveta ficam guardadas na aba (sessionStorage),
// para o Dashboard e as Ocorrências mostrarem o mesmo estado.
const CHAVE_OC = 'opiina-demo-ocorrencias';

function historicoInicial(oc) {
  const h = [{ dias: oc.criada, texto: `Resposta recebida pela pesquisa (nota ${oc.nota})` }];
  if (oc.responsavel) h.push({ dias: oc.criada, texto: `Atribuída a ${oc.responsavel}` });
  if (oc.etapa !== 'Nova') h.push({ dias: Math.min(0, oc.criada + 1), texto: `Etapa alterada para "${oc.etapa}"` });
  return h;
}

function carregarOcorrencias() {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_OC));
    if (Array.isArray(salvo) && salvo.length) return salvo;
  } catch { /* sem armazenamento: usa os dados iniciais */ }
  return D.ocorrencias.map((oc) => ({ ...oc, historico: historicoInicial(oc) }));
}
function salvarOcorrencias() {
  try { sessionStorage.setItem(CHAVE_OC, JSON.stringify(ocorrencias)); } catch { /* ignora */ }
}
const ocorrencias = carregarOcorrencias();
const abertas = () => ocorrencias.filter((oc) => oc.etapa !== 'Resolvida');

// ---------- Menu lateral ----------
const lateral = $('[data-lateral]');
const abrirMenu = $('[data-menu-abrir]');
const fecharMenu = $('[data-menu-fechar]');
const fundoMenu = $('[data-menu-fundo]');
const foraDoMenu = $$('[data-fora-do-menu]');
const telaMovel = matchMedia('(max-width: 1023px)');

function menuAberto(aberto) {
  lateral.toggleAttribute('data-aberto', aberto);
  abrirMenu.setAttribute('aria-expanded', String(aberto));
  foraDoMenu.forEach((el) => { el.inert = aberto; });
  document.body.style.overflow = aberto ? 'hidden' : '';
  if (aberto) ($('[aria-current="page"]', lateral) || $('.nav__item', lateral)).focus();
  else abrirMenu.focus();
}
abrirMenu?.addEventListener('click', () => menuAberto(true));
fecharMenu?.addEventListener('click', () => menuAberto(false));
fundoMenu?.addEventListener('click', () => menuAberto(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && lateral?.hasAttribute('data-aberto')) menuAberto(false);
});
telaMovel.addEventListener('change', () => { if (!telaMovel.matches && lateral.hasAttribute('data-aberto')) menuAberto(false); });

// Planos (2026-12-07): item no menu, antes da Central de ajuda; só o administrador vê
$('[data-nav="ajuda"]')?.insertAdjacentHTML('beforebegin', `<a class="nav__item" href="planos.html" data-nav="planos">${icone('premios')}Planos</a>`);

// Item ativo: pela página (data-tela no body) ou, na tela "em breve", pelo ?tela=
const telaAtual = document.body.dataset.tela === 'breve'
  ? new URLSearchParams(location.search).get('tela')
  : document.body.dataset.tela;
const itemDoMenu = telaAtual === 'integracoes' ? 'configuracoes' : telaAtual;   // Integrações fica dentro de Configurações
$$('[data-nav]').forEach((item) => {
  if (item.dataset.nav === itemDoMenu) item.setAttribute('aria-current', 'page');
});

// ---------- Acesso por perfil ----------
// Menu: sai o que o perfil não vê (e o grupo que ficar vazio). Configurações fica para todos:
// quem não configura a empresa entra direto nos próprios dados (nome, e-mail, celular e senha).
// Suporte também é de todos: abre a página pública de chamados já com os dados da conta.
$$('[data-nav]').forEach((item) => {
  if (item.dataset.nav === 'suporte' || item.dataset.nav === 'ajuda') return;   // Ajuda e Suporte: todos os perfis
  if (item.dataset.nav === 'planos') { if (perfilId !== 'admin') item.remove(); return; }   // Planos: só o administrador
  if (item.dataset.nav === 'configuracoes' && !pode('configuracoes')) item.href = `configuracoes.html?aba=${pode('atendentes') ? 'atendentes' : 'conta'}`;
  else if (!pode(item.dataset.nav)) item.remove();
});
// Duas áreas no menu (cliente, 2026-11-27): seletor "Avaliação | Denúncia" no topo; cada uma com o seu menu
// e a sua visão geral. Configurações, Ajuda e Suporte aparecem nas duas. Só quem vê Denúncias tem o seletor.
(() => {
  const nav = $('.nav');
  const itemDen = $('[data-nav="denuncias"]');
  if (!nav) return;
  if (!itemDen) return;
  const CHAVE_AREA = 'opiina-demo-area';
  const COMUNS = ['configuracoes', 'planos', 'ajuda', 'suporte'];
  const TELAS_COMUNS = ['configuracoes', 'integracoes', 'planos', 'ajuda'];
  let area = 'avaliacao';
  if (telaAtual === 'denuncias' || ESSENCIAL) area = 'denuncia';   // Essencial: só a área de Denúncia, sem seletor
  else if (TELAS_COMUNS.includes(telaAtual)) { try { area = sessionStorage.getItem(CHAVE_AREA) || 'avaliacao'; } catch { /* padrão */ } }
  try { sessionStorage.setItem(CHAVE_AREA, area); } catch { /* ignora */ }

  if (!ESSENCIAL) {
    nav.insertAdjacentHTML('beforebegin', `
      <div class="area" role="group" aria-label="Área do painel">
        <a class="area__opcao" href="index.html" data-area="avaliacao"${area === 'avaliacao' ? ' aria-current="true"' : ''}>${icone('estrela')}Avaliação</a>
        <a class="area__opcao" href="denuncias.html" data-area="denuncia"${area === 'denuncia' ? ' aria-current="true"' : ''}>${icone('denuncias')}Denúncia</a>
      </div>`);
    $$('.area__opcao').forEach((a) => a.addEventListener('click', () => { try { sessionStorage.setItem(CHAVE_AREA, a.dataset.area); } catch { /* ignora */ } }));
  }

  if (area === 'avaliacao') { itemDen.remove(); return; }

  // Área Denúncia: some o menu de avaliação; entram Visão geral, Lista e o canal da equipe
  $$('[data-nav]', nav).forEach((item) => { if (!COMUNS.includes(item.dataset.nav)) item.remove(); });
  const p = new URLSearchParams(location.search);
  // Canais de denúncia (2026-12-03): a lista (canais.html) e o editor (canal-editar.html) ficam em "Canais"
  const noEditor = ['canais', 'canal-editar'].includes(document.body.dataset.subtela);
  const naLista = telaAtual === 'denuncias' && !noEditor && [...p.keys()].some((k) => !['periodo', 'demo'].includes(k));
  const atual = (sim) => (telaAtual === 'denuncias' && sim ? ' aria-current="page"' : '');
  nav.insertAdjacentHTML('afterbegin', `
    <div class="nav__grupo">
      <p class="nav__titulo">Denúncias</p>
      <a class="nav__item" href="denuncias.html" data-nav-den="visao"${atual(!naLista && !noEditor)}>${icone('dashboard')}Visão geral</a>
      <a class="nav__item" href="denuncias.html?aba=lista" data-nav-den="lista"${atual(naLista)}>${icone('lista')}Lista de denúncias</a>
      <a class="nav__item" href="canais.html" data-nav-den="canais"${atual(noEditor)}>${icone('link')}Canais</a>
    </div>`);
  // Essencial: um convite discreto para os planos completos (a pesquisa NPS não está no plano)
  if (ESSENCIAL && perfilId === 'admin') {
    $('.nav__grupo', nav).insertAdjacentHTML('afterend', `
      <div class="nav__grupo">
        <p class="nav__titulo">Mais no Opiina</p>
        <a class="nav__item nav__item--plano" href="../pesquisa-nps.html#planos" data-ver-completos>${icone('estrela')}<span>Pesquisa NPS<small>Nos planos completos</small></span></a>
      </div>`);
  }
})();
$$('.nav__grupo').forEach((grupo) => { if (!$('.nav__item', grupo)) grupo.remove(); });
// Prêmios ainda em desenvolvimento (decisão do cliente): selo no item do menu
$('[data-nav="premios"]')?.insertAdjacentHTML('beforeend', '<span class="visualmente-oculto">, </span><span class="selo-dev nav__dev">Em desenvolvimento</span>');
// Partes de outras telas (ex.: cartões de ocorrências no Dashboard) somem junto com a tela
$$('[data-precisa]').forEach((el) => { if (!pode(el.dataset.precisa)) el.remove(); });

// Rodapé do menu: quem está usando + "Ver como" (só na demonstração)
const conta = $('.conta');
if (conta) {
  $('.avatar', conta).textContent = iniciais(D.usuario.nome);
  const texto = $('.conta__texto', conta);
  texto.outerHTML = `<a class="conta__texto" href="configuracoes.html?aba=conta" title="Minha conta">
    <span class="conta__nome">${esc(D.usuario.nome)}</span><span class="conta__perfil">${esc(D.usuario.perfil)}</span></a>`;
  conta.insertAdjacentHTML('beforebegin', `
    <div class="ver-como">
      <label for="ver-como">Ver como <span>(demonstração)</span></label>
      <select id="ver-como">${Object.entries(D.perfis).map(([id, p]) => `<option value="${id}"${id === perfilId ? ' selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>
      <label for="ver-plano" class="ver-como__segundo">Plano da conta <span>(demonstração)</span></label>
      <select id="ver-plano"><option value="completo"${ESSENCIAL ? '' : ' selected'}>Completo (Start, Pro, Redes)</option><option value="essencial"${ESSENCIAL ? ' selected' : ''}>Essencial (só denúncias)</option></select>
    </div>`);
  $('#ver-plano').addEventListener('change', (e) => {
    try { sessionStorage.setItem(CHAVE_PLANO, e.target.value); } catch { /* ignora */ }
    location.href = e.target.value === 'essencial' ? 'denuncias.html' : 'index.html';
  });
  // Modo escuro: chave no rodapé do menu. Sem escolha guardada, segue o tema do sistema.
  $('.ver-como').insertAdjacentHTML('beforebegin', `
    <button class="tema" type="button" aria-pressed="false" data-tema-botao>
      <span class="tema__icone" aria-hidden="true">${icone('lua')}</span>Modo escuro<span class="tema__chave" aria-hidden="true"></span>
    </button>`);
  const botaoTema = $('[data-tema-botao]');
  const raiz = document.documentElement;
  const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
  function aplicarTema(escuro) {
    if (escuro) raiz.dataset.tema = 'escuro'; else delete raiz.dataset.tema;
    botaoTema.setAttribute('aria-pressed', String(escuro));
    $('.tema__icone', botaoTema).innerHTML = icone(escuro ? 'sol' : 'lua');
  }
  aplicarTema(raiz.dataset.tema === 'escuro');
  botaoTema.addEventListener('click', () => {
    const escuro = raiz.dataset.tema !== 'escuro';
    aplicarTema(escuro);
    try { localStorage.setItem('opiina-tema', escuro ? 'escuro' : 'claro'); } catch { /* ignora */ }
  });
  sistemaEscuro.addEventListener('change', (e) => {
    let escolha = null;
    try { escolha = localStorage.getItem('opiina-tema'); } catch { /* ignora */ }
    if (!escolha) aplicarTema(e.matches);
  });

  $('#ver-como').addEventListener('change', (e) => {
    try { sessionStorage.setItem(CHAVE_PERFIL, e.target.value); } catch { /* ignora */ }
    location.reload();
  });
}

// Tela que o perfil não vê (link guardado, endereço digitado): aviso no lugar do conteúdo
const semAcesso = telaAtual && telaAtual !== 'configuracoes' && telaAtual !== 'integracoes' && D.perfis.admin.telas.includes(telaAtual) && !pode(telaAtual);
if (semAcesso) {
  const nome = D.areas.find((a) => a.id === telaAtual)?.nome || 'esta tela';
  // Fora do plano (Essencial) é diferente de fora do perfil: a tela existe para a pessoa, mas o plano não tem
  const foraDoPlano = !doPlano(telaAtual) && perfil.telas.includes(telaAtual);
  const inicio = ESSENCIAL
    ? (pode('denuncias') ? '<a class="btn btn--secundario" href="denuncias.html">Ir para Denúncias</a>' : '<a class="btn btn--secundario" href="configuracoes.html?aba=conta">Ir para Minha conta</a>')
    : '<a class="btn btn--primario" href="index.html">Ir para o Dashboard</a>';
  // Troca o elemento inteiro (não só o conteúdo): ele leva junto as marcas data-* que iniciam a tela
  const conteudo = document.createElement('div');
  conteudo.className = 'principal__conteudo';
  $('.principal__conteudo').replaceWith(conteudo);
  conteudo.innerHTML = foraDoPlano ? `
    <section class="cartao breve">
      <span class="breve__icone" aria-hidden="true">${icone('estrela')}</span>
      <h1 class="cabeca__titulo">${esc(nome)} não está no seu plano</h1>
      <p>O plano <strong>Essencial</strong> tem só o canal de denúncias. A pesquisa NPS, os feedbacks com quadro de tarefas, a IA, o ranking e as avaliações do Google, iFood e Tripadvisor vêm nos planos Start, Pro e Redes, com implantação feita por nós.</p>
      ${perfilId === 'admin'
        ? `<div class="breve__acoes">${inicio}<a class="btn btn--primario" href="../pesquisa-nps.html#planos" data-ver-completos>Ver os planos completos</a></div>`
        : `<p>Para mudar de plano, fale com quem administra a conta.</p>${inicio}`}
    </section>` : `
    <section class="cartao breve">
      <span class="breve__icone" aria-hidden="true">${icone('cadeado')}</span>
      <h1 class="cabeca__titulo">Sem acesso a ${esc(nome)}</h1>
      <p>O perfil <strong>${esc(perfil.nome)}</strong> não inclui esta área. Se você precisa dela, peça a um administrador para mudar seu perfil.</p>
      ${inicio.replace('btn--secundario', 'btn--primario')}
    </section>`;
  document.title = `${foraDoPlano ? 'Fora do seu plano' : 'Sem acesso'} — Opiina`;
}
// Ajuda: tutoriais de recursos que não estão no Essencial (conectar Google/iFood, franquias)
if (ESSENCIAL) $$('[data-so-completo]').forEach((el) => el.remove());

function atualizarSeloVencidas() {
  const selo = $('[data-selo-vencidas]');
  if (!selo) return;
  // O selo fica no item Feedbacks; só para quem trata (o Marketing não vê prazos)
  const total = pode('ocorrencias') ? abertas().filter((oc) => oc.prazo < 0).length : 0;
  selo.hidden = !total;
  // Leitor de tela: "Ocorrências, 2 vencidas" (e não "Ocorrências2")
  selo.innerHTML = `<span aria-hidden="true">${total}</span><span class="visualmente-oculto">, ${total} ${total === 1 ? 'vencida' : 'vencidas'}</span>`;
}
atualizarSeloVencidas();

// Sair: encerra a sessão de demonstração
$$('[data-sair]').forEach((link) => link.addEventListener('click', () => {
  try { ['opiina-demo', CHAVE_OC, 'opiina-demo-aviso-vespera'].forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignora */ }
}));

// Tela "em breve": mostra o nome da tela pedida
const nomesTelas = { ranking: 'Ranking', denuncias: 'Denúncias', pesquisas: 'Pesquisas', clientes: 'Clientes', premios: 'Prêmios', configuracoes: 'Configurações', integracoes: 'Integrações' };
const tituloBreve = $('[data-breve-titulo]');
if (tituloBreve && nomesTelas[telaAtual]) {
  tituloBreve.textContent = nomesTelas[telaAtual];
  document.title = `${nomesTelas[telaAtual]} — Opiina`;
  // Prêmios: a ideia ainda está em desenvolvimento (decisão do cliente). O protótipo feito fica em premios.html, fora do menu.
  if (telaAtual === 'premios') {
    tituloBreve.insertAdjacentHTML('beforeend', ' <span class="selo-dev">Em desenvolvimento</span>');
    $('.breve p').textContent = 'Os prêmios para clientes ainda estão sendo definidos. Esta área chega quando a ideia estiver pronta.';
    $('.breve__icone').innerHTML = icone('premios');
  }
}

// ---------- Dashboard ----------
const dash = $('[data-dashboard]');
if (dash) iniciarDashboard();

function iniciarDashboard() {
  const filtros = { unidade: 'todas', periodo: 30 };
  const verOcorrencias = pode('ocorrencias');
  const selUnidade = $('#filtro-unidade');
  const selPeriodo = $('#filtro-periodo');

  const hora = new Date().getHours();
  $('[data-saudacao]').textContent = `${hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'}, ${D.usuario.primeiroNome}`;

  D.unidades.forEach((u) => selUnidade.add(new Option(u, u)));
  selUnidade.addEventListener('change', () => { filtros.unidade = selUnidade.value; desenhar(); });
  selPeriodo.addEventListener('change', () => { filtros.periodo = Number(selPeriodo.value); desenhar(); });

  // Na abertura, cada número começa a contar quando o cartão dele entra (mesma cascata do CSS)
  let abrindo = true;
  const atrasoDoCartao = (el) => (abrindo ? Number(el.closest('[style*="--ordem"]')?.style.getPropertyValue('--ordem') || 0) * 70 + 250 : 0);

  function desenhar() {
    const unidades = filtros.unidade === 'todas' ? D.unidades : [filtros.unidade];
    const periodo = D.periodos[filtros.periodo];
    const nomeUnidade = filtros.unidade === 'todas' ? 'Todas as unidades' : filtros.unidade;
    const contexto = $('[data-contexto]');
    contexto.textContent = `${periodo.rotulo} · ${nomeUnidade}`;
    if (!abrindo) {   // reinicia o destaque a cada troca
      contexto.classList.remove('contexto--mudou');
      void contexto.offsetWidth;
      contexto.classList.add('contexto--mudou');
    }

    // Números por unidade no período
    const porUnidade = D.unidades.map((u) => {
      const r = D.resumo[u];
      const respostas = Math.round(r.respostas * periodo.volume);
      const promotores = r.promotores + periodo.ajuste;
      const detratores = r.detratores - periodo.ajuste;
      return { nome: u, respostas, promotores, passivos: 100 - promotores - detratores, detratores, nps: promotores - detratores };
    });
    const escolhidas = porUnidade.filter((u) => unidades.includes(u.nome));
    const respostas = escolhidas.reduce((s, u) => s + u.respostas, 0);
    const media = (campo) => escolhidas.reduce((s, u) => s + u[campo] * u.respostas, 0) / respostas;
    const pct = { promotores: Math.round(media('promotores')), detratores: Math.round(media('detratores')) };
    pct.passivos = 100 - pct.promotores - pct.detratores;
    const nps = pct.promotores - pct.detratores;

    // Tendência semanal (média ponderada pelas respostas)
    const pesos = escolhidas.map((u) => D.resumo[u.nome].respostas);
    const serie = D.tendencia[D.unidades[0]].map((_, i) => Math.round(
      escolhidas.reduce((s, u, j) => s + D.tendencia[u.nome][i] * pesos[j], 0) / pesos.reduce((a, b) => a + b, 0)
    ));
    const variacao = serie[serie.length - 1] - serie[serie.length - 5];

    const ocs = abertas().filter((oc) => unidades.includes(oc.unidade));
    const vencidas = ocs.filter((oc) => oc.prazo < 0);
    const qsUnidade = filtros.unidade === 'todas' ? '' : `&unidade=${encodeURIComponent(filtros.unidade)}`;

    // Indicadores
    const kpi = (nome, valor, formato) => {
      const el = $(`[data-kpi="${nome}"]`);
      animarNumero(el, valor, { formato, atraso: atrasoDoCartao(el) });
    };
    kpi('nps', nps);
    kpi('respostas', respostas, numero);
    $('[data-kpi="nps-nota"]').innerHTML = variacao === 0
      ? 'Estável nas últimas 4 semanas'
      : `<strong class="${variacao > 0 ? 'sobe' : 'desce'}">${variacao > 0 ? '▲ +' : '▼ '}${variacao}</strong> nas últimas 4 semanas`;
    $('[data-kpi="respostas-nota"]').textContent = `${pct.promotores}% deram nota 9 ou 10`;
    // Cartões de ocorrências: só para perfis que veem Ocorrências (o Marketing não vê)
    if (verOcorrencias) {
      kpi('abertas', ocs.length);
      kpi('vencidas', vencidas.length);
      $('[data-kpi="abertas-nota"]').textContent = `${ocs.filter((oc) => !oc.responsavel).length} sem responsável`;
      $('[data-kpi="vencidas-nota"]').textContent = vencidas.length ? 'Passaram do prazo. Resolva primeiro.' : 'Nenhuma fora do prazo';
      $('[data-kpi-cartao="vencidas"]').classList.toggle('kpi--alerta', vencidas.length > 0);
      $('[data-kpi-link="abertas"]').href = `feedbacks.html?acao=abertas${qsUnidade}`;
      $('[data-kpi-link="vencidas"]').href = `feedbacks.html?acao=vencidas${qsUnidade}`;
    }
    $('[data-kpi-link="nps"]').href = `ranking.html?periodo=${filtros.periodo}`;
    $('[data-kpi-link="respostas"]').href = `feedbacks.html?periodo=${filtros.periodo === 7 ? 7 : 30}${qsUnidade}`;

    desenharTendencia(serie);
    desenharDistribuicao(nps, pct, respostas);
    desenharAtencao(ocs);
    desenharTemas(unidades);
    desenharUnidades(porUnidade);
    abrindo = false;
  }

  // ----- Gráfico: desenha na abertura; nas trocas, a curva se transforma até a nova -----
  const grafico = $('[data-grafico-tendencia]');
  let serieAtual = null;
  let quadroGrafico;
  const limites = (serie) => ({
    min: Math.floor((Math.min(...serie) - 6) / 10) * 10,
    max: Math.ceil((Math.max(...serie) + 6) / 10) * 10,
  });

  function desenharTendencia(serie) {
    const ultimo = serie[serie.length - 1];
    grafico.setAttribute('aria-label', `NPS por semana nas últimas 12 semanas: ${serie.join(', ')}. Começa em ${serie[0]} e está em ${ultimo}.`);
    const de = serieAtual;
    serieAtual = serie;
    cancelAnimationFrame(quadroGrafico);
    if (!de || semMovimento()) {
      grafico.classList.toggle('grafico--entrada', !de && !semMovimento());
      pintarTendencia(serie, limites(serie));
      return;
    }
    grafico.classList.remove('grafico--entrada');
    const limDe = limites(de), limPara = limites(serie);
    const inicio = performance.now();
    const passo = (agora) => {
      const p = suavizar((agora - inicio) / 700);
      const meio = (a, b) => a + (b - a) * p;
      const terminou = p >= 1;
      // No último quadro, os pontos "saltam" em sequência e o ponto da semana atual pulsa
      pintarTendencia(
        serie.map((v, i) => meio(de[i], v)),
        { min: meio(limDe.min, limPara.min), max: meio(limDe.max, limPara.max) },
        { atualizado: terminou },
      );
      if (!terminou) quadroGrafico = requestAnimationFrame(passo);
    };
    quadroGrafico = requestAnimationFrame(passo);
  }

  function pintarTendencia(serie, { min, max }, { atualizado = false } = {}) {
    const L = 640, A = 230, esq = 36, dir = 16, topo = 22, base = 30;
    const x = (i) => esq + (i * (L - esq - dir)) / (serie.length - 1);
    const y = (v) => topo + ((max - v) * (A - topo - base)) / (max - min);
    let svg = '';
    // Durante a transformação os limites são fracionários: as linhas de grade ficam nas dezenas
    for (let v = Math.ceil(min / 10) * 10; v <= max + 0.01; v += 10) {
      svg += `<line class="grafico__grade" x1="${esq}" x2="${L - dir}" y1="${y(v)}" y2="${y(v)}"/>`;
      svg += `<text class="grafico__eixo" x="${esq - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    serie.forEach((_, i) => {
      if (i % 2 === 1 || i > serie.length - 3) return;   // o fim do eixo é "Esta semana"
      svg += `<text class="grafico__eixo" x="${x(i)}" y="${A - 6}" text-anchor="middle">${dataCurta(diaRelativo(-7 * (serie.length - 1 - i)))}</text>`;
    });
    svg += `<text class="grafico__eixo" x="${x(serie.length - 1)}" y="${A - 6}" text-anchor="end">Esta semana</text>`;
    const pontos = serie.map((v, i) => `${x(i)},${y(v)}`).join(' ');
    svg += `<defs><linearGradient id="area-nps" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".18"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></linearGradient></defs>`;
    svg += `<polygon class="grafico__area" fill="url(#area-nps)" points="${x(0)},${A - base} ${pontos} ${x(serie.length - 1)},${A - base}"/>`;
    svg += `<polyline class="grafico__linha" pathLength="1" points="${pontos}"/>`;   // pathLength: a animação de desenhar usa 0→1
    const ultimo = serie[serie.length - 1];
    if (atualizado) svg += `<circle class="grafico__pulso" cx="${x(serie.length - 1)}" cy="${y(ultimo)}" r="5"/>`;
    serie.forEach((v, i) => {
      const fim = i === serie.length - 1;
      const classes = `grafico__ponto${fim ? ' grafico__ponto--fim' : ''}${atualizado ? ' grafico__ponto--pula' : ''}`;
      svg += `<circle class="${classes}" style="--i: ${i}" cx="${x(i)}" cy="${y(v)}" r="${fim ? 5 : 3.5}"/>`;
    });
    svg += `<text class="grafico__valor" x="${x(serie.length - 1)}" y="${y(ultimo) - 12}" text-anchor="end">NPS ${Math.round(ultimo)}</text>`;
    grafico.innerHTML = svg;
  }

  // ----- Distribuição: as 3 faixas são criadas uma vez e só mudam de largura -----
  const faixas = [
    { chave: 'promotores', nome: 'Promotores', faixa: '9–10', cor: 'var(--promotor)' },
    { chave: 'passivos', nome: 'Passivos', faixa: '7–8', cor: 'var(--passivo)' },
    { chave: 'detratores', nome: 'Detratores', faixa: '0–6', cor: 'var(--detrator)' },
  ];
  const barraNps = $('[data-dist-barra]');
  barraNps.innerHTML = faixas.map((f) => `<span style="background:${f.cor}"></span>`).join('');
  // Legenda criada uma vez: só os números mudam (e contam do valor anterior ao novo)
  const legenda = $('[data-dist-legenda]');
  legenda.innerHTML = faixas.map((f) => `
    <li><span class="legenda__cor" style="background:${f.cor}" aria-hidden="true"></span>
      <span>${f.nome} <span class="legenda__faixa">(nota ${f.faixa})</span></span>
      <span class="legenda__valor"><span data-pct="${f.chave}">0</span>% · <span data-qtd="${f.chave}">0</span></span></li>`).join('');

  function desenharDistribuicao(nps, pct, respostas) {
    const numeroNps = $('[data-dist-nps]');
    animarNumero(numeroNps, nps, { atraso: atrasoDoCartao(numeroNps) });
    const atraso = atrasoDoCartao(barraNps);
    faixas.forEach((f, i) => {
      const s = $$('span', barraNps)[i];
      animarLargura(s, s.style.width || '0%', `${pct[f.chave]}%`, abrindo ? atraso + i * 120 : 0);   // abre em sequência; nas trocas, parte da largura anterior
      animarNumero($(`[data-pct="${f.chave}"]`, legenda), pct[f.chave], { atraso: abrindo ? atraso + i * 120 : 0 });
      animarNumero($(`[data-qtd="${f.chave}"]`, legenda), Math.round(respostas * pct[f.chave] / 100), { formato: numero, atraso: abrindo ? atraso + i * 120 : 0 });
    });
  }

  function desenharAtencao(ocs) {
    const lista = $('[data-atencao]');
    if (!lista) return;   // perfil sem Ocorrências: o cartão não existe
    const urgentes = ocs
      .filter((oc) => oc.prazo <= 0 || !oc.responsavel)
      .sort((a, b) => a.prazo - b.prazo)
      .slice(0, 4);
    if (!urgentes.length) {
      lista.innerHTML = `<li class="vazio"><strong>Tudo em dia</strong>Nenhuma ocorrência vencida ou sem responsável.</li>`;
      return;
    }
    lista.innerHTML = urgentes.map((oc) => {
      const p = prazoInfo(oc);
      return `<li><a class="atencao__item" href="feedbacks.html?abrir=${oc.id}">
        <span class="nota nota--${categoria(oc.nota)}" aria-label="Nota ${oc.nota}">${oc.nota}</span>
        <span class="atencao__texto">${esc(oc.comentario)}</span>
        <span class="atencao__meta"><span class="prazo ${p.classe}">${icone('relogio')}${p.texto}</span><span>${esc(oc.unidade)}</span>${oc.responsavel ? '' : '<span>Sem responsável</span>'}</span>
      </a></li>`;
    }).join('');
  }

  // ----- Temas: uma linha por tema, criada uma vez. Quando a ordem muda, as linhas deslizam
  // até a nova posição (técnica FLIP: mede antes, reordena, anima a diferença) -----
  const listaTemas = $('[data-temas]');
  listaTemas.innerHTML = D.temas.map((t) => `
    <li data-tema="${esc(t.nome)}"><span class="temas__nome">${esc(t.nome)}</span>
      <span class="temas__trilho" aria-hidden="true"><span class="temas__barra"></span></span>
      <span class="temas__total"><span data-total>0</span><span class="visualmente-oculto"> menções</span></span></li>`).join('');

  function desenharTemas(unidades) {
    const temas = D.temas
      .map((t) => ({ nome: t.nome, total: unidades.reduce((s, u) => s + t.unidades[u], 0) }))
      .sort((a, b) => b.total - a.total);
    const maior = temas[0].total;
    const linhas = $$('li', listaTemas);
    const antes = new Map(linhas.map((li) => [li, li.getBoundingClientRect().top]));
    const atraso = abrindo ? atrasoDoCartao(listaTemas) : 0;

    temas.forEach((t, i) => {
      const li = $(`[data-tema="${t.nome}"]`, listaTemas);
      listaTemas.append(li);   // reordena (move o elemento, não recria)
      const barra = $('.temas__barra', li);
      animarLargura(barra, barra.style.width || '0%', `${(t.total / maior) * 100}%`, atraso + (abrindo ? i * 40 : 0));
      animarNumero($('[data-total]', li), t.total, { atraso });
    });

    if (abrindo || semMovimento()) return;
    linhas.forEach((li) => {
      const desloca = antes.get(li) - li.getBoundingClientRect().top;
      if (Math.abs(desloca) < 1) return;
      li.animate([{ transform: `translateY(${desloca}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  }

  function desenharUnidades(porUnidade) {
    const corpo = $('[data-tabela-unidades]');
    corpo.innerHTML = [...porUnidade].sort((a, b) => b.nps - a.nps).map((u) => {
      const abertasUnidade = abertas().filter((oc) => oc.unidade === u.nome).length;
      const destaque = filtros.unidade === u.nome ? ' data-destaque' : '';
      return `<tr${destaque}>
        <th scope="row">${esc(u.nome)}</th>
        <td class="num"><span data-conta="respostas" data-de="${anterior[u.nome]?.respostas ?? 0}" data-alvo="${u.respostas}">${numero(u.respostas)}</span></td>
        <td class="num"><strong data-conta="nps" data-de="${anterior[u.nome]?.nps ?? 0}" data-alvo="${u.nps}">${u.nps}</strong><span class="mini-barra" aria-hidden="true"><span data-unidade-barra="${esc(u.nome)}" data-largura="${Math.max(u.nps, 0)}%"></span></span></td>
        <td class="num">${u.promotores}%</td>
        <td class="num">${u.detratores}%</td>
        ${verOcorrencias ? `<td class="num"><a class="cartao__link" style="margin:0;min-height:0" href="feedbacks.html?acao=abertas&unidade=${encodeURIComponent(u.nome)}">${abertasUnidade}<span class="visualmente-oculto"> ocorrências abertas em ${esc(u.nome)}</span></a></td>` : ''}
      </tr>`;
    }).join('');
    // As barras partem da largura que tinham antes da troca (na abertura, de 0)
    const atraso = abrindo ? atrasoDoCartao(corpo) : 0;
    $$('[data-unidade-barra]', corpo).forEach((b) => {
      const de = anterior[b.dataset.unidadeBarra]?.nps ?? 0;
      animarLargura(b, `${Math.max(de, 0)}%`, b.dataset.largura, atraso);
    });
    // Respostas e NPS contam do valor anterior ao novo
    $$('[data-conta]', corpo).forEach((el) => {
      el.dataset.valor = el.dataset.de;
      animarNumero(el, Number(el.dataset.alvo), { formato: el.dataset.conta === 'respostas' ? numero : String, atraso });
    });
    porUnidade.forEach((u) => { anterior[u.nome] = { nps: u.nps, respostas: u.respostas }; });
  }
  const anterior = {};

  desenhar();
}

// ---------- Teste grátis de 7 dias com cartão (cliente, 2026-12-07; substitui o de 2026-11-23) ----------
// O cliente escolhe o plano no site, cria a conta e cadastra o cartão na Stripe (assinatura com trial_period_days: 7).
// Dia 1 = cadastro; dias 1 a 7 grátis; no 8º dia a Stripe cobra sozinha e o painel segue liberado.
// No dia 6 (penúltimo dia), um aviso conta quando e quanto vai ser cobrado, com "Trocar de plano" e "Cancelar o teste".
// O painel só trava se a cobrança falhar (cartão recusado): aí pede para atualizar o cartão ou escolher outro plano.
// Quem cuida da assinatura é o Administrador. No app, trocar plano, cartão e cancelar = portal do cliente da Stripe.
const CHAVE_TESTE = 'opiina-demo-teste';
const CHAVE_PLANO_TESTE = 'opiina-demo-plano-teste';
const AVISO_VESPERA = 'opiina-demo-aviso-vespera';
const CARTAO_FINAL = '4242';   // cartão de exemplo
const PLANOS_COMPLETOS = [
  { id: 'start', nome: 'Start', preco: 'R$ 147,00', desc: '1 unidade · 3 usuários · todas as funções' },
  { id: 'pro', nome: 'Pro', preco: 'R$ 297,00', desc: 'Até 3 unidades · 10 usuários · todas as funções', destaque: true },
  { id: 'redes', nome: 'Redes', preco: 'R$ 697,00', desc: 'Unidades e usuários ilimitados · todas as funções' },
];
const PLANO_ESSENCIAL = { id: 'essencial', nome: 'Essencial', preco: 'R$ 97,00', desc: '1 unidade · 3 usuários · só o canal de denúncias' };
// Conta no Essencial: os cartões trazem o Essencial e os completos
const PLANOS_TESTE = ESSENCIAL ? [PLANO_ESSENCIAL, ...PLANOS_COMPLETOS] : PLANOS_COMPLETOS;
const OPCOES_TESTE = [
  ['1', 'Dia 1 de 7'], ['3', 'Dia 3 de 7'], ['5', 'Dia 5 de 7'], ['6', 'Dia 6 de 7 (penúltimo dia)'], ['7', 'Dia 7 (último dia grátis)'],
  ['falhou', 'Cobrança recusada (bloqueado)'], ['assinante', 'Plano já pago'],
];
const estadoTeste = (() => {
  try { const v = sessionStorage.getItem(CHAVE_TESTE); if (OPCOES_TESTE.some(([id]) => id === v)) return v; } catch { /* usa o padrão */ }
  return '3';
})();
const diaTeste = Number(estadoTeste) || null;   // null = cobrança recusada ou assinante
// Plano escolhido no cadastro (no protótipo: Essencial na conta Essencial, Pro nas outras; dá para trocar)
const planoConta = (() => {
  let id = null;
  try { id = sessionStorage.getItem(CHAVE_PLANO_TESTE); } catch { /* usa o padrão */ }
  return PLANOS_TESTE.find((p) => p.id === id) || PLANOS_TESTE.find((p) => p.id === (ESSENCIAL ? 'essencial' : 'pro'));
})();
const ADMIN_DA_CONTA = D.usuarios.find((u) => u.perfil === 'admin').nome;
const souAdmin = perfilId === 'admin';
const dataDia = (deslocamento) => dataCurta(diaRelativo(deslocamento));
const fimDoTeste = diaTeste ? 7 - diaTeste : -1;   // último dia grátis, em dias a partir de hoje
const dataCobranca = dataDia(fimDoTeste + 1);       // 8º dia: primeira cobrança

// Seletor da demonstração, junto do "Ver como"
$('.ver-como')?.insertAdjacentHTML('beforeend', `
  <label for="sim-teste" class="ver-como__segundo">Teste grátis <span>(demonstração)</span></label>
  <select id="sim-teste">${OPCOES_TESTE.map(([id, nome]) => `<option value="${id}"${id === estadoTeste ? ' selected' : ''}>${nome}</option>`).join('')}</select>`);
$('#sim-teste')?.addEventListener('change', (e) => {
  try { sessionStorage.setItem(CHAVE_TESTE, e.target.value); sessionStorage.removeItem(AVISO_VESPERA); } catch { /* ignora */ }
  location.reload();
});

function cartoesPlanos(lista = PLANOS_TESTE, marcado = planoConta.id) {
  return `<fieldset class="teste-planos">
    <legend class="visualmente-oculto">Escolha o plano</legend>
    ${lista.map((p) => `
      <label class="teste-plano${p.destaque ? ' teste-plano--destaque' : ''}">
        <input type="radio" name="plano-teste" value="${p.id}"${p.id === marcado ? ' checked' : ''}>
        <span class="teste-plano__nome">${p.nome}${p.destaque ? ' <em>Mais popular</em>' : ''}${p.id === planoConta.id ? ' <span class="teste-plano__atual">seu plano</span>' : ''}</span>
        <span class="teste-plano__preco">${p.preco}<small>/mês</small></span>
        <span class="teste-plano__desc">${p.desc}</span>
      </label>`).join('')}
  </fieldset>`;
}
const recadoAdmin = () => `<p class="teste-recado">${icone('pessoa')}<span>Quem cuida da assinatura é a pessoa que administra a conta: <strong>${esc(ADMIN_DA_CONTA)}</strong>.</span></p>`;
const resumoCobranca = () => `<strong>${planoConta.preco} do plano ${planoConta.nome}</strong> no cartão final ${CARTAO_FINAL}`;

// Botão principal das janelas com cartões de plano.
// modo 'teste': durante o teste, troca o plano da primeira cobrança (no app, portal do cliente da Stripe).
// modo 'recusado': painel travado; atualiza o cartão e paga (no app, portal/Checkout da Stripe).
// modo 'completos': conta Essencial passando para um plano completo.
function ligarPagamento(caixa, modo) {
  const botao = $('[data-teste-pagar]', caixa);
  if (!botao) return;
  const escolhido = () => PLANOS_TESTE.find((x) => x.id === $('input[name="plano-teste"]:checked', caixa).value);
  const atualizar = () => {
    const p = escolhido();
    if (modo === 'teste') botao.textContent = p.id === planoConta.id ? `Continuar com o ${p.nome}` : `Mudar para o ${p.nome} · ${p.preco}/mês`;
    else if (modo === 'recusado') botao.textContent = `Atualizar o cartão e pagar · ${p.preco}`;
    else botao.textContent = `Mudar para o ${p.nome} · ${p.preco}/mês`;
  };
  caixa.addEventListener('change', atualizar);
  atualizar();
  botao.addEventListener('click', () => {
    const p = escolhido();
    if (modo === 'teste' && p.id === planoConta.id) { caixa.close?.(); return; }
    const nota = $('[data-teste-nota]', caixa);
    nota.hidden = false;
    if (modo === 'teste') {
      nota.innerHTML = `Protótipo: no app, a troca é feita no portal do cliente da <strong>Stripe</strong>, sem cobrança agora. A primeira cobrança, em ${dataCobranca}, já sai com o plano novo.
        <button type="button" class="teste-simular" data-teste-simular>Simular a troca</button>`;
    } else {
      nota.innerHTML = `Protótipo: no app, este botão leva à página segura da <strong>Stripe</strong>.
        <button type="button" class="teste-simular" data-teste-simular>Simular pagamento aprovado</button>`;
    }
    $('[data-teste-simular]', nota).addEventListener('click', () => {
      try {
        sessionStorage.setItem(CHAVE_PLANO_TESTE, p.id);
        sessionStorage.setItem(CHAVE_PLANO, p.id === 'essencial' ? 'essencial' : 'completo');
        if (modo !== 'teste') sessionStorage.setItem(CHAVE_TESTE, 'assinante');
      } catch { /* ignora */ }
      if (modo === 'teste') location.reload();
      else location.href = `../pagamento-concluido.html?plan=${p.id}`;
    });
  });
}

// Janela dos avisos que fecham (mesmo visual das confirmações)
function abrirAvisoTeste(tipo) {
  let dlg = $('[data-teste-janela]');
  if (!dlg) {
    document.body.insertAdjacentHTML('beforeend', '<dialog class="confirmar teste-janela" aria-labelledby="teste-titulo" aria-describedby="teste-texto" data-teste-janela></dialog>');
    dlg = $('[data-teste-janela]');
  }
  const conteudos = {
    // Dia 6: o teste acaba amanhã; a cobrança é automática no dia seguinte
    vespera: {
      icone: 'relogio', classe: 'confirmar__icone teste-icone--alerta',
      titulo: 'Seu teste grátis acaba amanhã',
      texto: `Os 7 dias grátis vão até <strong>amanhã (${dataDia(1)})</strong>. Em <strong>${dataCobranca}</strong> cobramos ${resumoCobranca()}. Para continuar, não precisa fazer nada.`,
      corpo: souAdmin ? '' : recadoAdmin(),
      acoes: souAdmin
        ? `<button class="btn btn--secundario" type="button" data-teste-cancelar>Cancelar o teste</button><button class="btn btn--secundario" type="button" data-teste-ver-planos>Trocar de plano</button><button class="btn btn--primario" type="button" data-teste-fechar>Continuar com o ${planoConta.nome}</button>`
        : '<button class="btn btn--primario" type="button" data-teste-fechar>Entendi</button>',
    },
    // Faixa › "Gerenciar assinatura" e "Trocar de plano"
    planos: {
      icone: 'premios', classe: 'confirmar__icone',
      titulo: 'Sua assinatura',
      texto: diaTeste
        ? `Teste grátis até <strong>${dataDia(fimDoTeste)}</strong>. A primeira cobrança, em <strong>${dataCobranca}</strong>, é de ${resumoCobranca()}. Quer outro plano? Escolha abaixo.`
        : `Seu plano é o <strong>${planoConta.nome}</strong>, cobrado no cartão final ${CARTAO_FINAL}.`,
      corpo: cartoesPlanos(),
      acoes: `${diaTeste ? '<button class="btn btn--secundario" type="button" data-teste-cancelar>Cancelar o teste</button>' : ''}<button class="btn btn--secundario" type="button" data-teste-fechar>Fechar</button><button class="btn btn--primario" type="button" data-teste-pagar>Continuar</button>`,
    },
    cancelar: {
      icone: 'alerta', classe: 'confirmar__icone confirmar__icone--perigo',
      titulo: 'Cancelar o teste grátis?',
      texto: `Cancelando agora, <strong>nada é cobrado</strong>. O painel continua liberado até o fim do teste (${dataDia(fimDoTeste)}) e depois fica bloqueado. Dá para voltar a assinar quando quiser.`,
      corpo: '',
      acoes: '<button class="btn btn--secundario" type="button" data-teste-fechar>Voltar</button><button class="btn btn--perigo" type="button" data-teste-confirmar-cancelar>Cancelar o teste</button>',
    },
    // Essencial → plano completo (menu "Pesquisa NPS" e telas fora do plano)
    completos: {
      icone: 'estrela', classe: 'confirmar__icone',
      titulo: 'Leve o Opiina completo',
      texto: 'Seu plano é o <strong>Essencial</strong>, só com o canal de denúncias. Nos planos completos você tem também a pesquisa NPS, os feedbacks com quadro de tarefas, a IA, o ranking, as avaliações do Google, iFood e Tripadvisor e a implantação feita por nós. O canal e as denúncias continuam como estão.',
      corpo: cartoesPlanos(PLANOS_COMPLETOS, 'pro'),
      acoes: '<button class="btn btn--secundario" type="button" data-teste-fechar>Agora não</button><button class="btn btn--primario" type="button" data-teste-pagar>Mudar de plano</button>',
    },
  };
  const c = conteudos[tipo];
  dlg.innerHTML = `
    <span class="${c.classe}" aria-hidden="true">${icone(c.icone)}</span>
    <h2 id="teste-titulo" tabindex="-1">${c.titulo}</h2>
    <p id="teste-texto">${c.texto}</p>
    ${c.corpo}
    <p class="teste-nota" data-teste-nota hidden></p>
    <div class="confirmar__acoes">${c.acoes}</div>`;
  $$('[data-teste-fechar]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  $('[data-teste-ver-planos]', dlg)?.addEventListener('click', () => abrirAvisoTeste('planos'));
  $('[data-teste-cancelar]', dlg)?.addEventListener('click', () => abrirAvisoTeste('cancelar'));
  $('[data-teste-confirmar-cancelar]', dlg)?.addEventListener('click', () => {
    const nota = $('[data-teste-nota]', dlg);
    nota.hidden = false;
    nota.textContent = `Protótipo: no app, o cancelamento é feito no portal do cliente da Stripe. Nada é cobrado, e o painel fica liberado até ${dataDia(fimDoTeste)}.`;
  });
  if (tipo !== 'vespera') ligarPagamento(dlg, tipo === 'completos' ? 'completos' : 'teste');
  if (!dlg.open) dlg.showModal();
  ($('[data-teste-fechar]', dlg) || $('h2', dlg)).focus();
}

// Cobrança recusada: cobre o painel inteiro. Não fecha; só sai atualizando o cartão (pagando) ou saindo da conta.
function bloquearPainel() {
  document.body.insertAdjacentHTML('beforeend', `
    <div class="inativa" role="dialog" aria-modal="true" aria-labelledby="inativa-titulo" data-inativa>
      <div class="inativa__cartao">
        <span class="confirmar__icone confirmar__icone--perigo" aria-hidden="true">${icone('cadeado')}</span>
        <h1 id="inativa-titulo" tabindex="-1">Painel bloqueado</h1>
        <p>Não conseguimos cobrar ${resumoCobranca()} em <strong>${dataDia(-1)}</strong>, depois dos 7 dias grátis.
          ${souAdmin ? 'Para liberar o painel, atualize o cartão ou escolha outro plano.' : `Para liberar o painel, quem administra a conta (<strong>${esc(ADMIN_DA_CONTA)}</strong>) precisa atualizar o cartão.`}</p>
        ${souAdmin ? cartoesPlanos() : ''}
        <p class="teste-nota" data-teste-nota hidden></p>
        <div class="confirmar__acoes">
          <a class="btn btn--secundario" href="../login.html" data-sair-bloqueio>Sair</a>
          ${souAdmin ? '<button class="btn btn--primario" type="button" data-teste-pagar>Pagar</button>' : ''}
        </div>
        <p class="inativa__demo">Protótipo: <button type="button" class="teste-simular" data-bloqueio-voltar>voltar para o dia 3 do teste</button></p>
      </div>
    </div>`);
  const tela = $('[data-inativa]');
  // O painel por trás fica fora do alcance do mouse, do teclado e do leitor de tela
  $$('body > *:not([data-inativa])').forEach((el) => el.setAttribute('inert', ''));
  $('[data-sair-bloqueio]', tela).addEventListener('click', () => {
    try { ['opiina-demo', CHAVE_OC, AVISO_VESPERA].forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignora */ }
  });
  // Só na demonstração: com o painel bloqueado, o seletor do menu fica inacessível
  $('[data-bloqueio-voltar]', tela).addEventListener('click', () => {
    try { sessionStorage.setItem(CHAVE_TESTE, '3'); } catch { /* ignora */ }
    location.reload();
  });
  ligarPagamento(tela, 'recusado');
  $('h1', tela).focus();
}

// Faixa no topo de todas as telas do painel durante o teste
function faixaTeste() {
  const principal = $('.principal');
  if (!principal || !diaTeste) return;
  const urgente = diaTeste >= 6;
  const quando = diaTeste === 7 ? 'hoje é o último dia' : `faltam ${8 - diaTeste} dias`;
  const detalhe = souAdmin
    ? `(até ${dataDia(fimDoTeste)}) · primeira cobrança em ${dataCobranca}: ${planoConta.nome}, ${planoConta.preco}, cartão final ${CARTAO_FINAL}`
    : `(dia ${diaTeste} de 7, até ${dataDia(fimDoTeste)})`;
  principal.insertAdjacentHTML('afterbegin', `
    <div class="teste-faixa${urgente ? ' teste-faixa--urgente' : ''}">
      ${icone('relogio')}
      <p><strong>Teste grátis: ${quando}</strong> <span>${detalhe}</span></p>
      ${souAdmin ? (telaAtual === 'planos' ? '' : '<a class="btn btn--secundario teste-faixa__botao" href="planos.html">Ver planos e assinar</a>') : `<span class="teste-faixa__admin">Assinatura com ${esc(ADMIN_DA_CONTA)}</span>`}
    </div>`);
  $('[data-teste-escolher]')?.addEventListener('click', () => abrirAvisoTeste('planos'));
}

// Essencial: "Pesquisa NPS" no menu e "Ver os planos completos" abrem a troca de plano (sem JS, vão ao site)
document.addEventListener('click', (e) => {
  if (!ESSENCIAL || !e.target.closest('[data-ver-completos]')) return;
  e.preventDefault();
  if (lateral?.hasAttribute('data-aberto')) menuAberto(false);
  abrirAvisoTeste('completos');
});

if ($('.principal') && $('.nav')) {
  faixaTeste();
  if (estadoTeste === 'falhou') bloquearPainel();
  else if (diaTeste === 6) {
    try { if (!sessionStorage.getItem(AVISO_VESPERA)) { sessionStorage.setItem(AVISO_VESPERA, '1'); abrirAvisoTeste('vespera'); } } catch { abrirAvisoTeste('vespera'); }
  }
}

// ---------- Tela Planos (cliente, 2026-12-07: "a área dos planos onde a pessoa pode comprar direto") ----------
// Só o administrador. Durante o teste: assinar agora (encerra o teste e cobra hoje), em qualquer plano.
// Já assinante: ver o plano atual e mudar de plano. No app, tudo isso passa pela Stripe
// (Checkout/assinatura com trial_end: 'now' para assinar já; portal do cliente para trocar de plano).
const ITENS_PLANO = {
  essencial: ['1 unidade e 3 usuários', 'Só o canal de denúncias', 'Sem implantação'],
  start: ['1 unidade e 3 usuários', 'Todas as funções do Opiina', 'Implantação feita por nós'],
  pro: ['Até 3 unidades e 10 usuários', 'Todas as funções do Opiina', 'Implantação feita por nós'],
  redes: ['Unidades e usuários ilimitados', 'Todas as funções do Opiina', 'Implantação feita por nós'],
};
const TODOS_PLANOS = ESSENCIAL ? [PLANO_ESSENCIAL, ...PLANOS_COMPLETOS] : [...PLANOS_COMPLETOS, PLANO_ESSENCIAL];   // o plano da conta vem antes

function confirmarCompra(p) {
  let dlg = $('[data-compra-janela]');
  if (!dlg) {
    document.body.insertAdjacentHTML('beforeend', '<dialog class="confirmar teste-janela" aria-labelledby="compra-titulo" aria-describedby="compra-texto" data-compra-janela></dialog>');
    dlg = $('[data-compra-janela]');
  }
  const assinar = Boolean(diaTeste);
  const texto = assinar
    ? `O teste grátis termina hoje e cobramos <strong>${p.preco}</strong> no cartão final ${CARTAO_FINAL}. As próximas cobranças vêm todo mês, nesta mesma data. Sem fidelidade: cancele quando quiser.`
    : `Seu plano passa de <strong>${planoConta.nome}</strong> para <strong>${p.nome}</strong> (${p.preco}/mês), no cartão final ${CARTAO_FINAL}. A Stripe acerta a diferença na próxima cobrança.`;
  dlg.innerHTML = `
    <span class="confirmar__icone" aria-hidden="true">${icone('premios')}</span>
    <h2 id="compra-titulo" tabindex="-1">${assinar ? `Assinar o ${p.nome} agora?` : `Mudar para o ${p.nome}?`}</h2>
    <p id="compra-texto">${texto}</p>
    <p class="teste-nota" data-teste-nota hidden></p>
    <div class="confirmar__acoes">
      <button class="btn btn--secundario" type="button" data-compra-voltar>Voltar</button>
      <button class="btn btn--primario" type="button" data-compra-ok>${assinar ? `Assinar e pagar ${p.preco}` : `Mudar para o ${p.nome}`}</button>
    </div>`;
  $('[data-compra-voltar]', dlg).addEventListener('click', () => dlg.close());
  $('[data-compra-ok]', dlg).addEventListener('click', () => {
    const nota = $('[data-teste-nota]', dlg);
    nota.hidden = false;
    nota.innerHTML = `Protótipo: no app, ${assinar ? 'a cobrança é feita na página segura da <strong>Stripe</strong>' : 'a troca é feita pela <strong>Stripe</strong>'}.
      <button type="button" class="teste-simular" data-teste-simular>${assinar ? 'Simular pagamento aprovado' : 'Simular a troca'}</button>`;
    $('[data-teste-simular]', nota).addEventListener('click', () => {
      try {
        sessionStorage.setItem(CHAVE_PLANO_TESTE, p.id);
        sessionStorage.setItem(CHAVE_PLANO, p.id === 'essencial' ? 'essencial' : 'completo');
        sessionStorage.setItem(CHAVE_TESTE, 'assinante');
      } catch { /* ignora */ }
      if (assinar) location.href = `../pagamento-concluido.html?plan=${p.id}`;
      else location.reload();
    });
  });
  dlg.showModal();
  $('[data-compra-voltar]', dlg).focus();
}

(function telaPlanos() {
  const raiz = $('[data-planos-tela]');
  if (!raiz) return;
  if (!souAdmin) {
    raiz.innerHTML = `
      <section class="cartao breve">
        <span class="breve__icone" aria-hidden="true">${icone('cadeado')}</span>
        <h1 class="cabeca__titulo">Sem acesso a Planos</h1>
        <p>Quem cuida da assinatura é a pessoa que administra a conta: <strong>${esc(ADMIN_DA_CONTA)}</strong>.</p>
        <a class="btn btn--primario" href="${ESSENCIAL ? 'denuncias.html' : 'index.html'}">Voltar ao início</a>
      </section>`;
    document.title = 'Sem acesso — Opiina';
    return;
  }
  const situacao = diaTeste
    ? `<p><strong>Você está no teste grátis do ${planoConta.nome}</strong>, até ${dataDia(fimDoTeste)}.</p>
       <p class="planos-conta__detalhe">Se não fizer nada, a primeira cobrança é em ${dataCobranca}: ${planoConta.preco} no cartão final ${CARTAO_FINAL}. Quer começar já? Assine agora abaixo.</p>
       <button type="button" class="teste-simular" data-planos-cancelar>Cancelar o teste</button>`
    : `<p><strong>Seu plano: ${planoConta.nome}</strong> · ${planoConta.preco}/mês</p>
       <p class="planos-conta__detalhe">Cobrado todo mês no cartão final ${CARTAO_FINAL}, pela Stripe.</p>`;
  raiz.insertAdjacentHTML('beforeend', `
    <section class="cartao planos-conta" aria-label="Sua assinatura">
      <span class="planos-conta__icone" aria-hidden="true">${icone(diaTeste ? 'relogio' : 'ok')}</span>
      <div>${situacao}</div>
    </section>
    <div class="planos-grade">
      ${TODOS_PLANOS.map((p) => {
        const atual = p.id === planoConta.id;
        const botao = diaTeste
          ? `<button class="btn ${atual ? 'btn--primario' : 'btn--secundario'} planos-card__botao" type="button" data-comprar="${p.id}">Assinar agora · ${p.preco}</button>`
          : atual
            ? '<p class="planos-card__atual">Seu plano atual</p>'
            : `<button class="btn btn--secundario planos-card__botao" type="button" data-comprar="${p.id}">Mudar para o ${p.nome}</button>`;
        return `
          <article class="cartao planos-card${atual ? ' planos-card--atual' : ''}${p.destaque ? ' planos-card--destaque' : ''}" aria-labelledby="pl-${p.id}">
            <div class="planos-card__topo">
              <h2 id="pl-${p.id}">${p.nome}</h2>
              ${atual ? '<span class="planos-card__selo">Seu plano</span>' : p.destaque ? '<span class="planos-card__selo planos-card__selo--pop">Mais popular</span>' : ''}
            </div>
            <p class="planos-card__preco">${p.preco}<small>/mês</small></p>
            <ul>${ITENS_PLANO[p.id].map((i) => `<li>${i}</li>`).join('')}</ul>
            ${botao}
          </article>`;
      }).join('')}
    </div>
    <p class="planos-rodape">Pagamento na página segura da Stripe. Sem fidelidade: cancele quando quiser. Se pedir em até 7 dias depois da primeira cobrança, devolvemos o valor inteiro.</p>`);
  $$('[data-comprar]', raiz).forEach((b) => b.addEventListener('click', () => confirmarCompra(TODOS_PLANOS.find((p) => p.id === b.dataset.comprar))));
  $('[data-planos-cancelar]', raiz)?.addEventListener('click', () => abrirAvisoTeste('cancelar'));
})();

// ---------- Tour da primeira entrada (pedido do cliente, 2026-11-05) ----------
// Aparece sozinho só na primeira entrada (guardado no navegador). Não há botão para rever (decisão do cliente, 2026-11-05).
// Cada passo destaca um item do menu com uma explicação curta. Só entram as telas que o perfil enxerga.
// No celular (menu em gaveta), os passos aparecem centralizados, sem destaque.
const CHAVE_TOUR = 'opiina-demo-tour-visto';
// Essencial (2026-12-03): o tour passa pela área de Denúncias, que é tudo o que o plano tem
const PASSOS_TOUR = ESSENCIAL ? [
  { sel: '[data-nav-den="visao"]', titulo: 'Visão geral', texto: 'Quantas denúncias estão em aberto, as graves, as atrasadas e o que precisa de atenção primeiro.' },
  { sel: '[data-nav-den="lista"]', titulo: 'Lista de denúncias', texto: 'Cada relato com protocolo, prioridade, prazo e situação. Abra um para tratar e conversar com quem denunciou.' },
  { sel: '[data-nav-den="canais"]', titulo: 'Canais', texto: 'Monte um canal para cada público (clientes, equipe…), publique e pegue o link e o QR Code de cada unidade.' },
  { nav: 'configuracoes', titulo: 'Configurações', texto: pode('configuracoes') ? 'Empresa, unidades e usuários.' : 'Seus dados: nome, e-mail, celular e senha.' },
  { nav: 'ajuda', titulo: 'Central de ajuda', texto: 'Tutoriais curtos das dúvidas mais comuns, com o caminho para cada tela.' },
  { nav: 'suporte', titulo: 'Suporte', texto: 'Não achou na ajuda? Abra um chamado e acompanhe por aqui.' },
] : [
  { nav: 'dashboard', titulo: 'Dashboard', texto: 'O resumo do NPS, das respostas e do que precisa de atenção hoje.' },
  { nav: 'feedbacks', titulo: 'Feedbacks', texto: 'Todas as respostas das pesquisas. O que pede ação ganha responsável e prazo, em lista ou Kanban.' },
  { nav: 'avaliacoes', titulo: 'Avaliações', texto: 'O que os clientes dizem no Google, iFood e Tripadvisor, num lugar só.' },
  { nav: 'pesquisas', titulo: 'Pesquisas', texto: 'Monte a pesquisa e pegue o link e o QR Code de cada unidade.' },
  { nav: 'ranking', titulo: 'Ranking', texto: 'Compare as unidades e os atendentes pelo NPS.' },
  { nav: 'denuncias', titulo: 'Denúncias', texto: 'O canal de ética da equipe. Confidencial: só quem tem acesso vê.' },
  { nav: 'clientes', titulo: 'Clientes', texto: 'Quem deixou o contato na pesquisa, com aniversário e aceite de ofertas.' },
  { nav: 'configuracoes', titulo: 'Configurações', texto: pode('configuracoes') ? 'Empresa, unidades, atendentes, usuários e integrações (Google, iFood, Tripadvisor).' : 'Seus dados: nome, e-mail, celular e senha.' },
  { nav: 'ajuda', titulo: 'Central de ajuda', texto: 'Tutoriais curtos das dúvidas mais comuns, com o caminho para cada tela.' },
  { nav: 'suporte', titulo: 'Suporte', texto: 'Não achou na ajuda? Abra um chamado e acompanhe por aqui.' },
];

function iniciarTour({ automatico }) {
  const alvoDoPasso = (p) => $(p.sel ? `.nav ${p.sel}` : `.nav [data-nav="${p.nav}"]`);
  const passos = PASSOS_TOUR.filter(alvoDoPasso);
  let atual = -1;   // -1 = boas-vindas; passos.length = fim
  const focoAntes = document.activeElement;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="tour" data-tour>
      <div class="tour__luz" data-tour-luz aria-hidden="true"></div>
      <div class="tour__cartao" role="dialog" aria-modal="true" aria-labelledby="tour-titulo" aria-describedby="tour-texto" data-tour-cartao></div>
    </div>`);
  const tela = $('[data-tour]');
  const luz = $('[data-tour-luz]');
  const cartao = $('[data-tour-cartao]');
  // O resto da página fica fora do alcance do teclado enquanto o tour está aberto
  const fora = $$('body > *:not([data-tour])').filter((el) => !el.hasAttribute('inert'));
  fora.forEach((el) => el.setAttribute('inert', ''));

  function posicionar() {
    const passo = passos[atual];
    const alvo = passo && alvoDoPasso(passo);
    const r = alvo?.getBoundingClientRect();
    const visivel = r && r.width > 0 && r.height > 0 && !telaMovel.matches;
    tela.classList.toggle('tour--centro', !visivel);
    if (!visivel) { luz.hidden = true; cartao.style.cssText = ''; return; }
    luz.hidden = false;
    alvo.scrollIntoView({ block: 'nearest' });
    const rr = alvo.getBoundingClientRect();
    Object.assign(luz.style, { top: `${rr.top - 4}px`, left: `${rr.left - 4}px`, width: `${rr.width + 8}px`, height: `${rr.height + 8}px` });
    const alto = cartao.offsetHeight;
    const topo = Math.min(Math.max(rr.top + rr.height / 2 - alto / 2, 12), innerHeight - alto - 12);
    cartao.style.cssText = `top:${topo}px; left:${rr.right + 18}px;`;
  }

  function desenhar() {
    const total = passos.length;
    let corpo;
    if (atual === -1) {
      corpo = `
        <span class="tour__selo">${icone('ok')}</span>
        <h2 id="tour-titulo" tabindex="-1">Boas-vindas ao Opiina${D.usuario.primeiroNome ? `, ${esc(D.usuario.primeiroNome)}` : ''}!</h2>
        <p id="tour-texto">Em 1 minuto, mostramos onde fica cada coisa no painel.</p>
        <div class="tour__acoes"><button class="btn btn--secundario" type="button" data-tour-sair>Agora não</button><button class="btn btn--primario" type="button" data-tour-prox>Começar o tour</button></div>`;
    } else if (atual === total) {
      const podeCriar = pode('pesquisas');
      const podeDivulgar = ESSENCIAL && pode('denuncias');
      corpo = `
        <span class="tour__selo tour__selo--fim">${icone('ok')}</span>
        <h2 id="tour-titulo" tabindex="-1">Pronto!</h2>
        <p id="tour-texto">${podeCriar ? 'Um bom começo é criar a primeira pesquisa da unidade.' : podeDivulgar ? 'Um bom começo é divulgar os canais: em Canais, toque em "Links" para pegar o link e o QR Code de cada unidade.' : 'Agora é só explorar.'}</p>
        <div class="tour__acoes">${podeCriar ? '<button class="btn btn--secundario" type="button" data-tour-sair>Fechar</button><a class="btn btn--primario" href="pesquisa-nova.html" data-tour-sair>Criar a primeira pesquisa</a>'
          : podeDivulgar ? '<button class="btn btn--secundario" type="button" data-tour-sair>Fechar</button><a class="btn btn--primario" href="canais.html" data-tour-sair>Ir para Canais</a>'
          : '<button class="btn btn--primario" type="button" data-tour-sair>Fechar</button>'}</div>`;
    } else {
      const p = passos[atual];
      corpo = `
        <p class="tour__conta">${atual + 1} de ${total}</p>
        <h2 id="tour-titulo" tabindex="-1">${p.titulo}</h2>
        <p id="tour-texto">${p.texto}</p>
        <div class="tour__acoes">
          <button class="btn btn--fantasma tour__pular" type="button" data-tour-sair>Pular o tour</button>
          ${atual > 0 ? '<button class="btn btn--secundario" type="button" data-tour-volta>Voltar</button>' : ''}
          <button class="btn btn--primario" type="button" data-tour-prox>${atual === total - 1 ? 'Concluir' : 'Próximo'}</button>
        </div>`;
    }
    cartao.innerHTML = corpo;
    posicionar();
    $('#tour-titulo', cartao).focus();
  }

  function sair() {
    try { localStorage.setItem(CHAVE_TOUR, '1'); } catch { /* ignora */ }
    removeEventListener('resize', posicionar);
    fora.forEach((el) => el.removeAttribute('inert'));
    tela.remove();
    if (!automatico && focoAntes?.isConnected) focoAntes.focus();
  }

  cartao.addEventListener('click', (e) => {
    if (e.target.closest('[data-tour-prox]')) { atual += 1; desenhar(); }
    else if (e.target.closest('[data-tour-volta]')) { atual -= 1; desenhar(); }
    else if (e.target.closest('[data-tour-sair]')) sair();
  });
  tela.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); sair(); }
    if (e.key === 'ArrowRight' && atual < passos.length) { atual += 1; desenhar(); }
    if (e.key === 'ArrowLeft' && atual > -1) { atual -= 1; desenhar(); }
    // Mantém o Tab dentro do cartão
    if (e.key === 'Tab') {
      const focaveis = $$('button, a[href]', cartao);
      const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });
  addEventListener('resize', posicionar);
  desenhar();
}

// Primeira entrada: abre sozinho.
(function tourNaPrimeiraEntrada() {
  if (!$('.principal') || !$('.nav')) return;
  let visto = false;
  try { visto = Boolean(localStorage.getItem(CHAVE_TOUR)); } catch { /* sem armazenamento: não abre */ visto = true; }
  if (visto || estadoTeste === 'falhou') return;
  const aviso = $('[data-teste-janela]');
  if (aviso?.open) aviso.addEventListener('close', () => iniciarTour({ automatico: true }), { once: true });
  else iniciarTour({ automatico: true });
}());
