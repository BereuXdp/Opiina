// Opiina — medição do site.
//
// 1) Microsoft Clarity (2026-12-02): de onde vêm as visitas, rolagem, cliques e gravações das sessões.
//    Carrega sempre (legítimo interesse, ver a política de privacidade). Mascaramento "Equilibrado" no Clarity
//    (esconde o que é digitado). Não usar "Rígido": as gravações ficam ilegíveis.
//
// 2) Google Analytics 4 e pixel da Meta (cliente, 2026-12-08: "os dois"): contam conversões e servem aos anúncios.
//    Só carregam DEPOIS que o visitante aceita no aviso de cookies (LGPD). Recusou = não carregam.
//    COMO LIGAR: cole os IDs abaixo. Vazio = desligado (e o aviso de cookies nem aparece).
//      - GA4: analytics.google.com › Administrador › Fluxos de dados › ID da métrica (G-XXXXXXXXXX)
//      - Meta: business.facebook.com › Gerenciador de Eventos › Conjunto de dados › ID (só números)
//
// Em localhost nada carrega, para não sujar os dados; os eventos aparecem no console ("[medição]") para testar.
const CLARITY_ID = 'zmwco1y75g';   // projeto "Opiina" (criado em 2026-12-02)
const GA4_ID = 'G-JKFTZYWXR3';     // conta "Opiina", propriedade "Opiina site", fluxo "Site Opiina" (2026-12-08)
const META_PIXEL_ID = '1447840330748872'; // "Pixel Opiina", portfólio Suporte Mais (2026-12-08)
const CHAVE_COOKIES = 'opiina-cookies';   // 'aceito' | 'recusado'

(() => {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  const carregar = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };

  // ---------- Clarity ----------
  if (CLARITY_ID && !local) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    carregar(`https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`);
  }

  // ---------- GA4 e Meta, só com consentimento ----------
  let ligado = false;
  function ligarMedicao() {
    if (ligado || local) return;
    ligado = true;
    if (GA4_ID) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA4_ID);
      carregar(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`);
    }
    if (META_PIXEL_ID) {
      const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      carregar('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
  }

  let escolha = null;
  try { escolha = localStorage.getItem(CHAVE_COOKIES); } catch { /* sem armazenamento: pergunta de novo */ }
  const temMedicao = Boolean(GA4_ID || META_PIXEL_ID);
  if (temMedicao && escolha === 'aceito') ligarMedicao();
  if (temMedicao && !escolha) {
    // Aviso de cookies: aparece uma vez; a escolha fica guardada no navegador
    const mostrar = () => {
      document.body.insertAdjacentHTML('beforeend', `
        <div class="cookies" role="region" aria-label="Aviso de cookies" data-cookies>
          <p>Usamos cookies para medir as visitas e melhorar nossos anúncios. Você escolhe. <a href="politica-de-privacidade.html">Política de privacidade</a></p>
          <div class="cookies__acoes">
            <button type="button" class="btn btn--contorno" data-cookies-escolha="recusado">Recusar</button>
            <button type="button" class="btn btn--solido" data-cookies-escolha="aceito">Aceitar</button>
          </div>
        </div>`);
      document.querySelectorAll('[data-cookies-escolha]').forEach((b) => b.addEventListener('click', () => {
        try { localStorage.setItem(CHAVE_COOKIES, b.dataset.cookiesEscolha); } catch { /* ignora */ }
        if (b.dataset.cookiesEscolha === 'aceito') ligarMedicao();
        document.querySelector('[data-cookies]')?.remove();
      }));
    };
    if (document.body) mostrar(); else document.addEventListener('DOMContentLoaded', mostrar);
  }

  // ---------- Eventos de conversão ----------
  // ga: nome do evento no GA4 · meta: evento padrão da Meta (track) ou próprio (trackCustom)
  function evento(ga, meta, dados = {}) {
    if (local) { console.info('[medição]', ga, meta, dados); return; }
    if (!ligado) return;
    if (GA4_ID && window.gtag) window.gtag('event', ga, dados);
    if (META_PIXEL_ID && window.fbq) {
      const padrao = ['Lead', 'Contact', 'StartTrial', 'Subscribe', 'InitiateCheckout'];
      window.fbq(padrao.includes(meta) ? 'track' : 'trackCustom', meta, dados);
    }
  }
  window.opiinaEvento = evento;   // usado pelo formulário de demonstração (demonstracao.js)

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    const plano = (href.match(/[?&]plan=([a-z]+)/) || [])[1];
    if (/\/onboarding/.test(href) && /modo=assinar/.test(href)) evento('assinar_agora', 'InitiateCheckout', { plano });
    else if (/[?&]teste=1/.test(href)) evento('teste_gratis', 'TesteGratisClique', { plano: (href.match(/[?&]plano=([a-z]+)/) || [])[1] });
    else if (/wa\.me\//.test(href)) evento('contato_whatsapp', 'Contact', { pagina: location.pathname });
    else if (/#demonstracao$/.test(href)) evento('pedir_demonstracao', 'PedirDemonstracaoClique', { plano: (href.match(/[?&]plano=([a-z]+)/) || [])[1] });
  });
})();
