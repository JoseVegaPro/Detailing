/* Car care: the guided wash, and the product cards behind it. */
(() => {
  const page = document.documentElement;
  const stage = document.querySelector('.stage');
  // Positions are percentages of the 16:9 photo. x/y is what the camera centers on.
  const views = {
    start: {photo: '05-overhead', x: 50, y: 50, span: .8, alt: 'The whole car from above'},
    'guide-wheels': {photo: '02-wheel-detail', x: 53.5, y: 51, span: .44, from: [21, 48], alt: 'Front wheel'},
    'guide-rear': {photo: '04-rear-three-quarter', x: 50, y: 52, span: .82, alt: 'Rear and lower doors'},
    'guide-front': {photo: '01-front-three-quarter', x: 50, y: 52, span: .82, alt: 'Front and paint'},
    'guide-seats': {photo: '09-front-seats', x: 37, y: 52, span: .7, alt: 'Front seats'},
    'guide-side': {photo: '03-left-profile', x: 50, y: 50, span: .88, alt: 'The whole car from the side'},
    'guide-nose': {photo: '06-front', x: 50, y: 51, span: .64, alt: 'Front of the car'},
    'guide-tail': {photo: '07-rear', x: 50, y: 51, span: .64, alt: 'Back of the car'},
    'guide-trim': {photo: '08-dashboard', area: '08-dashboard:trim', x: 52, y: 45, span: .8, alt: 'Dashboard and doors'},
    'guide-back': {photo: '10-rear-seats', x: 32, y: 60, span: .6, alt: 'Rear seats'},
    'guide-floor': {photo: '08-dashboard', area: '08-dashboard:floor', x: 42, y: 72, span: .55, alt: 'Cabin floor'}
  };
  const route = stage.closest('.route');
  const photos = stage.querySelector('.stage-photo');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 900px), (min-width: 640px) and (orientation: landscape)');
  const ease = 'cubic-bezier(.3,.6,.3,1)';
  let view, zoom = 1, layer, request = 0, focus = {x: 50, y: 50};

  // Work out where the photo sits so its focus lands in the space the card leaves free.
  function camera() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const top = document.querySelector('.mast').offsetHeight;
    const card = !guideCard.hidden && guideCard;
    // The card sits beside the car, or below it on tall screens and at the end.
    const below = !wide.matches || card && card.offsetWidth > width / 2;
    const right = card && !below ? card.offsetLeft : width;
    const bottom = card && below ? card.offsetTop : guide.clientHeight;
    const cover = Math.max(width, height * 16 / 9);
    // On tall screens the photo shows the whole subject over a blurred copy of itself.
    const w = zoom * (!below ? cover * (card ? 1.14 : 1) :
      Math.max(width, Math.min(cover, width / views[view].span)));
    const h = w * 9 / 16;
    const place = (middle, at, size, room) => size < room ? middle - at / 100 * size :
      Math.min(0, Math.max(room - size, middle - at / 100 * size));
    const centerX = right / 2, centerY = (top + bottom) / 2;
    return {w, h, width, height, centerX, centerY,
      x: place(centerX, focus.x, w, width), y: place(centerY, focus.y, h, height)};
  }
  function frame(instant) {
    if (!step || !layer || layer.dataset.photo !== views[view].photo) return;
    const c = camera();
    stage.classList.toggle('instant', !!instant);
    guideCard.classList.toggle('scrolls', guideCard.scrollHeight > guideCard.clientHeight);
    layer.classList.toggle('fit', c.h < c.height);
    layer.lastElementChild.style.transform = `translate(${c.x}px,${c.y}px) scale(${c.w / 1920})`;
    stage.classList.toggle('zoomed', zoom > 1);
    if (instant) {
      stage.offsetWidth; // apply the new position before transitions come back
      stage.classList.remove('instant');
    }
  }
  function photoUrl(name) {
    const path = `urban/${page.dataset.theme === 'dark' ? 'night' : 'day'}/${views[name].photo}`;
    return name === 'start' && stage.clientWidth < 500 ? `assets/compact/${path}.webp` : `assets/${path}.jpg`;
  }

  // Load first, then fade in over the old photo. A newer request replaces an older one.
  async function showPhoto(from, onShown = keepEffects) {
    const id = ++request;
    const target = views[view];
    const url = photoUrl(view);
    if (layer?.dataset.url === url) {
      frame();
      onShown();
      return;
    }
    const newScene = layer?.dataset.photo !== target.photo;
    const image = new Image(1920, 1080);
    const time = page.dataset.theme === 'dark' ? 'at night' : 'in daylight';
    image.alt = `My 911 on an urban street ${time} · ${target.alt}`;
    image.draggable = false;
    image.src = url;
    try { await image.decode(); } catch {}
    if (id !== request || !image.naturalWidth) return;
    const old = layer;
    layer = document.createElement('div');
    layer.className = 'layer';
    layer.dataset.photo = target.photo;
    layer.dataset.url = url;
    const fill = new Image();
    fill.src = url;
    fill.alt = '';
    const scene = document.createElement('div');
    scene.className = 'scene';
    scene.append(image);
    layer.append(fill, scene);
    photos.append(layer);
    frame(true);
    onShown();
    if (!old) return;
    const timing = {duration: still.matches ? 0 : 650, easing: ease, fill: 'both'};
    if (newScene && views[from]) {
      // Push toward the next part of the car.
      timing.duration = still.matches ? 0 : 950;
      const [x, y] = target.from && views[from].photo === '05-overhead' ? target.from : [50, 50];
      const was = new DOMMatrix(getComputedStyle(old.lastElementChild).transform);
      old.style.transformOrigin = `${was.e + x * 19.2 * was.a}px ${was.f + y * 10.8 * was.a}px`;
      old.animate({scale: [1, target.from ? 2.6 : 1.35]}, timing);
      layer.animate({scale: [target.from ? .8 : 1.22, 1]}, timing);
    }
    const shown = layer;
    shown.animate({opacity: [0, 1]}, timing).finished.then(() => {
      while (shown.isConnected && photos.firstElementChild !== shown) photos.firstElementChild.remove();
    }, () => {});
  }

  /* ---------- guided wash ---------- */
  const guide = stage.querySelector('.guide');
  const guideCard = guide.querySelector('.guide-card');
  const caption = guide.querySelector('.guide-caption');
  const zoomButton = stage.querySelector('.stage-zoom');
  const fx = new WashFx();
  const coffeePanel = route.querySelector('.coffee-panel');
  coffeePanel.onclick = e => { if (e.target === coffeePanel) coffeePanel.close(); };
  const answers = {};
  const used = new Map();
  let step = null;
  const setZoom = value => {
    zoom = value;
    zoomButton.setAttribute('aria-pressed', String(value > 1));
    zoomButton.textContent = value > 1 ? '−' : '+';
  };
  const stages = ['Wheels', 'Pre-wash', 'Wash', 'Protect', 'Cabin'];
  // Bottle mixes, in finished mL and parts of water per part of product.
  const mixes = {
    wheels: {tool: 'spray', name: 'spray bottle', volume: 750, ratio: 15, tint: '#8fc640'},
    film: {tool: 'pump', name: 'pump foamer', volume: 1000, ratio: 30, tint: '#8fc640'},
    minerals: {tool: 'pump', name: 'pump foamer', volume: 1000, ratio: 200, tint: '#e8604c'},
    cannon: {tool: 'cannon', name: 'foam cannon', volume: 1000, ratio: 30, tint: '#f08cb4'},
    bucket: {tool: 'bucket', name: 'bucket', volume: 10000, ratio: 300, tint: '#f08cb4'},
    rinseless: {tool: 'bucket', name: 'bucket', volume: 8030, ratio: 266.67, tint: '#4c7fe0'},
    topper: {tool: 'cannon', name: 'foam cannon', volume: 1000, ratio: 50, tint: '#d9436b'},
    fabric: {tool: 'spray', name: 'spray bottle', volume: 500, ratio: 20, tint: '#58b8c9'}
  };
  const onPaint = (...finds) => () => finds.includes(answers.paint);
  const rinsed = () => answers.paint !== 'light';
  // Product names, photos and links come from the product list, so they live in one place.
  const steps = [
    {id: 'start', view: 'start', marks: ['dust']},
    {id: 'wash-wheels', stage: 0, view: 'guide-wheels', marks: ['brake'], title: 'Start with the wheels.',
      product: 'green-star', short: 'Green Star', mix: mixes.wheels, tip: 'Wheels, tires and door jambs.', action: 'Wash the wheels', effect: 'foam'},
    {id: 'wash-iron-check', stage: 0, view: 'guide-wheels', marks: ['iron'], title: 'See orange dots?', tip: 'That’s iron from brake or rail dust.',
      key: 'iron', options: [['Yes', true], ['No, skip it', false]]},
    {id: 'wash-iron', stage: 0, view: 'guide-wheels', marks: ['iron'], when: () => answers.iron, title: 'Dissolve the iron.',
      product: 'iron', tip: 'No mixing. Let it react, then rinse.', action: 'Spray it on', effect: 'iron'},

    // 3pH: alkaline, then acidic, then the everyday wash. Only what the paint needs.
    {id: 'wash-paint-check', stage: 1, view: 'guide-front', marks: ['dust'], title: 'What’s on the paint?', tip: 'Match the pH to the dirt. Do the full 3pH wash every 2–3 months, if needed.', scale: true,
      key: 'paint', options: [
        ['Greasy film', 'film', ['film'], 'Alkaline', ['green-star'], 'Green Star breaks down grease and road film.', {spot: 'A dull, slick layer that plain water won’t rinse off. Look behind the wheels and low on the doors.', use: 'Green Star also cleans wheels, tires and door jambs.', photos: ['green-star']}],
        ['Pale water rings', 'rings', ['rings'], 'Acidic', ['minerals'], 'Reactivation Shampoo dissolves mineral rings.', {spot: 'Chalky circles left where water dried. Sprinklers, rain and hard tap water leave them.', use: 'Reactivation is for mineral marks, not every wash.', photos: ['minerals']}],
        ['Both', 'both', ['film', 'rings'], 'Alkaline, then acidic', ['green-star', 'minerals'], 'Green Star cuts the grease, then Reactivation dissolves the rings.', {spot: 'Slick film down low and chalky rings up top.', use: 'This is the full 3pH wash: alkaline, acidic, then your usual soap.', photos: ['green-star', 'minerals', 'foam']}],
        ['Everyday dirt', 'dirt', ['dust'], 'Straight to foam', ['foam'], 'Ultra Foam gently loosens everyday dirt.', {spot: 'Normal grime from driving. No slick film, no rings.', use: 'Ultra Foam does both jobs: foam first, then the mitt.', photos: ['foam']}],
        ['Just light dust', 'light', [], 'Rinseless', [], 'No Rinse lifts light dust without a hose.', {spot: 'A thin, dry layer. If it feels gritty or muddy, pick Everyday dirt.', use: 'No Rinse also works as a quick detailer and window cleaner.', photos: ['rinseless']}]]},
    {id: 'wash-film', stage: 1, view: 'guide-rear', marks: ['film'], when: onPaint('film', 'both'), title: 'Alkaline lifts grease.',
      product: 'green-star', short: 'Green Star', mix: mixes.film, tip: 'Cool panels only. Rinse before it dries.', action: 'Foam it on', effect: 'foam'},
    {id: 'wash-minerals', stage: 1, view: 'guide-nose', marks: ['rings'], when: onPaint('rings', 'both'), title: 'Acidic melts minerals.',
      product: 'minerals', short: 'Reactivation', mix: mixes.minerals, tip: 'Wet car. Rinse well before it dries.', action: 'Foam it on', effect: 'foam'},

    {id: 'wash-foam', stage: 2, view: 'guide-side', marks: ['dust'], when: rinsed, title: 'No-contact foam.',
      product: 'foam', short: 'Ultra Foam', mix: mixes.cannon, tip: 'Floats dirt off before you touch the paint.', action: 'Foam the car', effect: 'foam'},
    {id: 'wash-mitt', stage: 2, view: 'guide-front', marks: ['dust'], when: rinsed, title: 'Now the mitt.',
      product: 'foam', short: 'Ultra Foam', mix: mixes.bucket, tip: 'Same soap, in a bucket. Top to bottom.', action: 'Hand-wash the car', effect: 'mitt'},
    {id: 'wash-rinseless', stage: 2, view: 'guide-front', marks: ['dust'], when: onPaint('light'), title: 'Go rinseless.',
      product: 'rinseless', short: 'No Rinse', mix: mixes.rinseless, tip: 'Wash and dry one panel at a time.', action: 'Wipe it down', effect: 'wipe'},

    {id: 'wash-beading-check', stage: 3, view: 'guide-tail', marks: ['beads'], when: rinsed, title: 'Refresh the water beading?', tip: 'An occasional topper, before you dry.',
      key: 'beading', options: [['Yes', true], ['No, skip it', false]]},
    {id: 'wash-topper', stage: 3, view: 'guide-tail', marks: ['beads'], when: () => answers.beading && rinsed(), title: 'One more foam run.',
      product: 'topper', short: 'Hydro Foam', mix: mixes.topper, tip: 'Clean, wet car. Rinse, then dry.', action: 'Foam the topper', effect: 'foam'},
    {id: 'wash-dry', stage: 3, view: 'start', marks: ['beads'], when: rinsed, title: 'Dry the car.',
      tip: 'Don’t let the water dry on its own.', action: 'Dry it', effect: 'wipe'},

    {id: 'wash-cabin-check', stage: 4, view: 'guide-seats', marks: ['dust'], title: 'Do the cabin too?',
      key: 'cabin', options: [['Yes', true], ['No, I’m done', false]]},
    {id: 'wash-floor', stage: 4, view: 'guide-floor', marks: ['crumbs'], when: () => answers.cabin, title: 'Carpets first.',
      product: 'fabric', short: 'Pol Star', mix: mixes.fabric, tip: 'Vacuum first. Brush it in, then blot dry.', action: 'Clean the carpets', effect: 'wipe'},
    {id: 'wash-leather', stage: 4, view: 'guide-seats', marks: ['dust'], when: () => answers.cabin, title: 'Now the seats.',
      product: 'leather', tip: 'Clean, then protect once dry.', action: 'Clean the seats', effect: 'wipe'},
    {id: 'wash-trim', stage: 4, view: 'guide-trim', marks: ['smudges'], when: () => answers.cabin, title: 'Smudges? Pol Star.',
      product: 'fabric', short: 'Pol Star', tip: 'Spray the cloth, not the car. Skip the screens.', action: 'Wipe the smudges', effect: 'wipe',
      // Already mixed for the carpets, unless that step was skipped.
      get mix() { return [...used.keys()].some(done => done.id === 'wash-floor') ? undefined : mixes.fabric; }},
    {id: 'wash-back', stage: 4, view: 'guide-back', marks: ['smudges'], when: () => answers.cabin, title: 'Same bottle, back seats.',
      product: 'fabric', tip: 'Leather, Race-Tex and fabric.', action: 'Wipe the back', effect: 'wipe'},
    {id: 'wash-done', stage: 5, view: 'guide-side', marks: [], title: 'Spotless.',
      tip: 'I hope this guide has demystified how to detail your car! God bless!'}
  ];
  const vessels = {
    spray: ['M35 62Q35 50 48 46V34H72V46Q85 50 85 62V136Q85 146 75 146H45Q35 146 35 136Z', 'M44 34h32V20H34l-12 9M68 34q0 9 9 14'],
    cannon: ['M30 72Q30 58 46 54V42H74V54Q90 58 90 72V136Q90 146 80 146H40Q30 146 30 136Z', 'M42 42h36V25H42ZM42 33H16l-9-8v16l9-8M60 25V13'],
    pump: ['M28 80Q28 56 60 56 92 56 92 80V134Q92 146 80 146H40Q28 146 28 134Z', 'M50 56V42H70V56M60 42V17M45 15H75M50 48H26l-9 8'],
    bucket: ['M20 52H100L91 138Q90 146 82 146H38Q30 146 29 138Z', 'M20 52Q60 2 100 52']
  };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const button = (text, className, action) => {
    const node = el('button', className, text);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  const visibleSteps = () => steps.filter(item => item === step || !item.when || item.when());
  function move(by) {
    const list = visibleSteps();
    const next = list[list.indexOf(step) + by];
    if (next) location.hash = next.id;
  }
  function productInfo(name) {
    const source = route.querySelector(`.products [data-product="${name}"]`);
    const title = source.querySelector('p a') || source.querySelector('p');
    return {name: title.textContent.trim(), href: title.href, photo: source.querySelector('.care-product').getAttribute('src'), mix: source.querySelector('.mix-open'), ph: source.querySelector('.ph-grade')?.textContent};
  }
  function drawCard() {
    guideCard.replaceChildren();
    guideCard.dataset.step = step.id;
    guideCard.className = 'guide-card' + (step.options ? ' asks' : '') + (step.mix ? ' mixes' : '') + (step.id === 'wash-done' ? ' finale' : '');
    if (step.product) {
      const info = productInfo(step.product);
      const tile = el('div', 'guide-product');
      const photo = new Image();
      photo.src = info.photo;
      photo.alt = '';
      tile.append(photo);
      if (step.mix) tile.insertAdjacentHTML('beforeend', vessel(step.mix));
      guideCard.append(tile);
    }
    const heading = el('h2', '', step.title);
    heading.tabIndex = -1;
    guideCard.append(heading);
    if (step.product) {
      const info = productInfo(step.product);
      const name = el(info.href ? 'a' : 'b', 'guide-name', info.name);
      if (info.href) name.href = info.href;
      if (/\d/.test(info.ph)) name.append(el('span', 'guide-ph', info.ph));
      guideCard.append(name);
    }
    if (step.tip) guideCard.append(el('p', '', step.tip));
    if (step.scale) {
      const scale = el('div', 'guide-scale');
      scale.append(el('b'), el('b'));
      scale.append(el('span', '', 'Acidic'), el('span', '', 'Neutral'), el('span', '', 'Alkaline'));
      guideCard.append(scale);
    }
    const actions = el('div', 'guide-actions');
    if (step.options) {
      for (const [text, value, marks, note, products, does, help] of step.options) {
        const current = step;
        const option = button(text, 'glass-button', e => {
          answers[current.key] = value;
          // A finger can't hover, so show the pH move before going on.
          if (does && e.pointerType === 'touch') {
            showPh(products, does);
            setTimeout(() => { if (step === current) move(1); }, 1100);
          } else move(1);
        });
        if (note) option.append(el('small', '', note));
        // Show what each answer looks like on the car.
        const preview = () => {
          fx.show(area(), marks);
          if (does) showPh(products, does);
        };
        if (marks) {
          option.addEventListener('pointerenter', preview);
          option.addEventListener('focus', preview);
        }
        actions.append(help ? explained(option, text, help, preview) : option);
      }
    } else if (step.id === 'wash-done') {
      if (used.size) {
        const kit = el('ul', 'guide-kit');
        const products = new Map([...new Set(used.values())].map(name => [productInfo(name).name, productInfo(name)]));
        for (const info of products.values()) {
          const item = el('li'), photo = new Image();
          photo.src = info.photo;
          photo.alt = info.name;
          photo.title = info.name;
          item.append(photo);
          kit.append(item);
        }
        guideCard.append(kit);
      }
      const coffee = el('a', 'solid-button coffee');
      coffee.href = 'https://buymeacoffee.com/josevegapro';
      coffee.target = '_blank';
      coffee.rel = 'noopener';
      // Pay right here. The link still works for opening a new tab.
      coffee.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const frame = coffeePanel.querySelector('iframe');
        if (!frame.src) frame.src = frame.dataset.src;
        coffeePanel.showModal();
      };
      coffee.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path class="steam" d="M11 9q-3-3 0-6M17 9q-3-3 0-6"/><path d="M5 13h19v8q0 7-7 7h-5q-7 0-7-7ZM24 15h2q4 0 4 4t-4 4h-2"/></svg>Buy me a coffee`;
      actions.append(coffee, button('Wash again', 'glass-button', () => { location.hash = 'start'; }),
        button('Browse products', 'glass-button', () => { location.hash = 'products'; }));
    } else {
      actions.append(step.mix ? mixer() : button(step.action, 'solid-button', wash));
      const skip = button('', 'glass-button guide-skip', () => move(1));
      skip.setAttribute('aria-label', 'Skip this step');
      skip.title = 'Skip';
      skip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5v11l8-5.5ZM12.5 6.5v11l8-5.5Z"/></svg>';
      actions.append(skip);
    }
    guideCard.append(actions);
  }
  // A puzzled face beside an answer. Tap it for an explanation, and it gets it: aha!
  function explained(option, text, {spot, use, photos}, preview) {
    const row = el('div', 'ask-row'), face = button('', 'ask-face', () => {
      const open = face.getAttribute('aria-expanded') !== 'true';
      const actions = row.parentElement;
      if (open) {
        face.classList.add('aha');
        preview();
      }
      // The other answers step aside. Hold the card's size so it doesn't jump.
      actions.style.minHeight = open ? actions.offsetHeight + 'px' : '';
      for (const other of actions.children) other.hidden = open && other !== row;
      face.setAttribute('aria-expanded', open);
      panel.hidden = !open;
      guideCard.scrollTop = 0;
      frame();
    });
    const panel = el('div', 'ask-help'), pictures = el('span');
    face.setAttribute('aria-label', `What is “${text}”?`);
    face.setAttribute('aria-expanded', 'false');
    face.innerHTML = `<svg viewBox="4 5 40 40" aria-hidden="true">
      <path class="rays" d="M24 5V1M10.5 10.5 7.6 7.6M37.5 10.5l2.9-2.9M5 24H1M43 24h4"/>
      <circle class="head" cx="24" cy="25" r="14.5"/>
      <g class="puzzled"><path d="M16 18.2q2.6-1.6 5-.4M27 15.6q3-1.8 5.6.6"/><circle cx="19" cy="23" r="1.3"/><circle cx="29.5" cy="22.4" r="1.3"/><path d="M18.5 32q2.6-3 5.4-1.2t5.6-1.6"/></g>
      <g class="happy"><path d="M16 23.4q2.6-3.6 5.2 0M26.8 23.4q2.6-3.6 5.2 0M16.5 28.4q7.5 9 15 0Z"/></g></svg>`;
    panel.id = `help-${step.options.findIndex(item => item[0] === text)}`;
    panel.hidden = true;
    face.setAttribute('aria-controls', panel.id);
    for (const name of photos) {
      const photo = new Image();
      photo.src = productInfo(name).photo;
      photo.alt = productInfo(name).name;
      pictures.append(photo);
    }
    const words = el('div');
    words.append(el('p', '', spot), el('p', '', use));
    panel.append(pictures, words, button('See all options', 'plain-button', () => {
      face.click();
      face.focus({preventScroll: true});
    }));
    row.append(option, face, panel);
    return row;
  }
  // Slide the pH markers to the products an answer leads to, and say what they do.
  function showPh(products, does) {
    guideCard.querySelectorAll('.guide-scale b').forEach((marker, index) => {
      const ph = products[index] && productInfo(products[index]).ph.replace(/[^\d.]/g, '');
      marker.classList.toggle('on', !!ph);
      if (!ph) return;
      marker.textContent = products.length > 1 ? `${index + 1} · pH ${+ph}` : `pH ${+ph}`;
      marker.style.left = 'clamp(42px, ' + ph / 14 * 100 + '%, 100% - 42px)';
    });
    const line = guideCard.querySelector('p');
    line.style.minHeight ||= line.offsetHeight + 'px'; // keep the buttons still under the pointer
    line.textContent = does;
  }
  const area = () => views[view].area || views[view].photo;
  const amounts = ({volume, ratio}) => {
    const product = Math.round(volume / (ratio + 1)); // whole mL, so it can be measured by hand
    return {product, water: volume - product};
  };
  const measure = ml => ml % 1000 === 0 ? `${+(ml / 1000).toFixed(1)} L` : `${ml} mL`;
  const vessel = ({tool, tint}) => `<svg class="vessel" viewBox="0 0 120 150" aria-hidden="true" style="--tint:${tint}">
    <clipPath id="vessel-shape"><path d="${vessels[tool][0]}"/></clipPath>
    <g class="vessel-body"><path class="vessel-glass" d="${vessels[tool][0]}"/>
      <g clip-path="url(#vessel-shape)"><g class="vessel-fill"><rect class="vessel-water" width="120" height="100"/><rect class="vessel-tint" width="120" height="100"/>
        <g class="vessel-cloud"><circle cx="58" cy="10" r="15"/><circle cx="44" cy="20" r="10"/><circle cx="72" cy="24" r="12"/><circle cx="57" cy="38" r="9"/></g>
        <g class="vessel-suds"><circle cx="24" r="9"/><circle cx="40" cy="-2" r="11"/><circle cx="58" cy="1" r="10"/><circle cx="76" cy="-2" r="12"/><circle cx="96" r="9"/></g></g></g>
      <path class="vessel-line" d="${vessels[tool][0]}"/><path class="vessel-line" d="${vessels[tool][1]}"/></g>
    <path class="vessel-pour" d="M60 0V84"/></svg>`;
  // One button walks through the mix: water, product, mix, then wash.
  function mixer() {
    const current = step, {product, water} = amounts(step.mix);
    const tile = guideCard.querySelector('.guide-product');
    const liquid = window.liquidView?.(tile, step.mix.tint, step.mix.ratio);
    const note = guideCard.querySelector('p');
    note.setAttribute('aria-live', 'polite');
    note.textContent = `${measure(step.mix.volume)} ${step.mix.name} · 1:${Math.round(step.mix.ratio)}`;
    let busy = false;
    const moves = [
      [`Add ${measure(water)} water`, 'water', `${measure(water)} water in.`, 900],
      [`Add ${measure(product)} ${step.short}`, 'product', `${measure(product)} ${step.short} in.`, 1100],
      ['Mix it', 'mixed', step.tip, 1000]
    ];
    let index = 0;
    const main = button(moves[0][0], 'solid-button', () => {
      if (busy) return;
      if (index === moves.length) return wash();
      const [, state, said, time] = moves[index++];
      const next = moves[index]?.[0] || current.action;
      tile.dataset.mix = state;
      liquid?.play(state);
      const ready = () => {
        busy = false;
        main.classList.remove('waiting');
        main.textContent = next;
        note.textContent = said;
      };
      if (still.matches) return ready();
      busy = true;
      main.classList.add('waiting');
      setTimeout(ready, time);
    });
    return main;
  }
  async function wash() {
    const current = step;
    guideCard.hidden = true;
    guide.classList.add('washing');
    frame();
    guide.querySelector('.guide-hurry').focus({preventScroll: true});
    const finished = await fx.play(current.effect, word => {
      const list = visibleSteps(), last = list[list.indexOf(current) + 1]?.id === 'wash-done';
      caption.textContent = word !== 'done' ? word : last ? 'All done' : 'Next';
    });
    guide.classList.remove('washing');
    caption.textContent = '';
    if (!finished || step !== current) return;
    if (current.product) used.set(current, current.product);
    move(1);
  }
  // A new photo arrived without a new step (day/night): keep the effects where they are.
  function keepEffects() {
    fx.night = page.dataset.theme === 'dark';
    if (step) layer.lastElementChild.append(fx.canvas);
  }
  function openStep(next, initial) {
    const from = view, isStart = next.id === 'start';
    fx.stop();
    for (const completed of used.keys()) {
      if (steps.indexOf(completed) >= steps.indexOf(next)) used.delete(completed);
    }
    step = next;
    view = next.view;
    if (isStart) {
      used.clear();
      for (const key of Object.keys(answers)) delete answers[key];
    }
    // Refreshing or opening a cabin step directly keeps the rest of the cabin.
    if (next.stage === 4 && next.key !== 'cabin') answers.cabin = true;
    setZoom(1);
    focus = {x: views[view].x, y: views[view].y};
    route.dataset.view = 'guide';
    stage.hidden = false;
    guide.classList.remove('washing');
    guide.querySelector('.guide-start').hidden = !isStart;
    guide.querySelector('.guide-top').hidden = isStart;
    // On the first step, back would only repeat what × does.
    guide.querySelector('.guide-back').hidden = steps.indexOf(next) <= 1;
    guide.querySelector('.guide-progress').hidden = next.id === 'wash-done';
    guideCard.hidden = true;
    guide.querySelectorAll('.guide-progress li').forEach((item, index) => {
      item.classList.toggle('done', index < next.stage);
      if (index === next.stage) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    scrollTo({top: 0, behavior: 'instant'});
    showPhoto(from, () => {
      if (step !== next) return;
      fx.night = page.dataset.theme === 'dark';
      fx.show(area(), next.marks);
      layer.lastElementChild.append(fx.canvas);
      if (isStart) {
        if (!initial) guide.querySelector('.guide-go').focus({preventScroll: true});
        return;
      }
      const arrive = () => {
        if (step !== next) return;
        drawCard();
        guideCard.hidden = false;
        frame();
        guideCard.querySelector('h2').focus({preventScroll: true});
        if (next.id === 'wash-done') fx.play('shine');
      };
      if (from === view || still.matches) arrive();
      else setTimeout(arrive, 650);
      // Have the next photo ready.
      const list = visibleSteps(), upcoming = list[list.indexOf(next) + 1];
      if (upcoming) new Image().src = photoUrl(upcoming.view);
    });
  }
  guide.querySelector('.guide-progress').replaceChildren(...stages.map(name => el('li', '', name)));
  guide.querySelector('.guide-go').onclick = () => move(1);
  guide.querySelector('.guide-back').onclick = () => move(-1);
  guide.querySelector('.guide-hurry').onclick = () => {
    const current = step;
    fx.stop();
    if (current.product) used.set(current, current.product);
    move(1);
  };
  guide.querySelector('.guide-mix').onclick = () => route.querySelector('.calculator-launch').click();
  new Image().src = photoUrl('guide-wheels');

  // Drag to look around when zoomed in.
  let drag = null;
  photos.addEventListener('pointerdown', e => {
    if (e.button || zoom === 1) return;
    const c = camera();
    drag = {x: e.clientX, y: e.clientY, left: c.x, top: c.y};
    photos.setPointerCapture(e.pointerId);
  });
  photos.addEventListener('pointermove', e => {
    if (!drag) return;
    const c = camera();
    const left = Math.min(0, Math.max(c.width - c.w, drag.left + e.clientX - drag.x));
    focus.x = (c.centerX - left) / c.w * 100;
    if (c.h > c.height) {
      const top = Math.min(0, Math.max(c.height - c.h, drag.top + e.clientY - drag.y));
      focus.y = (c.centerY - top) / c.h * 100;
    }
    frame(true);
  });
  for (const type of ['pointerup', 'pointercancel']) photos.addEventListener(type, () => { drag = null; });
  // Enter on a step's heading does the main thing, so the whole wash works from one key.
  guideCard.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('h2')) return;
    e.preventDefault();
    guideCard.querySelector('.guide-actions button').click();
  });
  zoomButton.onclick = () => {
    if (zoom > 1) focus = {x: views[view].x, y: views[view].y};
    setZoom(zoom > 1 ? 1 : 1.8);
    frame();
  };

  function openProducts(initial) {
    request++; // drop a photo that is still loading
    fx.stop();
    step = null;
    stage.hidden = true;
    route.dataset.view = 'products';
    if (initial) return;
    scrollTo({top: 0, behavior: 'instant'});
    route.querySelector('h1').focus({preventScroll: true});
  }
  function follow(initial) {
    const id = location.hash.slice(1);
    const next = steps.find(item => item.id === (id || 'start'));
    if (next) openStep(next, initial);
    // The last three are links from the older version of this page.
    else if (['products', 'routine', 'road-film', 'minerals'].includes(id)) openProducts(initial);
    else if (initial) openStep(steps[0], true);
  }
  follow(true);
  addEventListener('hashchange', () => follow(false));
  document.addEventListener('lightingchange', () => { if (step) showPhoto(view); });
  new ResizeObserver(() => frame(true)).observe(stage);
  // On an upright phone the wash can't be dragged, so undo any scroll left from loading or turning the phone.
  const heldPhone = matchMedia('(hover: none) and (orientation: portrait)');
  function holdStill() {
    if (route.dataset.view === 'guide' && heldPhone.matches && scrollY > 0 && (visualViewport?.scale ?? 1) === 1)
      scrollTo({top: 0, behavior: 'instant'});
  }
  addEventListener('scroll', holdStill, {passive: true});
  heldPhone.addEventListener('change', holdStill);
})();
