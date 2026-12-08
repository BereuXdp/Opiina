// Opiina — confirmação do pagamento (protótipo). PLANOS e el() vêm de planos.js.
// Sem ?plan= válido, a página continua correta, só sem o nome e o preço do plano.

const chave = new URLSearchParams(location.search).get('plan');
const plano = Object.hasOwn(PLANOS, chave) ? PLANOS[chave] : null;
const resumo = document.querySelector('[data-plano-resumo]');

const formatar = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
document.querySelector('[data-s="data"]').textContent = formatar(new Date());

// ?teste=1 (2026-12-07): volta da Stripe depois de cadastrar o cartão no começo dos 7 dias grátis. Nada foi cobrado.
const emTeste = new URLSearchParams(location.search).get('teste') === '1';
const cobranca = new Date(); cobranca.setDate(cobranca.getDate() + 7);
if (emTeste) {
  document.title = 'Teste grátis ativado — Opiina';
  document.querySelector('[data-sucesso-titulo]').textContent = 'Teste grátis ativado!';
  document.querySelector('[data-texto]').textContent = 'Seu cartão foi cadastrado e nada foi cobrado hoje. Aproveite os 7 dias grátis.';
  document.querySelector('[data-rotulo-pagamento]').textContent = 'Cartão';
  document.querySelector('[data-s="pagamento"]').textContent = 'Cadastrado na Stripe, sem cobrança hoje';
  document.querySelector('[data-rotulo-data]').textContent = 'Primeira cobrança';
  document.querySelector('[data-s="data"]').textContent = formatar(cobranca);
  document.querySelector('[data-passo-cobranca]').hidden = false;
}

if (plano) {
  document.querySelector('[data-texto]').textContent = emTeste
    ? `Seu cartão foi cadastrado e nada foi cobrado hoje. O plano ${plano.nome} começa a ser cobrado em ${formatar(cobranca)}.`
    : `Seu plano ${plano.nome} está ativo. O painel do Opiina continua liberado para você.`;
  document.querySelector('[data-s="plano"]').textContent = `${plano.nome} · ${plano.preco} por mês`;
  if (emTeste) document.querySelector('[data-s="data"]').textContent = `${plano.preco} em ${formatar(cobranca)}`;
  document.querySelector('[data-linha-plano]').hidden = false;

  // Painel da marca (desktop): o plano pago, com os itens.
  resumo.append(el('p', 'plano-resumo__rotulo', emTeste ? 'Plano escolhido' : 'Plano contratado'));
  resumo.append(el('p', 'plano-resumo__nome', plano.nome));
  const preco = el('p', 'plano-resumo__preco', plano.preco);
  preco.append(el('small', '', '/mês'));
  resumo.append(preco);
  resumo.append(el('p', 'plano-resumo__desc', plano.desc));
  resumo.append(el('p', 'plano-resumo__pilula', emTeste ? '7 dias grátis' : 'Pagamento confirmado'));
  const lista = el('ul', 'login__lista');
  plano.itens.forEach((item) => lista.append(el('li', '', item)));
  resumo.append(lista);
} else {
  resumo.append(el('p', 'plano-resumo__nome', 'Tudo pronto'));
  resumo.append(el('p', 'plano-resumo__desc', emTeste ? 'Seu cartão foi cadastrado.' : 'Seu pagamento foi confirmado.'));
}

// Indicação de parceiro (2026-11-19): com o pagamento aprovado, a comissão do contador é liberada.
// No app, isso acontece no servidor, pelo aviso (webhook) da Stripe, não por esta página.
const indicacaoPaga = new URLSearchParams(location.search).get('ind');
if (indicacaoPaga && window.OpiinaParceiros) window.OpiinaParceiros.marcarPaga(indicacaoPaga);

// O título recebe o foco para o leitor de tela anunciar a confirmação.
document.querySelector('[data-sucesso-titulo]').focus();
