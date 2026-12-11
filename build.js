const root = document.documentElement;
const toggle = document.querySelector('.tools button');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const sources = document.querySelectorAll('.scene source');

function syncTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches;
  for (const source of sources) source.media = dark ? 'all' : 'not all';
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.textContent = dark ? 'Day' : 'Night';
}
syncTheme();
toggle.hidden = false;
toggle.addEventListener('click', () => {
  root.dataset.theme = toggle.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  try { localStorage.setItem('wash-log-theme', root.dataset.theme); } catch {}
  syncTheme();
});
systemDark.addEventListener('change', syncTheme);

const links = [...document.querySelectorAll('nav a')];
const chapters = links.map(link => document.querySelector(link.hash));
function markChapter() {
  const current = chapters.filter(section => section.getBoundingClientRect().top <= innerHeight * .4).pop() || chapters[0];
  for (const link of links) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
markChapter();
addEventListener('scroll', markChapter, {passive: true});
addEventListener('resize', markChapter);

const menu = document.querySelector('.chapters');
menu.addEventListener('click', event => {
  if (event.target.closest('nav a')) {
    menu.open = false;
    menu.querySelector('summary').focus({ preventScroll: true });
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

const studio = document.querySelector('.studio .scene');
startHeadlightReveal(studio, () => studio.querySelector('img').decode().catch(() => {}));

const paintObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const study = entry.target;
    study.classList.toggle('is-visible', entry.isIntersecting);
    if (!entry.isIntersecting || study.classList.contains('is-ready')) continue;

    const night = study.querySelector('.paint-night');
    night.loading = 'eager';
    night.decode().then(() => study.classList.add('is-ready')).catch(() => {});
  }
}, {threshold: .3});

for (const study of document.querySelectorAll('.paint-study')) {
  const frame = study.querySelector('.paint-frame');
  const transport = study.querySelector('.paint-transport');
  const button = transport.querySelector('.paint-toggle');
  transport.hidden = false;
  frame.addEventListener('pointerup', () => {
    study.classList.add('has-interaction');
  });
  button.addEventListener('click', () => {
    const paused = study.classList.toggle('is-paused');
    button.setAttribute('aria-label', paused ? 'Play wipe' : 'Pause wipe');
  });
  paintObserver.observe(study);
}
