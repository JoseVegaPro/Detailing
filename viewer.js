/* The Wash Log — scene switcher, gallery, reveal on scroll */
document.documentElement.classList.add('js');

const ANGLES = [
  ['01-front-three-quarter', 'Front three-quarter'],
  ['02-wheel-detail', 'Wheel detail'],
  ['03-left-profile', 'Left profile'],
  ['04-rear-three-quarter', 'Rear three-quarter'],
  ['05-overhead', 'Overhead'],
  ['06-front', 'Front'],
  ['07-rear', 'Rear'],
  ['08-dashboard', 'Dashboard'],
  ['09-front-seats', 'Front seats'],
  ['10-rear-seats', 'Rear seats'],
];
// The studio's night render is stored as "lights-on".
const TIME_DIR = { studio: { night: 'lights-on' } };
const SCENE_ALT = { courtyard: 'in a courtyard', studio: 'in a studio', urban: 'on an urban street' };

const state = { scene: 'courtyard', time: 'day', angle: ANGLES[0][0] };
const src = (angle, scene = state.scene, time = state.time) =>
  `assets/${scene}/${TIME_DIR[scene]?.[time] ?? time}/${angle}.jpg`;
const angleName = (a) => ANGLES.find(([k]) => k === a)[1];

/* ---------- crossfade ---------- */
const cache = new Map();
function preload(url) {
  if (!cache.has(url)) {
    cache.set(url, new Promise((resolve) => {
      const im = new Image();
      im.onload = im.onerror = () => resolve();
      im.src = url;
    }));
  }
  return cache.get(url);
}
function setImage(xf, url, alt) {
  const current = xf.querySelector('img:not(.out)');
  if (!current || current.getAttribute('src') === url) return;
  const token = (xf._t = (xf._t || 0) + 1);
  preload(url).then(() => {
    if (xf._t !== token) return; // a newer request replaced this one
    const next = new Image();
    next.src = url;
    next.alt = alt ?? current.alt;
    next.className = 'out';
    xf.append(next);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      next.classList.remove('out');
      current.classList.add('out');
      setTimeout(() => current.remove(), 700);
    }));
  });
}

/* ---------- scene + time ---------- */
const scanXf = document.getElementById('scan-xf');
const scanName = document.getElementById('scan-name');
const thumbs = document.querySelector('.thumbs');

function render() {
  for (const xf of document.querySelectorAll('.xf[data-angle]')) {
    if (xf === scanXf) continue;
    setImage(xf, src(xf.dataset.angle));
  }
  setImage(scanXf, src(state.angle), `${angleName(state.angle)} of the GTS ${SCENE_ALT[state.scene]}`);
  scanName.textContent = angleName(state.angle);
  document.querySelectorAll('[data-scene]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === state.scene)));
  document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.time === state.time)));
  thumbs.querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.angle === state.angle));
    const im = b.querySelector('img');
    const url = src(b.dataset.angle);
    if (im.getAttribute('src') !== url) im.src = url;
  });
}

document.querySelectorAll('.env').forEach((e) => (e.hidden = false));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-scene],[data-time]');
  if (!b) return;
  if (b.dataset.scene) state.scene = b.dataset.scene;
  if (b.dataset.time) state.time = b.dataset.time;
  render();
});

/* ---------- gallery ---------- */
ANGLES.forEach(([key, name]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.angle = key;
  b.setAttribute('aria-label', name);
  b.innerHTML = `<img alt="" loading="lazy" src="${src(key)}">`;
  b.addEventListener('click', () => { state.angle = key; render(); });
  thumbs.append(b);
});
thumbs.hidden = false;
document.querySelectorAll('.arrow').forEach((a) => (a.hidden = false));

function step(dir) {
  const i = ANGLES.findIndex(([k]) => k === state.angle);
  state.angle = ANGLES[(i + dir + ANGLES.length) % ANGLES.length][0];
  render();
}
document.querySelector('.arrow.prev').addEventListener('click', () => step(-1));
document.querySelector('.arrow.next').addEventListener('click', () => step(1));
document.querySelector('.viewer').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
render();

/* ---------- reveal on scroll ---------- */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('in');
      io.unobserve(en.target);
    }
  }, { threshold: 0.1 });
  document.querySelectorAll('.step, .cols article, .kit article').forEach((el) => {
    el.classList.add('reveal');
    io.observe(el);
  });
}
