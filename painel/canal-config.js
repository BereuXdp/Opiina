// Opiina — canais de denúncia (protótipo, 2026-12-03).
// Pedidos do cliente no mesmo dia: "o canal de denúncia tem que ser tipo a criação de pesquisa" e, depois,
// "na área de denúncia deixa como a parte de pesquisa" → VÁRIOS canais, numa lista como a de Pesquisas
// (ex.: um para clientes, outro para a equipe), cada um com textos, unidades, categorias, identificação e perguntas.
// Lido pela lista (canais.html), pelo editor (canal-editar.html), pelo canal público (canal.html) e por Denúncias.
// Guardado na aba (sessionStorage). Nomes com prefixo canal/CANAL: este arquivo divide o escopo global com
// painel.js e canal.js.

const CANAL_CHAVE = 'opiina-demo-canais';
const CANAL_QTD_CLIENTE = 4;   // as 4 primeiras categorias são de cliente (dados.js, 2026-12-02)
const CANAL_CATS_CLIENTE = () => window.OPIINA_DEMO.denunciaCategorias.slice(0, CANAL_QTD_CLIENTE);
const CANAL_CATS_TRABALHO = () => window.OPIINA_DEMO.denunciaCategorias.slice(CANAL_QTD_CLIENTE).filter((c) => c !== 'Outro');

// Canal em branco (Novo canal)
function canalNovo(id) {
  return {
    id, status: 'rascunho', nome: '',
    abertura: '',
    fim: 'Obrigado por avisar. Pode fechar esta página.',
    unidades: [...window.OPIINA_DEMO.unidades],
    categorias: [...CANAL_CATS_CLIENTE(), ...CANAL_CATS_TRABALHO()],
    proprias: [],
    anonimo: true, comNome: true, pedirContato: true, perguntarOnde: true, perguntarQuando: true,
    perguntas: [],   // { titulo, tipo: 'texto' | 'escolha', obrigatoria, opcoes }
    criadoEm: Date.now(), editadoEm: Date.now(), publicadoEm: null, arquivadoEm: null,
  };
}

// Exemplos (fictícios): um canal para clientes, um para a equipe e um rascunho
function canaisExemplo() {
  const dia = 864e5;
  const agora = Date.now();
  return [
    { ...canalNovo('CN-1'), status: 'publicado', nome: 'Canal dos clientes',
      abertura: 'Viu algo errado na sua visita? Conte pra gente: mau atendimento, falta de higiene, cobrança errada ou conduta da equipe. Você pode ficar anônimo.',
      categorias: CANAL_CATS_CLIENTE(), perguntarQuando: true,
      perguntas: [{ titulo: 'Você quer que a gente retorne?', tipo: 'escolha', obrigatoria: false, opcoes: ['Sim', 'Não precisa'] }],
      criadoEm: agora - 70 * dia, editadoEm: agora - 60 * dia, publicadoEm: agora - 60 * dia },
    { ...canalNovo('CN-2'), status: 'publicado', nome: 'Canal de ética da equipe',
      abertura: 'Passou ou viu uma situação de assédio, discriminação, fraude ou risco no trabalho? Relate aqui. Ninguém precisa saber quem enviou.',
      categorias: CANAL_CATS_TRABALHO(),
      perguntas: [{ titulo: 'Alguém mais viu o que aconteceu?', tipo: 'texto', obrigatoria: false, opcoes: [] }],
      criadoEm: agora - 200 * dia, editadoEm: agora - 180 * dia, publicadoEm: agora - 180 * dia },
    { ...canalNovo('CN-3'), status: 'rascunho', nome: 'Canal de fornecedores',
      abertura: 'Para parceiros e fornecedores relatarem cobrança indevida, conflito de interesses ou conduta errada.',
      categorias: ['Fraude', 'Corrupção', 'Conflito de interesses', 'Violação de políticas internas'],
      unidades: [window.OPIINA_DEMO.unidades[0]],
      criadoEm: agora - 2 * dia, editadoEm: agora - 2 * dia },
  ];
}

function canaisLer() {
  try { const s = JSON.parse(sessionStorage.getItem(CANAL_CHAVE)); if (Array.isArray(s) && s.length) return s.map((c) => ({ ...canalNovo(c.id), ...c })); } catch { /* usa os exemplos */ }
  return canaisExemplo();
}
function canaisGuardar(lista) {
  try { sessionStorage.setItem(CANAL_CHAVE, JSON.stringify(lista)); return true; } catch { return false; }
}
const canalProximoId = (lista) => `CN-${Math.max(0, ...lista.map((c) => Number(c.id.replace(/\D/g, '')) || 0)) + 1}`;

// Categorias na ordem do formulário: as marcadas (na ordem do app), as próprias e "Outro" por último
const canalCategoriasDo = (cfg) => [
  ...window.OPIINA_DEMO.denunciaCategorias.filter((c) => c !== 'Outro' && cfg.categorias.includes(c)),
  ...cfg.proprias,
  'Outro',
];

// Um link e um QR Code por canal e por unidade
const canalSlug = (texto) => String(texto || 'canal').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const canalLink = (canal, unidade) => `https://casaexemplo.opiina.com/canal-etico/casaexemplo/${canalSlug(canal.nome)}/${canalSlug(unidade)}`;
// No protótipo, "Abrir" leva à página deste projeto, já no canal e na unidade
const canalLinkLocal = (canal, unidade) => `canal.html?c=${encodeURIComponent(canal.id)}${unidade ? `&u=${encodeURIComponent(canalSlug(unidade))}` : ''}`;

// De qual canal veio cada denúncia. As de exemplo (sem canal) vão pelo assunto: de cliente → canal dos clientes.
const canalDaDenuncia = (d) => d.canal || (CANAL_CATS_CLIENTE().includes(d.categoria) ? 'CN-1' : 'CN-2');
