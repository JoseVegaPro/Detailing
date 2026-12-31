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
    const ml = new Intl.NumberFormat('en', {maximumFractionDigits: 1});
    const calculator = mix.closest('dialog');
    const hint = calculator.querySelector('.mix-hint');
    const recipe = mix.querySelector('#mix-recipe');
    const recipeList = mix.querySelector('#mix-recipes');
    const modes = mix.querySelectorAll('.mix-mode button');
    const recipes = [...document.querySelectorAll('.mix-open[data-ratio]')].map(button => {
      const name = button.closest('.product').querySelector('p').textContent.trim();
      return {button, name, ...button.dataset};
    });
    let waterOnly = false, chosen; // no chosen recipe means a custom ratio
    // Whole mL can be measured by hand. Only small doses keep one decimal.
    const round = value => value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
    const amount = value => value < 0.05 ? '<0.1 mL' : ml.format(value) + ' mL';

    const scene = mix.querySelector('.pour-scene');
    const colors = {foam:'#ff579c','green-star':'#95ed3a',minerals:'#ff6544',rinseless:'#537aff',topper:'#fb427e',fabric:'#14edcc'};
    function replay() {
      const key = chosen?.button.closest('.product').dataset.product;
      const color = colors[key] || '#ba79ff';
      if (!bar.hidden) window.liquidView?.(scene,color,ratio.value);
    }
    scene.querySelector('button').onclick = replay;
    function updateMix() {
      const input = volume.valueAsNumber;
      const parts = ratio.valueAsNumber;
      mix.querySelector('#mix-label').textContent = waterOnly ? 'Water (mL)' : 'Finished mix (mL)';
      for (const button of modes) {
        button.setAttribute('aria-pressed', (button.value === 'water') === waterOnly);
      }
      for (const button of sizes) {
        button.setAttribute('aria-pressed', Number(button.value) === input);
      }
      const valid = volume.validity.valid && Number.isSafeInteger(input);
      bar.hidden = !valid || !ratio.validity.valid;
      scene.classList.toggle("invalid", bar.hidden);
      if (bar.hidden) {
        productLabel.textContent = waterLabel.textContent = '—';
        hint.textContent = valid ? 'Enter at least 0.01 parts water.' : 'Enter a positive whole number of mL.';
        return;
      }
      if (calculator.open) replay();
      const exact = input / (waterOnly ? parts : 1 + parts);
      const product = round(exact) || exact;
      const water = waterOnly ? input : input - round(exact);
      productLabel.textContent = amount(product);
      waterLabel.textContent = amount(water);
      bar.style.setProperty('--product', 100 / (1 + parts) + '%');
      hint.textContent = waterOnly
        ? `Finished mix ≈ ${amount(input + product)}. Allow room for the product.`
        : `Fill to ${amount(input)} in total, including the product.`;
    }
    function chooseRecipe(item) {
      waterOnly = false;
      volume.value = item.volume;
      ratio.value = item.ratio;
      showRecipe(recipes.find(entry =>
        entry.name === item.name && Number(entry.ratio) === Number(item.ratio)));
      updateMix();
    }

    // The preset picker: a button showing the current recipe, and a list of the others.
    function describe(button, item) {
      const picture = document.createElement('i'), text = document.createElement('span');
      const use = document.createElement('small'), parts = document.createElement('em');
      const [product, purpose] = item ? item.label.split(' · ') : ['Custom ratio', 'Type your own below'];
      if (item) {
        const photo = new Image();
        photo.src = item.button.closest('.product').querySelector('img').getAttribute('src');
        photo.alt = '';
        picture.append(photo);
        parts.textContent = `1:${Math.round(item.ratio)}`;
      } else picture.textContent = '1:?';
      picture.setAttribute('aria-hidden', 'true');
      use.textContent = purpose;
      text.append(product, use);
      button.replaceChildren(picture, text, parts);
    }
    function showRecipe(item) {
      chosen = item;
      describe(recipe, item);
      [...recipeList.children].forEach((row, index) => row.setAttribute('aria-pressed', recipes[index] === item));
    }
    function openList(open, refocus) {
      recipeList.hidden = !open;
      recipe.setAttribute('aria-expanded', open);
      if (open) {
        const row = recipeList.querySelector('[aria-pressed=true]');
        row.focus({preventScroll: true});
        recipeList.scrollTop = row.offsetTop - recipeList.clientHeight / 2 + row.offsetHeight / 2;
      } else if (refocus) recipe.focus();
    }
    for (const item of [...recipes, undefined]) {
      const row = document.createElement('button');
      row.type = 'button';
      describe(row, item);
      row.onclick = () => {
        openList(false, true);
        if (item) chooseRecipe(item);
        else {
          showRecipe();
          ratio.focus();
          replay();
        }
      };
      recipeList.append(row);
    }
    recipe.onclick = () => openList(recipeList.hidden);
    recipe.parentElement.addEventListener('keydown', event => {
      const step = {ArrowDown: 1, ArrowUp: -1}[event.key];
      if (event.key === 'Escape' && !recipeList.hidden) {
        event.preventDefault(); // close the list, not the calculator
        openList(false, true);
      } else if (event.key === 'Tab' && !recipeList.hidden) {
        // Not on focusout: Safari moves focus off a tapped row before its click arrives.
        openList(false, true);
      } else if (step) {
        event.preventDefault();
        if (recipeList.hidden) return openList(true);
        const rows = [...recipeList.children];
        rows[(rows.indexOf(document.activeElement) + step + rows.length) % rows.length].focus();
      }
    });
    calculator.addEventListener('pointerdown', event => {
      if (!recipe.parentElement.contains(event.target)) openList(false);
    });
    calculator.addEventListener('close', () => openList(false));
    for (const item of recipes) {
      item.button.hidden = false;
      item.button.addEventListener('click', () => {
        // Guided wash supplies the current step's values on click.
        chooseRecipe({...item, ...item.button.dataset});
        calculator.showModal();
        replay();
      });
    }
    for (const button of modes) {
      button.onclick = () => {
        waterOnly = button.value === 'water';
        updateMix();
      };
    }
    for (const button of sizes) {
      button.onclick = () => {
        volume.value = button.value;
        updateMix();
      };
    }
    volume.oninput = updateMix;
    ratio.oninput = () => {
      showRecipe();
      updateMix();
    };
    showRecipe(recipes.find(item => item.ratio === ratio.value));
    updateMix();
    const launch = document.querySelector('.calculator-launch');
    launch.hidden = false;
    launch.onclick = () => { calculator.showModal(); replay(); };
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
