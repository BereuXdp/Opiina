// Opiina — Microsoft Clarity (analytics), 2026-12-02.
// Mostra de onde vêm as visitas, até onde as pessoas rolam, onde clicam e gravações das sessões.
//
// COMO LIGAR: crie o projeto em clarity.microsoft.com (Settings › Overview › Project ID)
// e cole o ID abaixo. Vazio = desligado. Em localhost nunca carrega, para não sujar os dados.
// Mascaramento no Clarity: "Equilibrado" (padrão), que já esconde o que é digitado (e-mail, senha, campos).
// Não usar "Rígido": ele esconde todo o texto da página e as gravações ficam ilegíveis.
const CLARITY_ID = 'zmwco1y75g';   // projeto "Opiina" (criado em 2026-12-02)

(() => {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  if (!CLARITY_ID || local) return;
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`;
  document.head.appendChild(s);
})();
