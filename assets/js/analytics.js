// Opiina — Microsoft Clarity (analytics), 2026-12-02.
// Mostra de onde vêm as visitas, até onde as pessoas rolam, onde clicam e gravações das sessões.
//
// COMO LIGAR: crie o projeto em clarity.microsoft.com (Settings › Overview › Project ID)
// e cole o ID abaixo. Vazio = desligado. Em localhost nunca carrega, para não sujar os dados.
// No Clarity, deixe Settings › Masking em "Strict": o que for digitado em formulário não aparece nas gravações.
const CLARITY_ID = '';

(() => {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  if (!CLARITY_ID || local) return;
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`;
  document.head.appendChild(s);
})();
