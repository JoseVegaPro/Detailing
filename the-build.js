/* The Build: the last tile opens the full options list. About has none. */
(() => {
  const list = document.querySelector('.spec-all');
  if (!list) return;
  const toggle = document.querySelector('.tile-all');
  const words = toggle.querySelector('.tile-text > span');
  const set = open => {
    list.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    words.textContent = open ? 'Hide the list' : 'See all options';
  };
  toggle.hidden = false;
  set(false);
  toggle.addEventListener('click', () => {
    set(list.hidden);
    if (!list.hidden) list.scrollIntoView({block: 'nearest'});
  });
  // An option that also has a tile opens the same large photo.
  for (const link of list.querySelectorAll('a:not(.plate)')) link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelector(`.tiles .plate[href="${link.getAttribute('href')}"]`).click();
  });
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
/* The Build: the ending plays once a third of the car is on screen. */
(() => {
  const end = document.querySelector('.dream');
  if (!end || !('IntersectionObserver' in window)) return;
  end.classList.add('asleep');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    end.classList.remove('asleep');
    observer.disconnect();
  }, {threshold: .35});
  end.querySelectorAll('.leaving').forEach(scene => observer.observe(scene));
})();
/* The Build: the carousels. Without this it is still a row you can swipe. */
document.querySelectorAll('.reel').forEach(reel => {
  const strip = reel.querySelector('.reel-strip');
  const cards = [...strip.children];
  let current = -1;
  const button = (label, text, act) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = text;
    item.setAttribute('aria-label', label);
    item.addEventListener('click', act);
    return item;
  };
  const go = index => {
    const card = cards[Math.max(0, Math.min(cards.length - 1, index))];
    strip.scrollTo({
      left: card.offsetLeft - strip.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };
  const back = button('Previous photo', '', () => { play(false); go(current - 1); });
  const next = button('Next photo', '', () => { play(false); go(current + 1); });
  back.className = 'step back';
  next.className = 'step';
  const dots = document.createElement('div');
  dots.className = 'reel-dots';
  dots.append(...cards.map((card, index) => button(`Photo ${index + 1} of ${cards.length}: ${(card.querySelector('strong') || card.querySelector('figcaption')).textContent}`, '', () => { play(false); go(index); })));
  const nav = document.createElement('div');
  nav.className = 'reel-nav';
  const pause = button('', '', () => play(!reel.classList.contains('playing')));
  pause.className = 'pause';
  nav.append(back, dots, next, pause);
  strip.after(nav);

  const update = () => {
    const middle = strip.getBoundingClientRect().left + strip.clientWidth / 2;
    const away = cards.map(card => { const box = card.getBoundingClientRect(); return Math.abs(box.left + box.width / 2 - middle); });
    const index = away.indexOf(Math.min(...away));
    if (index === current) return;
    current = index;
    cards.forEach((card, i) => card.classList.toggle('current', i === index));
    [...dots.children].forEach((dot, i) => i === index ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current'));
    back.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === cards.length - 1));
  };
  strip.addEventListener('scroll', update, {passive: true});
  addEventListener('resize', update);
  // A click on a photo peeking in brings it to the middle; the one in the middle opens large.
  strip.addEventListener('click', event => {
    const index = cards.indexOf(event.target.closest('figure'));
    if (index < 0 || index === current || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    go(index);
  }, true);
  update();
  reel.classList.add('ready');

  // The bar fills, then the next photo comes in. It waits while off screen or under the mouse,
  // and stops as soon as you take over. The timing lives in the CSS animation.
  function play(on) {
    reel.classList.toggle('playing', on);
    pause.setAttribute('aria-label', on ? 'Pause' : 'Play');
  }
  play('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  dots.addEventListener('animationend', () => go((current + 1) % cards.length));
  const waits = new Set(['away']);
  const wait = (why, on) => {
    waits[on ? 'add' : 'delete'](why);
    reel.classList.toggle('holding', waits.size > 0);
  };
  wait('away', true);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => wait('away', !entry.isIntersecting), {threshold: .6}).observe(strip);
  strip.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') wait('mouse', true); });
  strip.addEventListener('pointerleave', () => wait('mouse', false));
  strip.addEventListener('focusin', () => wait('focus', true));
  strip.addEventListener('focusout', () => wait('focus', false));
  strip.addEventListener('pointerdown', () => play(false));
  strip.addEventListener('wheel', event => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) play(false); }, {passive: true});
});
/* The Build: end the intro once the outline is drawn, the line can be read and the car has loaded, or as soon as you do anything. */
(() => {
  const page = document.documentElement.classList;
  if (!page.contains('intro')) return;
  const reveal = () => page.add('revealed');
  const read = Promise.all(document.querySelector('.opening').getAnimations({subtree: true}).map(item => item.finished))
    .then(() => new Promise(done => setTimeout(done, 2300)));
  const loaded = document.querySelector('.cover .plate img').decode().catch(() => {});
  Promise.all([read, loaded]).then(reveal, reveal);
  for (const type of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(type, reveal, {once: true, passive: true});
  addEventListener('scroll', () => { if (scrollY > 40) reveal(); }, {passive: true});
})();
/* About: pay without leaving the page. The link still works for opening a new tab. */
(() => {
  const link = document.querySelector('.thanks .coffee');
  const panel = document.querySelector('.coffee-panel');
  if (!link || !panel?.showModal) return;
  const frame = panel.querySelector('iframe');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (!frame.src) frame.src = frame.dataset.src;
    panel.showModal();
  });
  panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });
})();
