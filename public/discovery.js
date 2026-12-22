// First landing path and explicitly supplied campaign labels only. No visitor ID.
(() => {
  const params = new URLSearchParams(location.search);
  const label = value => (value || '').replace(/[^a-z0-9 _.-]/gi, '').slice(0, 46);
  const campaign = [params.get('utm_source'), params.get('utm_medium'),
    params.get('utm_campaign') || params.get('campaign')].map(label).filter(Boolean).join(' / ');
  const entry = {page: location.pathname.slice(0, 150), campaign};
  const key = 'aces.landing.v1';
  window.acesEntry = entry;
  try {
    const prior = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (prior && typeof prior.page === 'string' && /^\/[a-z0-9/-]{0,149}$/i.test(prior.page)
      && typeof prior.campaign === 'string' && /^[a-z0-9 _./-]{0,150}$/i.test(prior.campaign)) {
      window.acesEntry = prior;
    } else sessionStorage.setItem(key, JSON.stringify(entry));
  } catch { /* Storage is optional. */ }
  if (typeof window.va !== 'function') {
    window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[download], a[href$=".jsonl"]');
    if (!link || link.origin !== location.origin) return;
    const file = link.protocol === 'blob:' ? link.download : link.pathname;
    try {
      window.va?.('event', {name: 'sample_download_clicked',
        data: {file, page: location.pathname}});
    } catch { /* Analytics must never prevent downloads. */ }
  });
})();
