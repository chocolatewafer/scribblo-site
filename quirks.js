// Scribblo landing page: the playful extras.
// Doodle anywhere on the first screen, drag the "who it's for" cards, tap the classroom cards for more,
// and the Organise section starts messy and tidies itself.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (a, b) => Math.round(a + Math.random() * (b - a));

  // No text highlighting and no right-click menu anywhere on the page
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('selectstart', e => e.preventDefault());
  document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  /* 1. Doodle anywhere on the first screen (mouse or pen; fingers still scroll) */
  const hero = $('#hello'), wall = $('#wall');
  if (hero && wall) {
    const ctx = wall.getContext('2d');
    let strokes = [], cur = null, dpr = 1;
    const inkNow = () => ($('.ink-chip.on') || {}).dataset?.ink || '#2563EB';
    const paint = s => {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.globalAlpha = s.hl ? 0.42 : 1;
      ctx.strokeStyle = s.hl ? '#F5D90A' : s.ink;
      ctx.lineWidth = (s.hl ? 22 : 4.5) * dpr;
      ctx.beginPath();
      const p = s.pts;
      ctx.moveTo(p[0].x * dpr, p[0].y * dpr);
      for (let i = 1; i < p.length - 1; i++) {
        ctx.quadraticCurveTo(p[i].x * dpr, p[i].y * dpr, (p[i].x + p[i + 1].x) / 2 * dpr, (p[i].y + p[i + 1].y) / 2 * dpr);
      }
      const l = p[p.length - 1];
      ctx.lineTo(l.x * dpr + 0.01, l.y * dpr);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    const redraw = () => {
      ctx.clearRect(0, 0, wall.width, wall.height);
      strokes.filter(s => s.hl).forEach(paint);
      strokes.filter(s => !s.hl).forEach(paint);
    };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      wall.width = Math.round(hero.clientWidth * dpr); wall.height = Math.round(hero.clientHeight * dpr);
      redraw();
    };
    new ResizeObserver(size).observe(hero);
    const at = e => { const r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    // only on the empty paper: not on words, buttons, links or the tablet (the tablet has its own pen)
    const blocked = t => t.closest('a, button, .stage, .stores');
    hero.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button > 0 || blocked(e.target)) return;
      hero.setPointerCapture(e.pointerId);
      const ink = inkNow();
      cur = { ink, hl: ink === 'hl', pts: [at(e)] };
      strokes.push(cur);
      hero.classList.add('doodling');
      e.preventDefault();
    });
    hero.addEventListener('pointermove', e => {
      if (!cur) return;
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      for (const ev of (evs.length ? evs : [e])) {
        const p = at(ev), l = cur.pts[cur.pts.length - 1];
        if (Math.hypot(p.x - l.x, p.y - l.y) > 1) cur.pts.push(p);
      }
      redraw();
    });
    const end = () => { if (!cur) return; cur = null; hero.classList.remove('doodling'); if (strokes.length > 120) strokes = strokes.slice(-120); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => hero.addEventListener(ev, end));
    const clear = $('#clearInk');
    if (clear) clear.addEventListener('click', () => { strokes = []; redraw(); });
  }

  /* 2. Drag the "who it's for" cards into your own order.
     The four spots are measured once when a card is picked up, and the drop spot is worked out from those fixed
     spots (not from whatever card happens to be under the pointer, which is mid-slide and would swap straight back). */
  const people = $('.people');
  if (people) {
    let drag = null;
    const cards = () => $$('.person', people);
    const slide = (el, from) => {
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left, dy = from.top - to.top;
      if (!dx && !dy) return;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 360, easing: 'cubic-bezier(.25,1.1,.4,1)' });
    };
    const follow = () => {
      const el = drag.el;
      el.style.translate = '0px 0px';
      const r = el.getBoundingClientRect();
      el.style.translate = `${drag.x - drag.ox - r.left}px ${drag.y - drag.oy - r.top}px`;
    };
    const begin = () => {
      drag.on = true;
      const box = people.getBoundingClientRect();
      // the fixed spots, relative to the card list so scrolling mid-drag doesn't matter
      drag.slots = cards().map(c => { const r = c.getBoundingClientRect(); return { l: r.left - box.left, t: r.top - box.top, r: r.right - box.left, b: r.bottom - box.top }; });
      drag.el.classList.add('dragging');
      people.classList.add('sorting');
      follow();
    };
    const spotUnder = () => {
      const box = people.getBoundingClientRect(), x = drag.x - box.left, y = drag.y - box.top;
      return drag.slots.findIndex(s => x >= s.l && x <= s.r && y >= s.t && y <= s.b);
    };
    people.addEventListener('pointerdown', e => {
      const el = e.target.closest('.person');
      if (!el || e.button > 0 || drag) return;
      const r = el.getBoundingClientRect();
      drag = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, on: false, touch: e.pointerType === 'touch' };
      // fingers: hold still for a moment to pick the card up, so a normal swipe still scrolls
      if (drag.touch) drag.timer = setTimeout(() => { if (drag && !drag.on) { begin(); if (navigator.vibrate) navigator.vibrate(12); } }, 280);
    });
    addEventListener('touchmove', e => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.on) {
        const moved = Math.hypot(drag.x - drag.sx, drag.y - drag.sy);
        if (drag.touch) { if (moved > 10) { clearTimeout(drag.timer); drag = null; } return; }
        if (moved < 6) return;
        begin();
      }
      const list = cards(), from = list.indexOf(drag.el), to = spotUnder();
      if (to >= 0 && to !== from) {
        const others = list.filter(c => c !== drag.el);
        const before = new Map(others.map(c => [c, c.getBoundingClientRect()]));   // where they are on screen right now, mid-slide included
        others.forEach(c => c.getAnimations().forEach(a => { if (a.effect && a.effect.getKeyframes().some(k => 'translate' in k)) a.cancel(); }));
        people.insertBefore(drag.el, others[to] || null);
        if (!reduce) others.forEach(c => slide(c, before.get(c)));
      }
      follow();
    });
    const drop = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      clearTimeout(drag.timer);
      const { el, on } = drag;
      drag = null;
      if (!on) return;
      const from = el.getBoundingClientRect();
      el.style.translate = '';
      el.classList.remove('dragging');
      people.classList.remove('sorting');
      if (!reduce) slide(el, from);
    };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    people.addEventListener('dragstart', e => e.preventDefault());
    addEventListener('resize', () => { if (drag) drop(); });
  }

  /* 3. Classroom cards: tap for another equation, graph, circuit or simulation */
  $$('.tile[data-names]').forEach(tile => {
    const vs = $$('.v', tile), names = tile.dataset.names.split('|');
    const body = $('.tile-body', tile);
    const cap = document.createElement('p');
    cap.className = 'v-cap';
    cap.innerHTML = `<span class="v-name">${names[0]}</span><span class="v-dots">${vs.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>`;
    body.appendChild(cap);
    const name = $('.v-name', cap), dots = $$('.v-dots i', cap);
    $$('.trace', tile).forEach(p => { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) { /* keep the default */ } });
    let i = 0;
    const next = () => {
      vs[i].classList.remove('on', 'replay');
      i = (i + 1) % vs.length;
      const v = vs[i];
      v.classList.add('on');
      v.classList.remove('replay'); void v.offsetWidth; v.classList.add('replay');
      name.textContent = names[i];
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    tile.addEventListener('click', next);
    tile.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
  });

  /* 4. Organise: starts messy, then tidies itself (and messes up again once you've scrolled away) */
  const org = $('#organise');
  if (org && !reduce) {
    const copy = $('.copy', org);
    const items = $$('.eyebrow, .big span, .lede, .facts li', copy);
    const messy = [
      '04 &mdash;&mdash; organise,,',
      'organiSED ,',
      'WITHOUT&nbsp;&nbsp; trying,,',
      'folders For every CLASS,, project , or part of life,,, each in its own Colour. reorder pages ,export the ones you need as a pdf,, and pick up on ANY device where you left off ,',
      'FOLDERS and colours,, with a Menu on everything',
      'pages panel :: insert,duplicate , reorder,, DELETE',
      'export to PDF ,, all pages Or just the ones you choose',
      'sync across your devices,, WHEN you sign in'
    ];
    const looks = ['m-mono r', 'm-hand', 'm-caps c', 'm-serif c', 'm-hand r', 'm-caps', 'm-mono c', 'm-serif r'];
    const neat = items.map(el => el.innerHTML);
    const tiles = $$('.folder, .nb', org);
    let state = 'neat', timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const mess = () => {
      timers.forEach(clearTimeout); timers = [];
      items.forEach((el, i) => {
        if (!messy[i]) return;
        el.innerHTML = messy[i];
        el.setAttribute('aria-hidden', 'true');
        el.classList.add('messy', ...looks[i].split(' '));
        el.style.setProperty('--mr', rnd(-4, 4) + 'deg');
        el.style.setProperty('--mx', rnd(-22, 22) + 'px');
      });
      tiles.forEach(t => { t.style.rotate = rnd(-16, 16) + 'deg'; t.style.translate = `${rnd(-26, 26)}px ${rnd(-18, 18)}px`; });
      state = 'messy';
    };
    const tidy = () => {
      state = 'tidying';
      items.forEach((el, i) => later(() => {
        el.innerHTML = neat[i];
        el.removeAttribute('aria-hidden');
        el.classList.remove('messy', 'm-mono', 'm-hand', 'm-caps', 'm-serif', 'c', 'r');
        el.classList.add('snap');
        later(() => el.classList.remove('snap'), 500);
      }, 300 + i * 260));
      tiles.forEach((t, i) => later(() => { t.style.rotate = ''; t.style.translate = ''; }, 500 + i * 200));
      later(() => { state = 'neat'; }, 300 + items.length * 260);
    };
    mess();
    new IntersectionObserver(([en]) => {
      if (en.intersectionRatio >= 0.45 && state === 'messy') { state = 'waiting'; later(tidy, 700); }
      else if (!en.isIntersecting && state !== 'messy') mess();
    }, { threshold: [0, 0.45] }).observe(copy);
  }
})();
