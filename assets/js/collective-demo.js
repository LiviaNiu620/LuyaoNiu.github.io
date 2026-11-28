/* Collective coordination demo: cars choose among three roads.
   "Each for itself": choices use a shared but stale snapshot, so cars herd onto one road.
   "Coordinated": choices use live, shared assignment, so load spreads out. */
(function () {
  const root = document.querySelector('[data-collective-demo]');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const buttons = root.querySelectorAll('[data-mode]');
  const out = { selfish: root.querySelector('[data-stat="selfish"]'), coordinated: root.querySelector('[data-stat="coordinated"]') };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const P = { rate: 3.6, freeTrip: 4, vmax: 180, cap: 14, pow: 4, minGap: 10, accel: 260, stale: 5, selfishW: 0.15 };
  let W = 0, H = 0, routes = [], cars = [], queues = [[], [], []], t = 0, spawnAcc = 0;
  let mode = 'selfish', snapshot = [0, 0, 0], snapAt = -99, trips = [], best = { selfish: null, coordinated: null };
  let running = false, visible = true, last = 0, colors = {};

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === 'dark';
    colors = {
      road: cs.getPropertyValue('--line').trim() || '#e5e8ee',
      bridge: cs.getPropertyValue('--sign-line').trim() || '#c3d4ea',
      car: cs.getPropertyValue('--accent').trim() || '#1f5fa8',
      jam: dark ? '#f0a65a' : '#d9822b',
      jamRoad: dark ? 'rgba(240,166,90,.22)' : 'rgba(217,130,43,.16)',
      ink: cs.getPropertyValue('--subtle').trim() || '#646d7c'
    };
  }

  function buildRoutes() {
    const ox = Math.min(90, W * 0.14), dx = W - Math.min(46, W * 0.08), cy = H / 2;
    const spread = H / 2 - 16;
    routes = [-1, 0, 1].map(function (k) {
      const cyCtrl = cy + k * spread * 2;
      const pts = [], cum = [0];
      for (let i = 0; i <= 160; i++) {
        const u = i / 160, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        pts.push([a * ox + b * (ox + dx) / 2 + c * dx, a * cy + b * cyCtrl + c * cy]);
        if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      }
      const L = cum[cum.length - 1];
      return { pts: pts, cum: cum, L: L, cars: [] };
    });
    P.vmax = routes[1].L / P.freeTrip;
    routes.origin = [ox, cy];
    routes.dest = [dx, cy];
  }

  function pos(r, s) {
    const cum = r.cum; let lo = 0, hi = cum.length - 1;
    s = Math.max(0, Math.min(r.L, s));
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = r.pts[lo], b = r.pts[hi];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }

  function load(i) { return routes[i].cars.length + queues[i].length; }
  function cost(i, n, w) { return routes[i].L / P.vmax + n * (w || 0.3); }

  function choose() {
    if (mode === 'selfish') {
      if (t - snapAt >= P.stale) { snapshot = [0, 1, 2].map(load); snapAt = t; }
      let best = 0; for (let i = 1; i < 3; i++) if (cost(i, snapshot[i], P.selfishW) < cost(best, snapshot[best], P.selfishW)) best = i;
      return best;
    }
    let best = 0; for (let i = 1; i < 3; i++) if (cost(i, load(i)) < cost(best, load(best))) best = i;
    return best;
  }

  function step(dt) {
    if (!routes.length) return;
    t += dt;
    spawnAcc += dt * P.rate;
    while (spawnAcc >= 1) { spawnAcc -= 1; const i = choose(); queues[i].push({ born: t }); }
    routes.forEach(function (r, i) {
      const q = queues[i];
      const tail = r.cars[r.cars.length - 1];
      if (q.length && (!tail || tail.s >= P.minGap)) { const c = q.shift(); c.s = 0; c.v = r.vf || P.vmax; r.cars.push(c); }
      const n = r.cars.length, vf = P.vmax / (1 + Math.pow(n / P.cap, P.pow));
      r.vf = vf;
      for (let k = 0; k < r.cars.length; k++) {
        const c = r.cars[k], lead = r.cars[k - 1];
        const gap = lead ? lead.s - c.s - P.minGap : Infinity;
        const v = Math.min(vf, Math.max(0, gap) / 0.3, c.v + P.accel * dt);
        c.v = Math.max(0, v); c.s += c.v * dt;
      }
      while (r.cars.length && r.cars[0].s >= r.L) { const c = r.cars.shift(); trips.push(t - c.born); if (trips.length > 40) trips.shift(); }
    });
  }

  function avgTrip() { return trips.length < 8 ? null : trips.reduce(function (a, b) { return a + b; }, 0) / trips.length; }

  function updateStats() {
    const a = avgTrip();
    if (a !== null) best[mode] = a;
    ['selfish', 'coordinated'].forEach(function (m) { if (out[m]) out[m].textContent = best[m] === null ? '—' : best[m].toFixed(1) + ' s'; });
  }

  function draw() {
    if (!routes.length) return;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    routes.forEach(function (r) {
      ctx.strokeStyle = (r.vf || P.vmax) < P.vmax * 0.45 ? colors.jamRoad : colors.road; ctx.lineWidth = 9; ctx.beginPath();
      r.pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    });
    const rad = W < 520 ? 2.6 : 3.1;
    routes.forEach(function (r, i) {
      r.cars.forEach(function (c) {
        const p = pos(r, c.s); ctx.fillStyle = c.v < P.vmax * 0.45 ? colors.jam : colors.car;
        ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, 6.283); ctx.fill();
      });
      const q = queues[i], o = routes.origin, dy = [-1, 0, 1][i] * 7;
      ctx.fillStyle = colors.jam;
      for (let k = 0; k < Math.min(q.length, 7); k++) { ctx.beginPath(); ctx.arc(o[0] - 10 - k * 7.5, o[1] + dy, rad, 0, 6.283); ctx.fill(); }
    });
    ctx.fillStyle = colors.ink; ctx.font = '12px ' + (getComputedStyle(root).fontFamily || 'sans-serif');
    ctx.textAlign = 'right'; ctx.fillText('A', routes.origin[0] - 8, routes.origin[1] - 14);
    ctx.textAlign = 'left'; ctx.fillText('B', routes.dest[0] + 8, routes.dest[1] + 4);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    step(dt); step(dt * 0.6);
    draw();
    if ((t * 10 | 0) % 5 === 0) updateStats();
    requestAnimationFrame(frame);
  }

  function setRunning(on) {
    on = on && visible && !document.hidden;
    if (on === running) return;
    running = on;
    if (on) { last = performance.now(); requestAnimationFrame(frame); }
  }

  function resize() {
    const w = root.querySelector('.demo-stage').clientWidth;
    W = w; H = w < 520 ? 150 : 176; P.minGap = w < 520 ? 7 : 10;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildRoutes(); cars = []; queues = [[], [], []]; t = 0; trips = [];
    warm(18);
    draw();
  }

  function warm(seconds) { for (let i = 0; i < seconds * 30; i++) step(1 / 30); }

  function setMode(m) {
    mode = m; trips = []; snapAt = -99;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    root.dataset.mode = m;
    setRunning(true);
  }

  buttons.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  readColors();
  new MutationObserver(function () { readColors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if ('ResizeObserver' in window) { let rw = 0; new ResizeObserver(function () { const w = root.querySelector('.demo-stage').clientWidth; if (Math.abs(w - rw) > 2) { rw = w; resize(); } }).observe(root); } else resize();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRunning(visible && (!reduceMotion || root.dataset.started === '1')); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { setRunning(!document.hidden && (!reduceMotion || root.dataset.started === '1')); });
  buttons.forEach(function (b) { b.addEventListener('click', function () { root.dataset.started = '1'; }); });
  setMode('selfish');
  if (reduceMotion) setRunning(false);

  root.__demo = { P: P, fastForward: function (m, seconds) { mode = m; trips = []; snapAt = -99; queues = [[], [], []]; routes.forEach(function (r) { r.cars = []; }); t = 0; warm(10); trips = []; warm(seconds); return avgTrip(); } };
})();
