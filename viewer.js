/* The Wash Log — wash routine, care guides, and gallery */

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

const root = document.documentElement;
const state = { scene: 'courtyard', time: root.dataset.theme === 'dark' ? 'night' : 'day', angle: ANGLES[0][0] };
const src = (angle, scene = state.scene, time = state.time) =>
  `assets/${scene}/${TIME_DIR[scene]?.[time] ?? time}/${angle}.jpg`;
const angleName = (a) => ANGLES.find(([k]) => k === a)[1];
const renderAlt = (angle) => `${angleName(angle)} of the Porsche 911 GTS ${SCENE_ALT[state.scene]} ${state.time === 'day' ? 'in daylight' : 'after dark'}`;

function revealWash() {
  if (!root.hasAttribute('data-entrance-only')) return;
  delete root.dataset.entranceOnly;
  render();
  watchChapterEntrances();
}

document.querySelector('.wash-hero-cta').addEventListener('click', revealWash);
window.addEventListener('hashchange', () => {
  if (!root.hasAttribute('data-entrance-only') || !location.hash || location.hash === '#top') return;
  revealWash();
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
});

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
  const token = (xf._t = (xf._t || 0) + 1);
  if (xf.querySelector('img:not(.out)')?.getAttribute('src') === url) return;
  preload(url).then(() => {
    if (xf._t !== token) return; // a newer request replaced this one
    const current = xf.querySelector('img:not(.out)');
    if (!current) return;
    const next = new Image();
    next.src = url;
    next.alt = alt ?? current.alt;
    next.className = 'out';
    xf.append(next);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (xf._t !== token) {
        next.remove();
        return;
      }
      current.setAttribute('aria-hidden', 'true');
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
  if (root.hasAttribute('data-entrance-only')) {
    const hero = document.querySelector('.wash-hero-image');
    setImage(hero, src(hero.dataset.angle), renderAlt(hero.dataset.angle));
    return;
  }
  for (const xf of document.querySelectorAll('.xf[data-angle]')) {
    if (xf === scanXf) continue;
    setImage(xf, src(xf.dataset.angle), renderAlt(xf.dataset.angle));
  }
  setImage(scanXf, src(state.angle), renderAlt(state.angle));
  scanName.textContent = angleName(state.angle);
  document.querySelectorAll('[data-scene]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === state.scene)));
  thumbs.querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.angle === state.angle));
    const im = b.querySelector('img');
    const url = src(b.dataset.angle);
    if (im.getAttribute('src') !== url) im.src = url;
  });
}

document.querySelectorAll('.env').forEach((e) => (e.hidden = false));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-scene]');
  if (!b) return;
  state.scene = b.dataset.scene;
  render();
});

/* ---------- page theme + render lighting ---------- */
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let hasThemeOverride = false;
try {
  hasThemeOverride = ['light', 'dark'].includes(localStorage.getItem('wash-log-theme'));
} catch {}

function applyTheme(theme) {
  const dark = theme === 'dark';
  root.dataset.theme = theme;
  state.time = dark ? 'night' : 'day';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeColor.content = dark ? '#1c1b18' : '#f7f2ea';
}

