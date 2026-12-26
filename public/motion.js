(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.home-card, .home-software a, .home-about-photo');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:0.08});
  targets.forEach(el => {
    el.dataset.reveal = '';
    const bounds = el.getBoundingClientRect();
    if (bounds.top < innerHeight) el.classList.add('revealed');
    else observer.observe(el);
  });
  document.documentElement.classList.add('motion-enabled');
  // Keep all content accessible when a visitor navigates to an anchored item.
  window.addEventListener('focusin', e => e.target.closest('[data-reveal]')?.classList.add('revealed'));
})();
