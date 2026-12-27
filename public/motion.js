(() => {
  const emailToggle = document.getElementById('email-toggle');
  const emailAddress = document.getElementById('email-address');
  if (emailToggle && emailAddress) {
    emailToggle.addEventListener('click', () => {
      emailAddress.hidden = !emailAddress.hidden;
      emailToggle.setAttribute('aria-expanded', String(!emailAddress.hidden));
    });
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nav = [...document.querySelectorAll('nav a[href^="#"]')];
  const destinations = nav.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  // Continuous decks: compact offsets, fitted at each viewport size.
  // Do not pin a card taller than its available viewport; it remains readable.
  const decks = [...document.querySelectorAll('.continuous-stack')].map(stack => [...stack.querySelectorAll('.stack-card')]);
  const deck = decks.flat();
  const fitDeck = () => {
    const header = document.querySelector('.header')?.getBoundingClientRect().height || 72;
    const step = innerWidth <= 620 ? 4 : 6;
    decks.forEach(cards => cards.forEach((panel,index) => {
      const base = Math.ceil(header) + 12;
      const height = panel.getBoundingClientRect().height;
      const offset = Math.min(index * step, Math.max(0, innerHeight - height - base - 18));
      panel.style.setProperty('--pin-top', (base + offset) + 'px');
      panel.dataset.oversize = String(height > innerHeight - base - 18);
    }));
  };
  fitDeck();
  if ('ResizeObserver' in window) {
    const fitObserver = new ResizeObserver(fitDeck);
    deck.forEach(panel => fitObserver.observe(panel));
    const header = document.querySelector('.header');
    if (header) fitObserver.observe(header);
  }
  window.addEventListener('resize', fitDeck, {passive:true});
  let frame = 0;
  const draw = () => {
    frame = 0;
    const viewport = innerHeight;
    const reference = (document.querySelector('.header')?.getBoundingClientRect().height || 72) + Math.min(160, viewport * .18);
    let active = destinations[0];
    for (const section of destinations) if (section.getBoundingClientRect().top <= reference) active = section;
    nav.forEach(link => {
      if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (reduce.matches) { deck.forEach(panel => {panel.style.setProperty('--stack-cover','0');panel.style.setProperty('--stack-text-opacity','1');}); return; }
    for (const panels of decks) {
      let current = null;
      for (const panel of panels) {
        const box = panel.getBoundingClientRect();
        const top = parseFloat(getComputedStyle(panel).top) || 0;
        const start = viewport * .85;
        const arrival = Math.max(top + 40, viewport * .32);
        const progress = Math.max(0, Math.min(1, (start - box.top) / Math.max(1,start-arrival)));
        panel.style.setProperty('--media-scale', (1.055 - .055 * progress).toFixed(4));
        if (box.top <= arrival && box.bottom > top) current = panel;
      }
      // Scroll-coupled crossfade: the incoming card rises over the active card,
      // while its exposed background gradually becomes black. Older cards stay
      // black until the user scrolls back, with no abrupt content disappearance.
      const bounds = panels.map(panel => panel.getBoundingClientRect());
      let nextTop = Infinity;
      for (let index = panels.length - 1; index >= 0; index--) {
        const panel = panels[index], box = bounds[index];
        const overlap = Math.max(0, box.bottom - nextTop);
        // Fade the outgoing content through most of the incoming slide,
        // independent of the next card's height. Each deck has its own bounds.
        const pinned = getComputedStyle(panel).position === 'sticky';
        const fade = pinned ? Math.min(1, overlap / Math.max(100, box.height * .72)) : 0;
        const ease = fade * fade * (3 - 2 * fade);
        panel.style.setProperty('--stack-cover', ease.toFixed(3));
        const textFade = pinned ? Math.min(1, overlap / Math.max(100, box.height * .55)) : 0;
        panel.style.setProperty('--stack-text-opacity', (1-textFade*textFade*(3-2*textFade)).toFixed(3));
        panel.classList.toggle('is-current', panel === current);
        nextTop = Math.min(nextTop, box.top);
      }
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  // Navigation tabs are direct, native in-page jumps rather than a long animated trip.
  nav.forEach(link => link.addEventListener('click', event => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    const header = document.querySelector('.header')?.getBoundingClientRect().height || 72;
    const y = target.id === 'top' ? 0 : Math.max(0, target.getBoundingClientRect().top + scrollY - header - 6);
    window.scrollTo({top:y,behavior:'instant'});
    schedule();
  }));
  reduce.addEventListener?.('change', schedule);
  const gallery = document.querySelector('.gallery-marquee-section');
  const pause = gallery?.querySelector('.gallery-pause');
  const track = gallery?.querySelector('.gallery-track');
  const firstRow = gallery?.querySelector('.gallery-row');
  if (track && firstRow) {
    const fitGallerySpeed = () => {
      const width = firstRow.getBoundingClientRect().width;
      if (width > 0) track.style.setProperty('--gallery-duration', Math.max(38, width / 50) + 's');
    };
    fitGallerySpeed();
    if ('ResizeObserver' in window) new ResizeObserver(fitGallerySpeed).observe(firstRow);
    else window.addEventListener('resize', fitGallerySpeed, {passive:true});
  }
  if (gallery && pause) {
    pause.addEventListener('click', () => {
      const paused = gallery.classList.toggle('gallery-paused');
      pause.setAttribute('aria-pressed', String(paused));
      pause.textContent = paused ? 'Play gallery' : 'Pause gallery';
    });
  }
  schedule();
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.home-about-photo, .other-apps .app-card, .timeline article, .gallery-grid figure');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:0.08});
  targets.forEach((el,index) => {
    el.dataset.reveal = '';
    el.style.setProperty('--reveal-delay', ((index % 3) * 90) + 'ms');
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('revealed');
    else observer.observe(el);
  });
  document.documentElement.classList.add('motion-enabled');
  window.addEventListener('focusin', e => e.target.closest('[data-reveal]')?.classList.add('revealed'));
})();
