(() => {
  const page = document.documentElement;
  const toggle = document.querySelector('.lighting');
  const system = matchMedia('(prefers-color-scheme: dark)');
  let manual = false;
  try { manual = !!localStorage.getItem('wash-log-theme'); } catch {}
  function light(dark) {
    page.dataset.theme = dark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name=theme-color]').content = dark ? '#171819' : '#e8e9ec';
    document.querySelectorAll('.plate source').forEach(source => {
      source.media = dark ? 'all' : 'not all';
    });
    document.dispatchEvent(new Event('lightingchange'));
  }
  light(page.dataset.theme === 'dark');
  toggle.hidden = false;
  toggle.onclick = () => {
    manual = true;
    light(page.dataset.theme !== 'dark');
    try { localStorage.setItem('wash-log-theme', page.dataset.theme); } catch {}
  };
  system.addEventListener('change', e => { if (!manual) light(e.matches); });

  const mix = document.querySelector('.mix-controls');
  if (mix) {
    const volume = mix.querySelector('#mix-volume');
    const ratio = mix.querySelector('#mix-ratio');
    const result = mix.querySelector('output');
    const sizes = mix.querySelectorAll('.mix-sizes button');
    const [productLabel, waterLabel] = result.querySelectorAll('b');
    const bar = mix.querySelector('.mix-bar');
    const ml = new Intl.NumberFormat('en', {maximumFractionDigits: 2});
    function updateMix() {
      const total = volume.valueAsNumber;
      for (const button of sizes) {
        button.setAttribute('aria-pressed', Number(button.value) === total);
      }
      const valid = volume.validity.valid && Number.isSafeInteger(total);
      bar.hidden = !valid || !ratio.validity.valid;
      if (bar.hidden) {
        productLabel.textContent = waterLabel.textContent = '—';
        result.dataset.error = valid ? 'Enter at least 0.01 parts water.' : 'Enter a positive whole number of mL.';
        return;
      }
      delete result.dataset.error;
      const product = total / (1 + ratio.valueAsNumber);
      const amount = value => value < 0.005 ? '<0.01 mL' : ml.format(value) + ' mL';
      productLabel.textContent = amount(product);
      waterLabel.textContent = amount(total - Math.round(product * 100) / 100);
      bar.style.setProperty('--product', 100 / (1 + ratio.valueAsNumber) + '%');
    }
    for (const button of sizes) {
      button.addEventListener('click', () => {
        volume.value = button.value;
        updateMix();
      });
    }
    mix.addEventListener('input', updateMix);
    updateMix();
    const calculator = mix.closest('dialog');
    const context = calculator.querySelector('.mix-context');
    const hint = calculator.querySelector('small');
    const launch = document.querySelector('.calculator-launch');
    launch.hidden = false;
    launch.addEventListener('click', () => {
      context.hidden = true;
      mix.hidden = hint.hidden = false;
      calculator.showModal();
    });
    for (const button of document.querySelectorAll('.mix-open')) {
      button.hidden = false;
      button.addEventListener('click', () => {
        const name = button.closest('div').querySelector('p').innerText.split('pH')[0].trim();
        context.querySelector('b').textContent = name;
        context.querySelector('span').textContent = button.dataset.note;
        context.hidden = false;
        mix.hidden = hint.hidden = !button.dataset.ratio;
        if (button.dataset.ratio) {
          volume.value = button.dataset.volume;
          ratio.value = button.dataset.ratio;
          updateMix();
        }
        calculator.showModal();
      });
    }
    calculator.addEventListener('click', event => {
      if (event.target !== calculator) return;
      const rect = calculator.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) calculator.close();
    });
  }

  const mast = document.querySelector('.mast');
  let last = 0;
  function scrollHeader() {
    mast.classList.toggle('scrolled', scrollY > 12);
    if (Math.abs(scrollY - last) < 6) return;
    mast.classList.toggle('away', scrollY > 100 && scrollY > last);
    last = scrollY;
  }
  addEventListener('scroll', scrollHeader, {passive:true});
  scrollHeader();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('appearing');
        observer.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.lead,.pair figure,.close').forEach(el => observer.observe(el));
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label','Photo viewer');
  dialog.innerHTML = '<button aria-label="Close" autofocus>×</button><img alt=""><div><button aria-label="Previous photo">←</button><span aria-live="polite"></span><button aria-label="Next photo">→</button></div>';
  document.body.append(dialog);
  const [close, previous, next] = dialog.querySelectorAll('button');
  const photo = dialog.querySelector('img');
  let items, index;
  function show(offset) {
    index = (index + offset + items.length) % items.length;
    const item = items[index];
    photo.src = item.url;
    photo.alt = item.name;
    dialog.querySelector('span').textContent = (index+1) + ' / ' + items.length + '  ·  ' + item.name;
  }
  function openGallery(photos, start) {
    items = photos;
    index = start;
    show(0);
    dialog.showModal();
  }
  close.onclick = () => dialog.close();
  previous.onclick = () => show(-1);
  next.onclick = () => show(1);
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') show(-1);
    if (e.key === 'ArrowRight') show(1);
  };
  let x;
  photo.ontouchstart = e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; };
  photo.ontouchend = e => {
    const delta = e.changedTouches[0].clientX - x;
    if (x !== null && Math.abs(delta) > 50) show(delta < 0 ? 1 : -1);
    x = null;
  };
  const links = [...document.querySelectorAll('.plate')];
  links.forEach((link, i) => link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openGallery(links.map(a => ({
      url: page.dataset.theme === 'dark' && a.dataset.night || a.href,
      name: a.querySelector('img')?.alt || a.getAttribute('aria-label')
    })), i);
  });
  const scan = document.querySelector('#scan-xf');
  if (scan) {
    const expand = document.createElement('button');
    expand.className = 'expand';
    expand.textContent = 'Full screen ↗';
    scan.after(expand);
    expand.onclick = () => {
      const angles = [...document.querySelectorAll('.thumbs button')];
      openGallery(angles.map(b => ({url:b.dataset.original, name:b.getAttribute('aria-label')})),
        angles.findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    };
  }
  function restoreLink() {
    const id = location.hash.slice(1);
    if (!id) return;
    const alias = /^(paint|courtyard|studio|exterior)/.test(id) ? 'exterior' :
      /^(cabin|interior)/.test(id) ? 'interior' : id.startsWith('driving') ? 'driving' : 'care-overview';
    const target = document.getElementById(id);
    if (!target && document.body.classList.contains('book')) {
      document.getElementById(alias).scrollIntoView();
    }
  }
  restoreLink();
  addEventListener('hashchange', restoreLink);
})();
