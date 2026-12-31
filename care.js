(() => {
  const $ = selector => document.querySelector(selector);
  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  const floating = $('.float-mix');
  floating.onclick = () => $('.calculator-launch').click();
  // Not needed beside the main calculator button, and it would cover the footer links.
  const covered = new Set();
  const watch = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) covered[isIntersecting ? 'add' : 'delete'](target);
    floating.hidden = covered.size > 0;
  });
  watch.observe($('.calculator-launch'));
  watch.observe($('.end'));

  const instructions = {
    foam: 'Foam the exterior and rinse before it dries. For contact washing, use the bucket mix with a mitt, then rinse thoroughly.',
    'green-star': 'Spray cool surfaces. Let it work briefly, then pressure rinse thoroughly before it dries.',
    minerals: 'Remove loose dirt first. Wash the wet surface with the diluted shampoo and rinse thoroughly before it dries.',
    iron: 'Spray on cool surfaces. Watch for the colour change and rinse thoroughly before it dries.',
    rinseless: 'Use on light dust. Wipe one panel at a time with a soaked mitt, then towel dry. No final rinse. As a quick detailer or window cleaner, mist lightly and wipe with a clean microfiber towel.',
    topper: 'Apply to clean, wet paint. Let it work briefly, rinse well and dry. Adjust for cannon dilution. Mix only for this wash.',
    ceramic: 'Use the coating instructions for surface preparation, application, flash time and curing before water exposure.',
    leather: 'Clean with the kit cleaner. Let the upholstery dry before applying the protector. Follow the kit timing for each step.',
    fabric: 'Apply to a cloth and gently work the surface. Lift residue with a damp cloth and blot dry. Avoid screens.'
  };
  const products = [...document.querySelectorAll('.products [data-product]')];
  for (const card of products) {
    const key = card.dataset.product;
    const tip = instructions[key];
    const details = element('details', '');
    details.append(element('summary', 'How to use'), element('div', tip));
    card.append(details);
  }
})();
