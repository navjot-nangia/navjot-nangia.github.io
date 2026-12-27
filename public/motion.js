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
  const rail = gallery?.querySelector('.gallery-marquee');
  const track = gallery?.querySelector('.gallery-track');
  const firstRow = gallery?.querySelector('.gallery-row');
  const pause = gallery?.querySelector('.gallery-pause');
  if (rail && track && firstRow) {
    // Use one continuous position for both autoplay and direct manipulation.
    // The two identical rows make wrapping imperceptible in either direction.
    let width = 0, position = 0, previousTime = 0, holdUntil = 0;
    let drag = null, hovered = false, inView = true;
    const wrap = value => width ? ((value % width) + width) % width : 0;
    const render = () => {
      if (reduce.matches) return;
      track.style.transform = 'translate3d(' + (-position) + 'px,0,0)';
    };
    const measure = () => {
      const next = firstRow.getBoundingClientRect().width;
      if (next > 0) {
        position = width ? wrap(position) / width * next : 0;
        width = next;
        render();
      }
    };
    const moveBy = amount => {
      if (reduce.matches) rail.scrollLeft += amount;
      else { position = wrap(position + amount); render(); }
      holdUntil = performance.now() + 2300;
    };
    const tick = time => {
      const delta = previousTime ? Math.min(50, time - previousTime) : 0;
      previousTime = time;
      if (!reduce.matches && width > 0 && !drag && !hovered &&
          !rail.matches(':focus-visible') && !gallery.classList.contains('gallery-paused') &&
          inView && !document.hidden && time >= holdUntil) {
        position = wrap(position + delta * Math.min(50, width / 38) / 1000);
        render();
      }
      requestAnimationFrame(tick);
    };
    rail.classList.add('gallery-interactive');
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(firstRow);
    else window.addEventListener('resize', measure, {passive:true});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { inView = entries[0].isIntersecting; }, {rootMargin:'40px'}).observe(rail);
    }
    rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovered = true; });
    rail.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hovered = false; });
    rail.addEventListener('pointerdown', e => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, lastX:e.clientX, active:false};
      holdUntil = performance.now() + 2300;
      try { rail.setPointerCapture(e.pointerId); } catch (_) {}
    });
    rail.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) return;
        if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
        drag.active = true;
        rail.classList.add('gallery-dragging');
      }
      moveBy(drag.lastX - e.clientX);
      drag.lastX = e.clientX;
      if (e.cancelable) e.preventDefault();
    });
    const release = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      rail.classList.remove('gallery-dragging');
      holdUntil = performance.now() + 2300;
      try { if (rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    rail.addEventListener('pointerup', release);
    rail.addEventListener('pointercancel', release);
    rail.addEventListener('lostpointercapture', release);
    rail.addEventListener('dragstart', e => e.preventDefault());
    rail.addEventListener('wheel', e => {
      const delta = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (!delta || (!e.shiftKey && Math.abs(delta) <= Math.abs(e.deltaY))) return;
      const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rail.clientWidth : 1;
      e.preventDefault();
      moveBy(delta * factor);
    }, {passive:false});
    rail.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      moveBy((e.key === 'ArrowRight' ? 1 : -1) * Math.max(100, rail.clientWidth * .45));
    });
    reduce.addEventListener?.('change', () => {
      if (reduce.matches) {
        track.style.transform = '';
        rail.scrollLeft = position;
      } else {
        position = wrap(rail.scrollLeft);
        rail.scrollLeft = 0;
        render();
      }
    });
    requestAnimationFrame(tick);
    if (pause) pause.addEventListener('click', () => {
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
