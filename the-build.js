/* The Build: spec photo switching. About has none. */
(() => {
  const stage = document.querySelector('.spec-photo .plate');
  if (!stage) return;
  const frame = stage.querySelector('picture');
  const rows = [...document.querySelectorAll('.spec button')];
  let latest = rows[0];

  async function show(row) {
    if (row === latest) return;
    latest = row;
    for (const item of rows) item.setAttribute('aria-pressed', String(item === row));
    const path = row.dataset.photo;
    const name = row.querySelector('span').textContent;
    const width = path.startsWith('Build/') ? 1440 : 1920;
    const next = new Image();
    next.sizes = '(min-width: 761px) 50vw, 100vw';
    next.srcset = `assets/compact/${path}.webp 800w, assets/${path}.jpg ${width}w`;
    next.src = `assets/${path}.jpg`;
    next.alt = name;
    try { await next.decode(); } catch { return; }
    if (latest !== row) return; // a newer choice replaced this one
    // Keep only the photo on top, then fade the new one over it.
    [...frame.querySelectorAll('img')].slice(0, -1).forEach(old => old.remove());
    frame.append(next);
    setTimeout(() => {
      while (next.parentNode && next.previousElementSibling) next.previousElementSibling.remove();
    }, 500);
    stage.href = stage.dataset.night = `assets/${path}.jpg`;
    stage.setAttribute('aria-label', 'Enlarge ' + name);
  }
  for (const row of rows) {
    row.addEventListener('click', () => show(row));
    row.addEventListener('focus', () => { if (row.matches(':focus-visible')) show(row); });
    row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(row); });
  }
})();
/* Both pages: soft entrances. */
(() => {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.remove('pending');
      observer.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px -6%'});
  for (const el of document.querySelectorAll('[data-fade]')) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('pending');
    observer.observe(el);
  }
})();