applyTheme(root.dataset.theme);
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  hasThemeOverride = true;
  try {
    localStorage.setItem('wash-log-theme', theme);
  } catch {}
  applyTheme(theme);
  render();
});
systemTheme.addEventListener('change', ({ matches }) => {
  if (hasThemeOverride) return;
  applyTheme(matches ? 'dark' : 'light');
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

const arrivalHero = document.querySelector('.wash-hero-image');
startHeadlightReveal(arrivalHero, () => preload(src(arrivalHero.dataset.angle)));

/* ---------- guided wash ---------- */
const guidedWash = document.getElementById('guided-wash');
const washImage = guidedWash.querySelector('.wash-image');
const washPanels = new Map(
  [...guidedWash.querySelectorAll('[data-wash-panel]')].map((panel) => [panel.dataset.washPanel, panel])
);
let activeWashPanel = washPanels.get('start');
activeWashPanel.hidden = false;

const washPlan = document.getElementById('wash-plan');
const washPlanTasks = document.getElementById('wash-plan-tasks');
const washPlanLink = document.getElementById('wash-plan-link');
const washPlanCount = document.getElementById('wash-plan-count');
const washPlanStatus = document.getElementById('wash-plan-status');
const savedWashTasks = new Map();

function updateWashPlan(message) {
  const count = savedWashTasks.size;
  washPlan.hidden = count === 0;
  washPlanLink.hidden = count === 0;
  washPlanCount.textContent = `(${count})`;
  washPlanStatus.textContent = message;
}

function addWashTask(panel, saveButton) {
  const key = panel.dataset.washPanel;
  if (savedWashTasks.has(key)) return;

  const title = panel.querySelector('h2').textContent;
  const entry = document.createElement('li');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  const instructions = panel.querySelector('.wash-actions').cloneNode(true);
  const kit = panel.querySelector('.wash-kit').cloneNode(true);
  const remove = document.createElement('button');
  summary.textContent = title;
  details.name = 'my-wash';
  instructions.querySelectorAll('li').forEach((step) => {
    step.hidden = false;
    step.querySelector('strong').removeAttribute('tabindex');
  });
  remove.type = 'button';
  remove.className = 'wash-plan-remove';
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', `Remove ${title} from my wash`);
  remove.addEventListener('click', () => {
    const nextEntry = entry.nextElementSibling || entry.previousElementSibling;
    entry.remove();
    savedWashTasks.delete(key);
    saveButton.textContent = 'Add to my wash';
    saveButton.disabled = false;
    updateWashPlan(`${title} removed from My wash.`);
    if (nextEntry) nextEntry.querySelector('summary').focus();
    else openWashPanel('start');
  });
  details.append(summary, instructions, kit, remove);
  entry.append(details);
  washPlanTasks.append(entry);
  savedWashTasks.set(key, entry);
  saveButton.textContent = 'Added to my wash';
  saveButton.disabled = true;
  updateWashPlan(`${title} added to My wash.`);
  openWashPanel('start');
}

const washStepControls = document.getElementById('wash-step-controls');
washPanels.forEach((panel) => {
  const list = panel.querySelector('.wash-actions');
  if (!list) return;

  const steps = [...list.children];
  const controls = washStepControls.content.firstElementChild.cloneNode(true);
  const position = controls.querySelector('.wash-step-position');
  const previous = controls.querySelector('[data-wash-step="-1"]');
  const next = controls.querySelector('[data-wash-step="1"]');
  const saveButton = document.createElement('button');
  let index = 0;
  list.after(controls);
  saveButton.type = 'button';
  saveButton.className = 'wash-save';
  saveButton.textContent = 'Add to my wash';
  saveButton.addEventListener('click', () => addWashTask(panel, saveButton));
  panel.append(saveButton);

  function showStep(target) {
    index = target;
    steps.forEach((step, stepIndex) => {
      step.hidden = stepIndex !== index;
      step.value = stepIndex + 1;
    });
    const heading = steps[index].querySelector('strong');
    position.textContent = `Step ${index + 1} of ${steps.length}`;
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === steps.length - 1));
    heading.tabIndex = -1;
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-wash-step]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    showStep(index + Number(button.dataset.washStep));
    steps[index].querySelector('strong').focus({ preventScroll: true });
  });
  showStep(0);
});

function openWashPanel(key) {
  const nextPanel = washPanels.get(key);
  if (!nextPanel) return;
  activeWashPanel.hidden = true;
  nextPanel.hidden = false;
  activeWashPanel = nextPanel;

  const angle = nextPanel.dataset.washAngle;
  washImage.dataset.angle = angle;
  setImage(washImage, src(angle), renderAlt(angle));
  nextPanel.querySelector('h2').focus({ preventScroll: true });
  if (guidedWash.getBoundingClientRect().top < 64) {
    guidedWash.scrollIntoView({ behavior: 'instant' });
  }
}

guidedWash.addEventListener('click', (event) => {
  const choice = event.target.closest('[data-wash-to]');
  if (choice) openWashPanel(choice.dataset.washTo);
});

/* ---------- wash routine carousel ---------- */
const routineTrack = document.getElementById('routine-track');
const routineSlides = [...routineTrack.children];
const routineControls = document.querySelector('.routine-controls');
const routinePosition = document.getElementById('routine-position');
const previousStep = routineControls.querySelector('[data-routine-direction="-1"]');
const nextStep = routineControls.querySelector('[data-routine-direction="1"]');
const lastStep = routineSlides.length - 1;
let currentStep = 0;

function updateRoutinePosition() {
  const index = Math.round(routineTrack.scrollLeft / routineTrack.clientWidth);
  if (index === currentStep) return;
  currentStep = index;
  routinePosition.textContent = `${index + 1} of ${routineSlides.length}`;
  previousStep.setAttribute('aria-disabled', String(index === 0));
  nextStep.setAttribute('aria-disabled', String(index === lastStep));
}

function showRoutineStep(index) {
  const target = Math.max(0, Math.min(lastStep, index));
  routineTrack.scrollTo({ left: target * routineTrack.clientWidth, behavior: 'instant' });
  updateRoutinePosition();
}

function showLinkedRoutineStep() {
  const index = routineSlides.findIndex((slide) => `#${slide.id}` === location.hash);
  if (index < 0) return;
  showRoutineStep(index);
  requestAnimationFrame(() => {
    routineTrack.closest('.routine-carousel').scrollIntoView({ behavior: 'instant' });
  });
}

