/* ==========================================================================
   Rabanales Construction — main.js
   Vanilla JS, no dependencies.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  /* ------------------------------------------------------------------------
     Loader — progress follows real page load (fonts + images), with a
     minimum on-screen time so the blade animation can read. Shows in full
     once per session; return visits within the session get a quick version.
     ------------------------------------------------------------------------ */
  const loader = $('#loader');
  const bar = $('#loaderBar');

  const startSite = () => body.classList.add('is-ready');

  if (!loader || reduceMotion) {
    if (loader) loader.classList.add('is-gone');
    startSite();
  } else {
    body.classList.add('is-loading');
    let seen = false;
    try { seen = sessionStorage.getItem('rab-loaded') === '1'; } catch { /* storage blocked */ }
    const minTime = seen ? 700 : 2200;
    const t0 = performance.now();
    let target = 0.15;   // creeps toward real progress
    let shown = 0;
    let loaded = false;

    // Track images + fonts for an honest progress value
    const imgs = $$('img').filter(i => !i.loading || i.loading !== 'lazy');
    let done = 0;
    const total = imgs.length + 1;
    const tick = () => { done++; target = Math.max(target, done / total); };
    imgs.forEach(img => (img.complete ? tick() : (img.addEventListener('load', tick, { once: true }), img.addEventListener('error', tick, { once: true }))));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(tick);
    window.addEventListener('load', () => { loaded = true; }, { once: true });

    const frame = (now) => {
      const elapsed = now - t0;
      const timeCap = Math.min(1, elapsed / minTime);   // never faster than minTime
      const goal = loaded ? 1 : Math.min(target, 0.92);
      shown += (Math.min(goal, timeCap) - shown) * 0.08;
      if (loaded && timeCap >= 1 && shown > 0.995) shown = 1;

      bar.style.setProperty('--progress', shown.toFixed(3));
      if (shown > 0.85) loader.classList.add('is-fast');

      if (shown < 1) return requestAnimationFrame(frame);

      // Finish: hold a beat, lift the curtain, start the hero intro
      setTimeout(() => {
        loader.classList.add('is-done');
        body.classList.remove('is-loading');
        setTimeout(startSite, 350);
        setTimeout(() => loader.classList.add('is-gone'), 1200);
        try { sessionStorage.setItem('rab-loaded', '1'); } catch { /* storage blocked */ }
      }, 250);
    };
    requestAnimationFrame(frame);

    // Safety net — never trap a visitor behind the loader
    setTimeout(() => { loaded = true; }, 6000);
  }

  /* ------------------------------------------------------------------------
     Header — border on scroll, hide on scroll down / show on scroll up
     ------------------------------------------------------------------------ */
  const header = $('#header');
  let lastY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    const menuOpen = toggle && toggle.getAttribute('aria-expanded') === 'true';
    header.classList.toggle('is-hidden', !menuOpen && y > 400 && y > lastY);
    lastY = y;

    // Gentle hero image parallax
    if (!reduceMotion && heroImg) {
      const r = heroImg.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        heroImg.style.setProperty('--parallax', `${Math.round(r.top * -0.08)}px`);
      }
    }

    // Hero saw blade spins with scroll
    if (!reduceMotion && badge) {
      badge.style.setProperty('--badge-r', `${(y * 0.6).toFixed(1)}deg`);
    }
    ticking = false;
  };

  const heroImg = $('[data-parallax]');
  const badge = $('.badge');
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  const toggle = $('.nav__toggle');
  const menu = $('#mobileMenu');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    header?.classList.toggle('is-open', open);
    body.classList.toggle('menu-open', open);
  };

  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 960px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  /* ------------------------------------------------------------------------
     Scroll reveals — staggered within each group
     ------------------------------------------------------------------------ */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    // Stagger siblings that share a parent (e.g. service cards, steps)
    const groups = new Map();
    reveals.forEach(el => {
      const p = el.parentElement;
      groups.set(p, (groups.get(p) || 0) + 1);
      el.style.setProperty('--delay', `${((groups.get(p) - 1) % 3) * 0.08}s`);
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* ------------------------------------------------------------------------
     Process pathway — line fills with scroll, blade rides the tip,
     each step lights up as the blade reaches its node
     ------------------------------------------------------------------------ */
  const steps = $('#steps');
  if (steps) {
    const items = $$('.steps__list > li', steps);
    const nodes = items.map(li => $('.steps__node', li));
    let startY = 0, endY = 0, nodeYs = [], ticking = false;

    const measure = () => {
      // Walk offsetTop up to .steps — ignores the reveal transforms, so it's exact mid-animation
      const yIn = (el) => { let y = 0; for (let e = el; e && e !== steps; e = e.offsetParent) y += e.offsetTop; return y; };
      nodeYs = nodes.map(n => yIn(n) + n.offsetHeight / 2);
      startY = nodeYs[0];
      endY = nodeYs[nodeYs.length - 1];
      steps.style.setProperty('--path-top', `${startY}px`);
      steps.style.setProperty('--path-h', `${endY - startY}px`);
    };

    const update = () => {
      ticking = false;
      const anchor = window.innerHeight * 0.55 - steps.getBoundingClientRect().top;
      const len = endY - startY || 1;
      const p = Math.min(1, Math.max(0, (anchor - startY) / len));
      steps.style.setProperty('--path', p.toFixed(4));
      steps.style.setProperty('--blade-y', `${(p * len).toFixed(1)}px`);
      steps.style.setProperty('--blade-r', `${(p * 900).toFixed(1)}deg`);
      steps.classList.toggle('is-complete', p >= 1);
      items.forEach((li, i) => li.classList.toggle('is-active', anchor >= nodeYs[i] - 1));
    };

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    const refresh = () => { measure(); update(); };

    refresh();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('load', refresh, { once: true });
    if (document.fonts) document.fonts.ready.then(refresh);
  }

  /* ------------------------------------------------------------------------
     Before / After comparison
     ------------------------------------------------------------------------ */
  const compare = $('#compare');
  if (compare) {
    const range = $('#compareRange');
    const before = $('#compareBefore');
    const after = $('#compareAfter');
    const caption = $('#compareCaption');
    const meta = $('#compareMeta');

    const setPos = (v) => {
      compare.style.setProperty('--pos', `${v}%`);
      range.value = v;
    };

    range.addEventListener('input', () => setPos(range.value));

    // Pointer drag (smoother than the native range on touch)
    const fromEvent = (e) => {
      const r = compare.getBoundingClientRect();
      return Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    };
    compare.addEventListener('pointerdown', (e) => {
      compare.classList.add('is-dragging');
      compare.setPointerCapture(e.pointerId);
      setPos(fromEvent(e));
    });
    compare.addEventListener('pointermove', (e) => {
      if (compare.classList.contains('is-dragging')) setPos(fromEvent(e));
    });
    ['pointerup', 'pointercancel'].forEach(t => compare.addEventListener(t, () => compare.classList.remove('is-dragging')));

    // Intro sweep the first time it scrolls into view — shows it's draggable
    if (!reduceMotion && 'IntersectionObserver' in window) {
      const sweep = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        sweep.disconnect();
        const keys = [50, 22, 78, 50];
        let i = 0;
        compare.querySelector('.compare__before').style.transition = 'clip-path .9s cubic-bezier(.76,0,.24,1)';
        compare.querySelector('.compare__handle').style.transition = 'left .9s cubic-bezier(.76,0,.24,1)';
        const step = () => {
          if (compare.classList.contains('is-dragging') || i >= keys.length) {
            compare.querySelector('.compare__before').style.transition = '';
            compare.querySelector('.compare__handle').style.transition = '';
            return;
          }
          setPos(keys[i++]);
          setTimeout(step, 900);
        };
        setTimeout(step, 500);
      }, { threshold: 0.5 });
      sweep.observe(compare);
    }

    // Project tabs
    const tabs = $$('.tab');
    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        if (tab.getAttribute('aria-selected') === 'true') return;
        tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
        compare.classList.add('is-swapping');
        setTimeout(() => {
          const label = tab.dataset.label;
          before.src = tab.dataset.before;
          after.src = tab.dataset.after;
          before.alt = `Before: ${label}`;
          after.alt = `After: ${label}`;
          caption.textContent = `${label} · ${tab.dataset.scope}`;
          meta.textContent = tab.dataset.meta;
          setPos(50);
          compare.classList.remove('is-swapping');
        }, 300);
      });
      // Arrow-key navigation between tabs
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Service cards pre-select the matching project type in the quote form
     ------------------------------------------------------------------------ */
  $$('[data-quote-type]').forEach(card => {
    card.addEventListener('click', () => {
      const radio = $(`.pills input[value="${card.dataset.quoteType}"]`);
      if (radio) radio.checked = true;
    });
  });

  /* ------------------------------------------------------------------------
     Quote form — light validation + async submit.
     Set the form's action to your endpoint (Formspree, Netlify, PHP, etc.).
     ------------------------------------------------------------------------ */
  const form = $('#quoteForm');
  const note = $('#formNote');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const required = $$('[required]', form);
      let ok = true;
      required.forEach(f => {
        const bad = !f.value.trim();
        f.setAttribute('aria-invalid', String(bad));
        if (bad) ok = false;
      });
      note.classList.remove('is-success', 'is-error');
      if (!ok) {
        note.textContent = 'Please add your name and phone number.';
        note.classList.add('is-error');
        required.find(f => f.getAttribute('aria-invalid') === 'true').focus();
        return;
      }

      const action = form.getAttribute('action');
      if (!action || action.startsWith('[')) {
        note.textContent = 'Form endpoint not set yet — add it to the form’s action attribute.';
        note.classList.add('is-error');
        return;
      }

      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      note.textContent = 'Sending…';
      try {
        const res = await fetch(action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        note.textContent = 'Thanks! We’ll call you within one business day.';
        note.classList.add('is-success');
      } catch {
        note.textContent = 'Something went wrong. Please call us instead.';
        note.classList.add('is-error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Testimonial slider — one review centred at a time. Without JS the
     reviews simply stack.
     ------------------------------------------------------------------------ */
  const slider = $('[data-slider]');
  if (slider) {
    const track = $('.review__list', slider);
    const slides = $$('.review__item', slider);
    const dots = $$('[data-dot]', slider);
    const viewport = $('.review__viewport', slider);
    let current = 0;

    // Viewport follows the height of the slide currently in view.
    const fit = () => {
      viewport.style.height = `${slides[current].offsetHeight}px`;
    };

    const go = (n) => {
      current = (n + slides.length) % slides.length;
      track.style.transform = `translateX(${-current * 100}%)`;
      fit();
      slides.forEach((el, k) => el.setAttribute('aria-hidden', String(k !== current)));
      dots.forEach((el, k) => el.setAttribute('aria-current', String(k === current)));
    };

    $('[data-prev]', slider).addEventListener('click', () => go(current - 1));
    $('[data-next]', slider).addEventListener('click', () => go(current + 1));
    dots.forEach((dot) => dot.addEventListener('click', () => go(Number(dot.dataset.dot))));
    go(0);
    window.addEventListener('resize', fit);
  }

  /* ------------------------------------------------------------------------ */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
