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
    const link = event.target.closest?.('a');
    if (!link) return;
    // Report intent only. Do not send URLs, visitor information or form fields.
    let name;
    if (link.hasAttribute('data-booking-cta')) name = 'booking_link_clicked';
    else if (link.hasAttribute('data-quote')) name = 'quote_link_clicked';
    else if (link.origin === location.origin && link.matches('a[download], a[href$=".jsonl"]')) {
      name = 'sample_download_clicked';
    } else return;
    const section = location.pathname.split('/')[1];
    const source = ['services', 'research', 'pilots', 'inquiry', 'datasets'].includes(section)
      ? section : (section ? 'other' : 'home');
    try {
      window.va?.('event', {name, data: {source_page: source, campaign: window.acesEntry.campaign ? 'tagged' : 'direct'}});
    } catch { /* Analytics must never prevent navigation. */ }
  });
})();