routineControls.hidden = false;
previousStep.addEventListener('click', () => showRoutineStep(currentStep - 1));
nextStep.addEventListener('click', () => showRoutineStep(currentStep + 1));
routineTrack.addEventListener('scroll', updateRoutinePosition, { passive: true });
routineTrack.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showRoutineStep(currentStep + (event.key === 'ArrowRight' ? 1 : -1));
});
window.addEventListener('hashchange', showLinkedRoutineStep);
showLinkedRoutineStep();

/* ---------- care guide tabs ---------- */
const careGuides = document.getElementById('care-guides');
const careTabBar = careGuides.querySelector('.care-tab-bar');
const careTabList = careGuides.querySelector('.care-tabs');
const careTabs = [...careTabList.querySelectorAll('a')];
const carePanels = careTabs.map((tab) => document.getElementById(tab.hash.slice(1)));

careTabList.setAttribute('role', 'tablist');
careTabs.forEach((tab, index) => {
  const panel = carePanels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
});

function selectCareTab(selectedIndex) {
  careTabs.forEach((tab, index) => {
    const selected = index === selectedIndex;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    carePanels[index].hidden = !selected;
  });
}

function selectCareTabFromHash() {
  const index = careTabs.findIndex((tab) => tab.hash === location.hash);
  if (index >= 0 || !location.hash) selectCareTab(Math.max(0, index));
}

function openCareTab(index) {
  const wasStuck = careTabBar.getBoundingClientRect().top > careGuides.getBoundingClientRect().top;
  selectCareTab(index);
  const hash = careTabs[index].hash;
  if (hash !== location.hash) history.pushState(null, '', hash);
  if (wasStuck) careGuides.scrollIntoView({ behavior: 'instant' });
}

selectCareTab(0);
selectCareTabFromHash();
window.addEventListener('hashchange', selectCareTabFromHash);

careTabList.addEventListener('click', (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const index = careTabs.indexOf(event.target.closest('[role="tab"]'));
  if (index < 0) return;
  event.preventDefault();
  openCareTab(index);
});

careTabList.addEventListener('keydown', (event) => {
  const index = careTabs.indexOf(event.target);
  if (index < 0) return;
  const last = careTabs.length - 1;
  let target;
  switch (event.key) {
    case 'ArrowLeft': target = index === 0 ? last : index - 1; break;
    case 'ArrowRight': target = index === last ? 0 : index + 1; break;
    case 'Home': target = 0; break;
    case 'End': target = last; break;
    case ' ': target = index; break;
    default: return;
  }
  event.preventDefault();
  openCareTab(target);
  careTabs[target].focus({ preventScroll: true });
});

/* ---------- care infographic filters ---------- */
document.querySelectorAll('[data-care-explorer]').forEach((explorer) => {
  const controls = explorer.querySelector('.care-filters');
  const buttons = [...controls.querySelectorAll('[data-care-filter]')];
  const image = explorer.querySelector('.care-explorer-image');
  const matrix = document.getElementById(controls.getAttribute('aria-controls'));
  const rows = [...matrix.querySelectorAll('[data-care-row]')];

  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-care-filter]');
    if (!button) return;

    const filter = button.dataset.careFilter;
    buttons.forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    rows.forEach((row) => {
      row.hidden = filter !== 'all' && row.dataset.careRow !== filter;
    });

    const angle = button.dataset.careAngle;
    image.dataset.angle = angle;
    setImage(image, src(angle), renderAlt(angle));
  });
});

/* ---------- care card product reveals ---------- */
document.querySelectorAll('.care-card--flip').forEach((card) => {
  const button = card.querySelector('.care-flip-toggle');
  const front = card.querySelector('.care-flip-front');
  const back = card.querySelector('.care-flip-back');
  const showProductLabel = button.getAttribute('aria-label');
  const showGuideLabel = showProductLabel.replace('What I use', 'Back to the guide');

  back.hidden = false;
  button.hidden = false;
  button.addEventListener('click', () => {
    const flipped = card.classList.toggle('is-flipped');
    front.inert = flipped;
    back.inert = !flipped;
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    button.setAttribute('aria-expanded', String(flipped));
    button.setAttribute('aria-label', flipped ? showGuideLabel : showProductLabel);
    button.firstChild.textContent = flipped ? 'Back to guide ' : 'What I use ';
  });
});

/* ---------- chapter entrances ---------- */
function watchChapterEntrances() {
  if (root.hasAttribute('data-entrance-only') || !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const chapters = document.querySelectorAll('#routine, #care-guides > .section, #products, #gallery');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.remove('chapter-pending');
      target.classList.add('chapter-entered');
      observer.unobserve(target);
    });
  }, { rootMargin: '0px 0px -32px' });
  chapters.forEach((chapter) => {
    if (chapter.getBoundingClientRect().top >= window.innerHeight) {
      chapter.classList.add('chapter-pending');
      observer.observe(chapter);
    }
  });
}
watchChapterEntrances();
