(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;
  const panels = [...document.querySelectorAll('.stack-card')];
  if (panels.length) {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const viewport = innerHeight;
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
      panels.forEach(panel => panel.classList.toggle('is-current', panel === current));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule, {passive:true});
    schedule();
  }
  if (!('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.home-software a, .home-about-photo, .project-grid .project, .software-list .app-card');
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
    el.style.setProperty('--reveal-delay', ((index % 3) * 115) + 'ms');
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('revealed');
    else observer.observe(el);
  });
  document.documentElement.classList.add('motion-enabled');
  window.addEventListener('focusin', e => e.target.closest('[data-reveal]')?.classList.add('revealed'));
})();
