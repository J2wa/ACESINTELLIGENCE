const header = document.querySelector('.aces-header');
const menu = header?.querySelector('.aces-menu');
const nav = header?.querySelector('.aces-navigation');
const servicesGroup = nav?.querySelector('[data-services-menu]');
const servicesTrigger = servicesGroup?.querySelector('.aces-nav-trigger');

function setServicesOpen(open) {
  if (!servicesGroup || !servicesTrigger) return;
  servicesGroup.classList.toggle('is-open', open);
  servicesTrigger.setAttribute('aria-expanded', String(open));
}

function setMenu(open) {
  if (!menu || !nav) return;
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  if (!open) setServicesOpen(false);
}

if (menu && nav) {
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setServicesOpen(false);
      setMenu(false);
    });
  });
}

if (servicesGroup && servicesTrigger) {
  servicesTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    setServicesOpen(!servicesGroup.classList.contains('is-open'));
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (servicesGroup?.classList.contains('is-open')) {
      setServicesOpen(false);
      servicesTrigger?.focus();
      return;
    }
    if (nav?.classList.contains('is-open')) {
      setMenu(false);
      menu?.focus();
    }
  }
});

document.addEventListener('click', (event) => {
  if (servicesGroup && !servicesGroup.contains(event.target)) setServicesOpen(false);
  if (header && !header.contains(event.target)) setMenu(false);
});

function updateHeader() {
  if (header) header.classList.toggle('is-scrolled', window.scrollY > 16);
}
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
if (header) header.classList.add('is-enhanced');

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
