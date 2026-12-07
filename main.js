// Scribblo landing page: loader, menu, colour panels, Coppi, reveals, tool demos and the try-it pen.
(() => {
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Loader: the ink line writes the logo (about 1 s), then the sheet tears away.
  const done = () => body.classList.add('ready');
  const fontWait = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.all([fontWait, new Promise(r => setTimeout(r, reduce ? 0 : 1250))]).then(done);
  setTimeout(done, 2600); // never hold the page longer than this

  // Menu
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = open => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = !open;
    $('main').inert = open;
    if (open) { menu.hidden = false; requestAnimationFrame(() => $('a', menu).focus({ preventScroll: true })); }
    else setTimeout(() => { if (!body.classList.contains('menu-open')) menu.hidden = true; }, 700);
  };
  menu.inert = true;
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) { setMenu(false); burger.focus({ preventScroll: true }); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });

  // Stroke lengths for the drawing animations
  const setLen = root => $$('.draw, .dd, .trace, .wobble', root).forEach(p => {
    try { const l = p.getTotalLength(); if (l > 0) p.style.setProperty('--len', Math.ceil(l) + 2); } catch (_) {}
  });
  setLen(document);

  // Store buttons are placeholders until the links are added (data-href).
  const toast = $('#toast');
  let toastTimer;
  const say = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); };
  $$('.store').forEach(a => {
    if (a.dataset.href) { a.href = a.dataset.href; a.removeAttribute('aria-disabled'); return; }
    a.addEventListener('click', e => { e.preventDefault(); say('Coming soon. Coppi is putting the finishing touches on it.'); });
  });

  // Coppi (poses made in Google Flow): hops to a new pose in each section, says a line, dances when tapped.
  const dock = $('#coppiDock'), bubble = $('#bubble'), coppi = $('#coppi');
  const poses = Object.fromEntries($$('.pose', dock).map(p => [p.dataset.pose, p]));
  let bubbleTimer, poseNow = '', target = '', danceTimer = 0, hopTimer = 0, hopEnd = 0, danceEnd = 0, danceStart = 0;
  const showPose = name => {
    if (name === poseNow || !poses[name]) return;
    Object.values(poses).forEach(p => p.classList.toggle('on', p.dataset.pose === name));
    poseNow = name;
  };
  const hopTo = name => {
    if (name === target) return;
    target = name;
    clearTimeout(hopTimer); clearTimeout(hopEnd);
    if (reduce || !poseNow) { showPose(name); return; }
    coppi.classList.remove('hop'); void coppi.offsetWidth; coppi.classList.add('hop');
    hopTimer = setTimeout(() => { if (!danceTimer) showPose(name); }, 190);   // swap at the top of the leap
    hopEnd = setTimeout(() => coppi.classList.remove('hop'), 640);
  };
  const dance = (ms) => {
    clearInterval(danceTimer); clearTimeout(danceEnd); clearTimeout(hopTimer);
    if (reduce) { showPose('groove'); target = 'groove'; return; }
    const steps = ['jump', 'groove', 'wave', 'groove'];
    let k = 0;
    coppi.classList.add('dancing'); coppi.setAttribute('aria-pressed', 'true');
    danceTimer = setInterval(() => showPose(steps[k++ % steps.length]), 360);
    if (ms) danceEnd = setTimeout(stopDance, ms);
  };
  const stopDance = () => { clearInterval(danceTimer); clearTimeout(danceEnd); danceTimer = 0; coppi.classList.remove('dancing'); coppi.setAttribute('aria-pressed', 'false'); if (current) { target = current.dataset.pose === 'dance' ? 'groove' : current.dataset.pose; showPose(target); } };
  const coppiFor = el => {
    dock.classList.toggle('on-dark', el.dataset.bg === '#141414');
    const pose = el.dataset.pose || 'wave';
    clearTimeout(danceStart);
    if (pose === 'dance') { hopTo('jump'); danceStart = setTimeout(() => current === el && dance(), 650); }
    else { if (danceTimer) stopDance(); hopTo(pose); }
    bubble.innerHTML = el.dataset.say || '';
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 3800);
  };
  coppi.addEventListener('click', () => {
    if (danceTimer) { stopDance(); return; }
    dance(2900);
    bubble.innerHTML = ['Wheee!', 'Ink-credible!', 'Again? Okay!', 'Dance break!'][Math.floor(Math.random() * 4)];
    bubble.classList.add('show'); clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2400);
  });
  // Coppi leans into fast scrolling
  let lastY = scrollY, lean = 0, leanRaf = 0;
  addEventListener('scroll', () => {
    if (reduce) return;
    lean = Math.max(-14, Math.min(14, (scrollY - lastY) * 0.6)); lastY = scrollY;
    if (!leanRaf) leanRaf = requestAnimationFrame(function tick() {
      lean *= 0.86;
      dock.style.transform = `rotate(${lean.toFixed(2)}deg) translateY(${(-Math.abs(lean) * 0.8).toFixed(1)}px)`;
      leanRaf = Math.abs(lean) > 0.2 ? requestAnimationFrame(tick) : (dock.style.transform = '', 0);
    });
  }, { passive: true });

  // Panel colours follow the panel in the middle of the screen
  const panels = $$('.panel'), dots = $$('.dots a');
  const meta = $('meta[name="theme-color"]');
  let current;
  const paint = el => {
    if (el === current) return;
    current = el;
    body.style.backgroundColor = el.dataset.bg;
    body.style.color = el.dataset.fg;
    meta.setAttribute('content', el.dataset.bg);
    dots.forEach(d => d.classList.toggle('on', d.dataset.for === el.id));
    coppiFor(el);
  };
  paint(panels[0]);
  bubble.classList.remove('show');
  clearTimeout(bubbleTimer);
  setTimeout(() => {
    if (current !== panels[0]) return;
    bubble.classList.add('show');
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 6000);
  }, reduce ? 0 : 3200);
  const panelWatch = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) paint(en.target); });
  }, { rootMargin: '-49% 0px -50% 0px' });
  panels.forEach(p => panelWatch.observe(p));

  // the pencil at the bottom rises when it comes into view
  const pencil = $('.pencil');
  if (pencil) new IntersectionObserver(([en]) => { if (en.isIntersecting) pencil.classList.add('in'); }, { threshold: 0.05 }).observe(pencil);

  // Reveals
  const revealWatch = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      revealWatch.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  $$('.reveal').forEach(el => revealWatch.observe(el));

  // Writing tools demo: tabs, auto-cycling while the section is on screen
  const demo = $('#demo'), demoLabel = $('#demoLabel'), tabs = $$('.tab');
  let demoTimer = null, demoIdx = 0;
  const showDemo = (i, user) => {
    demoIdx = i;
    const t = tabs[i];
    tabs.forEach(x => { const on = x === t; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    demo.dataset.demo = t.dataset.demo;
    setLen(demo);
    demoLabel.textContent = t.textContent;
    demo.classList.remove('play'); void demo.offsetWidth; demo.classList.add('play');
    if (user) stopCycle();
  };
  // Turning the page: the top sheet lifts away around its left edge and the next tool is on the page beneath.
  let turnTok = 0;
  const turn = (i, user) => {
    if (reduce || !demo.animate || !demo.classList.contains('play')) return showDemo(i, user);
    if (demo.classList.contains('turning')) return;
    demo.classList.add('turning');
    const tok = turnTok;
    const out = demo.animate([
      { transform: 'rotate(1.5deg) perspective(1600px) rotateY(0deg)', opacity: 1 },
      { transform: 'rotate(1.5deg) perspective(1600px) rotateY(-100deg)', opacity: 0.2 }
    ], { duration: 460, easing: 'cubic-bezier(.45,0,.7,.4)' });
    out.onfinish = () => {
      if (tok === turnTok) showDemo(i, user);
      demo.animate([{ opacity: 0, transform: 'rotate(1.5deg) scale(.985)' }, { opacity: 1, transform: 'rotate(1.5deg)' }], { duration: 240, easing: 'ease-out' })
        .onfinish = () => demo.classList.remove('turning');
    };
  };
  demo.addEventListener('click', () => turn((demoIdx + 1) % tabs.length, true));
  const startCycle = () => { if (reduce || demoTimer) return; demoTimer = setInterval(() => turn((demoIdx + 1) % tabs.length), 3600); };
  const stopCycle = () => { clearInterval(demoTimer); demoTimer = null; };
  tabs.forEach((t, i) => t.addEventListener('click', () => { turnTok++; showDemo(i, true); }));
  const tabBox = $('.tabs');
  ['pointerenter', 'focusin'].forEach(ev => tabBox.addEventListener(ev, stopCycle));
  demo.addEventListener('pointerenter', stopCycle);
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { if (!demo.classList.contains('play')) showDemo(0); startCycle(); } else stopCycle();
  }, { threshold: 0.35 }).observe(demo);

  // Try-it pen on the Scribblo screen: what you see while writing is what stays.
  const pad = $('#pad'), hint = $('#tryHint'), tryText = $('#tryText'), ctx = pad.getContext('2d');
  let strokes = [], cur = null, ink = '#2563EB', dpr = 1;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    pad.width = Math.round(pad.clientWidth * dpr); pad.height = Math.round(pad.clientHeight * dpr);
    redraw();
  };
  const seg = (s, i) => {
    const a = s.pts[i - 2] || s.pts[i - 1], b = s.pts[i - 1], c = s.pts[i];
    ctx.lineWidth = ((b.w + c.w) / 2) * dpr;
    ctx.beginPath();
    ctx.moveTo((a.x + b.x) / 2 * dpr, (a.y + b.y) / 2 * dpr);
    ctx.quadraticCurveTo(b.x * dpr, b.y * dpr, (b.x + c.x) / 2 * dpr, (b.y + c.y) / 2 * dpr);
    ctx.stroke();
  };
  const penStroke = s => {
    ctx.globalAlpha = 1; ctx.strokeStyle = ctx.fillStyle = s.ink; ctx.lineCap = ctx.lineJoin = 'round';
    const p = s.pts[0];
    ctx.beginPath(); ctx.arc(p.x * dpr, p.y * dpr, p.w / 2 * dpr, 0, Math.PI * 2); ctx.fill();
    for (let i = 1; i < s.pts.length; i++) seg(s, i);
  };
  const hlStroke = s => {
    // One path, one pass: no darker blobs where the marker overlaps itself.
    ctx.globalAlpha = 0.42; ctx.strokeStyle = '#F5D90A'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 18 * dpr;
    ctx.beginPath();
    s.pts.forEach((p, i) => i ? ctx.lineTo(p.x * dpr, p.y * dpr) : ctx.moveTo(p.x * dpr, p.y * dpr));
    if (s.pts.length === 1) ctx.lineTo(s.pts[0].x * dpr + 0.1, s.pts[0].y * dpr);
    ctx.stroke(); ctx.globalAlpha = 1;
  };
  function redraw() {
    ctx.clearRect(0, 0, pad.width, pad.height);
    strokes.filter(s => s.hl).forEach(hlStroke);   // highlighter stays under the writing
    strokes.filter(s => !s.hl).forEach(penStroke);
  }
  const point = (e, prev) => {
    const r = pad.getBoundingClientRect();
    const x = (e.clientX - r.left) * pad.clientWidth / r.width, y = (e.clientY - r.top) * pad.clientHeight / r.height, t = e.timeStamp;
    let w;
    if (e.pointerType === 'pen' && e.pressure > 0) w = 1.4 + e.pressure * 5.5;
    else {
      const v = prev ? Math.hypot(x - prev.x, y - prev.y) / Math.max(1, t - prev.t) : 0;
      w = Math.max(2, 5.4 - v * 1.9);
    }
    if (prev) w = prev.w + (w - prev.w) * 0.35;
    return { x, y, t, w };
  };
  pad.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    if (e.pointerType === 'touch' && !pad.classList.contains('armed')) {
      pad.classList.add('armed'); tryText.textContent = 'Now write with your finger'; hint.classList.remove('gone'); return;
    }
    pad.setPointerCapture(e.pointerId);
    cur = { ink, hl: ink === 'hl', pts: [point(e)] };
    strokes.push(cur);
    cur.hl ? redraw() : penStroke(cur);
    hint.classList.add('gone');
    e.preventDefault();
  });
  pad.addEventListener('pointermove', e => {
    if (!cur) return;
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    let added = false;
    if (!cur.hl) { ctx.globalAlpha = 1; ctx.strokeStyle = cur.ink; ctx.lineCap = ctx.lineJoin = 'round'; }
    for (const ev of (evs.length ? evs : [e])) {
      const last = cur.pts[cur.pts.length - 1], p = point(ev, last);
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.8) continue;
      cur.pts.push(p); added = true;
      if (!cur.hl) seg(cur, cur.pts.length - 1);
    }
    if (added && cur.hl) redraw();
  });
  const end = () => { cur = null; if (strokes.length > 80) { strokes = strokes.slice(-80); redraw(); } };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('lostpointercapture', end);
  $$('.ink-chip').forEach(b => b.addEventListener('click', () => {
    $$('.ink-chip').forEach(x => x.classList.toggle('on', x === b));
    ink = b.dataset.ink;
  }));
  $('#clearInk').addEventListener('click', () => { strokes = []; redraw(); hint.classList.remove('gone'); });
  new ResizeObserver(size).observe(pad);
  new IntersectionObserver(([en]) => { if (!en.isIntersecting) pad.classList.remove('armed'); }).observe(pad);
  if (matchMedia('(pointer: coarse)').matches) tryText.textContent = 'Your turn! Tap, then write';
  // Phones: Coppi peeks in from the edge while the writing demo is on screen, so it never covers the page.
  const phone = matchMedia('(max-width: 600px)'), dockEl = $('#coppiDock'), stageEl = $('.stage');
  const seen = new Set();
  if (dockEl && stageEl) {
    const io = new IntersectionObserver(es => {
      es.forEach(en => en.isIntersecting ? seen.add(en.target) : seen.delete(en.target));
      dockEl.classList.toggle('tuck', seen.size > 0 && phone.matches);
    }, { threshold: 0.25 });
    io.observe(stageEl);
  }

  // Phones: no store buttons at first. As you scroll, the tablet folds down and becomes the "coming soon" bar.
  const device = $('.hero .device'), bar = $('.hero .stores'), getBox = $('.hero .get');
  if (device && bar && getBox) {
    const ghost = document.createElement('div');
    ghost.className = 'morph'; ghost.setAttribute('aria-hidden', 'true'); ghost.innerHTML = '<i></i>';
    body.appendChild(ghost);
    const mix = (a, b, t) => a + (b - a) * t;
    const showGet = v => { getBox.style.opacity = v; getBox.style.visibility = v > 0 ? '' : 'hidden'; };
    let queued = false;
    const morph = () => {
      queued = false;
      if (!phone.matches || reduce) { ghost.style.display = 'none'; device.style.opacity = ''; getBox.style.opacity = ''; getBox.style.visibility = ''; return; }
      const d = device.getBoundingClientRect(), b = bar.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (90 - d.top) / (d.height * 0.8)));
      const e = p * p * (3 - 2 * p), land = Math.min(1, Math.max(0, (e - 0.72) / 0.28));
      showGet(land);
      if (p <= 0) { ghost.style.display = 'none'; device.style.opacity = ''; return; }
      device.style.opacity = Math.max(0, 1 - p * 4);
      ghost.style.display = land >= 1 ? 'none' : 'block';
      ghost.style.opacity = Math.min(1, p * 4) * (1 - land);
      ghost.style.left = mix(d.left, b.left, e) + 'px';
      ghost.style.top = mix(d.top, b.top, e) + 'px';
      ghost.style.width = mix(d.width, b.width, e) + 'px';
      ghost.style.height = mix(d.height, b.height, e) + 'px';
      ghost.style.borderRadius = mix(22, 18, e) + 'px';
      ghost.style.setProperty('--in', mix(8, 5, e) + 'px');
      ghost.style.setProperty('--screen', Math.max(0, 1 - e * 1.6));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(morph); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
  }
})();
