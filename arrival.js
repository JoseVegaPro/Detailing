/* ---------- headlight reveal ---------- */
function startHeadlightReveal(hero, loadImage) {
  const root = document.documentElement;
  if (!root.hasAttribute('data-arrival')) return;
  const atEntrance = root.dataset.arrival === 'headlight';
  const arrival = document.querySelector('.arrival');
  const mask = arrival.querySelector('.arrival-mask');
  const quote = atEntrance ? arrival.querySelector('.build-quote') : null;
  const skip = arrival.querySelector('.arrival-skip');
  const animation = window.gsap;
  let timeline;

  function endArrival() {
    clearTimeout(deadline);
    timeline?.kill();
    delete root.dataset.arrival;
    if (document.activeElement === skip && atEntrance) {
      (document.querySelector('.wash-hero-cta') || document.querySelector('main')).focus({ preventScroll: true });
    }
  }

  function headlightPosition() {
    const image = hero.querySelector('img:not(.out)');
    const box = hero.getBoundingClientRect();
    const [alignX, alignY] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
    const scale = Math.max(box.width / 1920, box.height / 1080);
    const x = box.left + (box.width - 1920 * scale) * alignX / 100 + (Number(hero.dataset.headlightX) || 1042) * scale;
    const y = box.top + (box.height - 1080 * scale) * alignY / 100 + 508 * scale;
    return { x, y };
  }

  const deadline = setTimeout(endArrival, quote ? 10000 : 2200);
  skip.hidden = false;
  skip.addEventListener('click', endArrival);
  if (!animation) {
    endArrival();
  } else {
    timeline = animation.timeline({ paused: true, onComplete: endArrival });
    if (quote) {
      const line = quote.querySelector('blockquote');
      const fullText = document.createElement('span');
      fullText.className = 'visually-hidden';
      fullText.textContent = line.textContent;
      const letters = [...fullText.textContent].map((character) => {
        const letter = document.createElement('span');
        letter.setAttribute('aria-hidden', 'true');
        letter.textContent = character;
        return letter;
      });
      line.replaceChildren(fullText, ...letters);
      const credit = quote.querySelector('figcaption');
      animation.set([...letters, credit], { opacity: 0 });
      timeline
        .set(letters, { opacity: 1, stagger: .035 })
        .to(credit, { opacity: 1, duration: .35 })
        .to(quote, { autoAlpha: 0, duration: .65, ease: 'power1.inOut' }, '+=3')
        .set(mask, { '--reveal-radius': '-3px' }, '+=0.45');
    }

    loadImage().then(() => {
      if (!root.hasAttribute('data-arrival')) return;
      const { x, y } = headlightPosition();
      if (root.dataset.arrival !== 'headlight' || y < 64 || y > innerHeight) {
        timeline.to(mask, { opacity: 0, duration: .28, ease: 'power1.out' }).play();
        return;
      }

      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      animation.set(mask, { '--reveal-x': `${x}px`, '--reveal-y': `${y}px` });
      timeline
        .to(mask, { '--reveal-radius': `${Math.min(38, innerWidth * .075)}px`, duration: .36, ease: 'power2.out' })
        .to(mask, { '--reveal-radius': `${Math.ceil(radius) + 4}px`, duration: .9, ease: 'power3.inOut' }, '+=0.1')
        .to(skip, { opacity: 0, duration: .24 }, '-=.24')
        .play();
    });
  }
}
