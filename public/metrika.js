/* Analytics for the production domain. Never send form values to goal parameters. */
(function (window, document) {
  'use strict';
  if (window.location.hostname !== 'silazevsa.ru' || window.zevsMetrikaInstalled) return;
  window.zevsMetrikaInstalled = true;
  const counter = 114885260;
  const source = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
  window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = window.ym.l || Date.now();
  if (!Array.from(document.scripts).some(script => script.src === source)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = source;
    document.head.appendChild(script);
  }
  window.ym(counter, 'init', {
    ssr: true, webvisor: true, clickmap: true, ecommerce: 'dataLayer',
    referrer: document.referrer, url: window.location.href,
    accurateTrackBounce: true, trackLinks: true
  });
  const goal = name => window.ym(counter, 'reachGoal', name);
  const sentResults = new Set();
  window.addEventListener('b24:form:send:success', event => {
    const detail = event.detail;
    if (String(detail?.object?.identification?.id) !== '38' || !detail?.data?.resultId) return;
    const key = JSON.stringify(detail.data.resultId);
    if (sentResults.has(key)) return;
    sentResults.add(key);
    goal('lead_success');
  });
  document.addEventListener('click', event => {
    const link = event.target?.closest?.('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href, window.location.href); } catch { return; }
    if (url.protocol === 'tel:') goal('phone_click');
    else if (['https:', 'http:'].includes(url.protocol) &&
      ['max.ru', 't.me', 'wa.me', 'api.whatsapp.com'].includes(url.hostname)) goal('messenger_click');
  }, true);
})(window, document);
