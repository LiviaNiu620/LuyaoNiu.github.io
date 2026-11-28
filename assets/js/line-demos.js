/* Three small animations on the Research page, one per research line.
   traffic  (Collective):  cars herd onto one road with stale information; coordination spreads the load.
   intent   (Interaction): two robots that never trained together; inferring the partner's goal avoids duplicate trips.
   forecast (Individual):  a forecaster that reads event reports anticipates slowdowns that history alone misses. */
(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;

  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === 'dark';
    const v = function (n, f) { return cs.getPropertyValue(n).trim() || f; };
    return {
      road: v('--line', '#e5e8ee'), accent: v('--accent', '#1f5fa8'), soft: v('--accent-soft', '#e8f0fa'),
      ink: v('--ink', '#1a1f2b'), muted: v('--muted', '#4a5363'), subtle: v('--subtle', '#646d7c'), paper: v('--paper', '#ffffff'),
      jam: dark ? '#f0a65a' : '#d9822b', jamSoft: dark ? 'rgba(240,166,90,.22)' : 'rgba(217,130,43,.16)'
    };
  }

  /* ---------------- traffic ---------------- */
  function Traffic() {
    const P = { rate: 3.6, freeTrip: 4, vmax: 180, cap: 14, pow: 4, minGap: 9, accel: 260, stale: 5, selfishW: 0.15 };
    let W, H, routes, queues, t, acc, snapshot, snapAt, trips;
    const self = { P: P, modes: ['selfish', 'coordinated'], mode: 'selfish' };
    function load(i) { return routes[i].cars.length + queues[i].length; }
    function cost(i, n, w) { return routes[i].L / P.vmax + n * (w || 0.3); }
    function choose() {
      let best = 0;
      if (self.mode === 'selfish') {
        if (t - snapAt >= P.stale) { snapshot = [0, 1, 2].map(load); snapAt = t; }
        for (let i = 1; i < 3; i++) if (cost(i, snapshot[i], P.selfishW) < cost(best, snapshot[best], P.selfishW)) best = i;
      } else {
        for (let i = 1; i < 3; i++) if (cost(i, load(i)) < cost(best, load(best))) best = i;
      }
      return best;
    }
    function pos(r, s) {
      const c = r.cum; let lo = 0, hi = c.length - 1; s = Math.max(0, Math.min(r.L, s));
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < s) lo = m; else hi = m; }
      const f = (s - c[lo]) / ((c[hi] - c[lo]) || 1), a = r.pts[lo], b = r.pts[hi];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    self.reset = function (w, h) {
      W = w; H = h; t = 0; acc = 0; snapshot = [0, 0, 0]; snapAt = -99; trips = []; queues = [[], [], []];
      P.minGap = w < 520 ? 6 : 9;
      const ox = Math.min(64, W * 0.12), dx = W - Math.min(28, W * 0.06), cy = H / 2, spread = H / 2 - 12;
      routes = [-1, 0, 1].map(function (k) {
        const cc = cy + k * spread * 2, pts = [], cum = [0];
        for (let i = 0; i <= 140; i++) {
          const u = i / 140, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
          pts.push([a * ox + b * (ox + dx) / 2 + c * dx, a * cy + b * cc + c * cy]);
          if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        }
        return { pts: pts, cum: cum, L: cum[cum.length - 1], cars: [], vf: 0 };
      });
      P.vmax = routes[1].L / P.freeTrip;
      routes.forEach(function (r) { r.vf = P.vmax; });
      routes.o = [ox, cy]; routes.d = [dx, cy];
    };
    self.step = function (dt) {
      t += dt; acc += dt * P.rate;
      while (acc >= 1) { acc -= 1; queues[choose()].push({ born: t }); }
      routes.forEach(function (r, i) {
        const q = queues[i], tail = r.cars[r.cars.length - 1];
        if (q.length && (!tail || tail.s >= P.minGap)) { const c = q.shift(); c.s = 0; c.v = r.vf; r.cars.push(c); }
        const n = r.cars.length; r.vf = P.vmax / (1 + Math.pow(n / P.cap, P.pow));
        for (let k = 0; k < n; k++) {
          const c = r.cars[k], lead = r.cars[k - 1], gap = lead ? lead.s - c.s - P.minGap : Infinity;
          c.v = Math.max(0, Math.min(r.vf, Math.max(0, gap) / 0.3, c.v + P.accel * dt)); c.s += c.v * dt;
        }
        while (r.cars.length && r.cars[0].s >= r.L) { trips.push(t - r.cars.shift().born); if (trips.length > 40) trips.shift(); }
      });
    };
    self.stat = function () { return trips.length < 8 ? null : trips.reduce(function (a, b) { return a + b; }, 0) / trips.length; };
    self.format = function (x) { return x.toFixed(1) + ' s'; };
    self.clear = function () { trips = []; snapAt = -99; };
    self.draw = function (ctx, C) {
      ctx.lineCap = 'round';
      const rad = W < 520 ? 2.3 : 2.8;
      routes.forEach(function (r, i) {
        ctx.strokeStyle = r.vf < P.vmax * 0.45 ? C.jamSoft : C.road; ctx.lineWidth = 7; ctx.beginPath();
        r.pts.forEach(function (p, k) { k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
        r.cars.forEach(function (c) { const p = pos(r, c.s); ctx.fillStyle = c.v < P.vmax * 0.45 ? C.jam : C.accent; ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, TAU); ctx.fill(); });
        ctx.fillStyle = C.jam;
        for (let k = 0; k < Math.min(queues[i].length, 6); k++) { ctx.beginPath(); ctx.arc(routes.o[0] - 8 - k * 6.5, routes.o[1] + (i - 1) * 6, rad, 0, TAU); ctx.fill(); }
      });
      ctx.fillStyle = C.subtle; ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.fillText('A', routes.o[0] - 6, routes.o[1] - 12);
      ctx.textAlign = 'left'; ctx.fillText('B', routes.d[0] + 6, routes.d[1] + 4);
    };
    return self;
  }

  /* ---------------- intent ---------------- */
  function Intent() {
    const P = { speed: 0.16, items: 5, respawn: 0.5, k: 6 };
    let W, H, t, items, bots, picks, flashes, statStart = 0, pending = [];
    const self = { P: P, modes: ['naive', 'infer'], mode: 'naive' };
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function newItem() { return { x: rnd(16, W - 16), y: rnd(14, H - 14), v: [1, 2, 3][Math.floor(Math.random() * 3)], alive: true }; }
    function score(b, it) { return it.v / (Math.hypot(it.x - b.x, it.y - b.y) + 30); }
    function heading(b) { const m = Math.hypot(b.vx, b.vy); return m > 1e-3 ? [b.vx / m, b.vy / m] : null; }
    function pickFor(b, other) {
      let best = null, bs = -1;
      items.forEach(function (it) {
        if (!it.alive) return;
        let s = score(b, it);
        if (other) {
          /* infer the partner's goal from its motion: items it is heading toward and is close to */
          const h = heading(other);
          if (h) {
            const dx = it.x - other.x, dy = it.y - other.y, d = Math.hypot(dx, dy) || 1;
            const cos = (h[0] * dx + h[1] * dy) / d;
            const likely = cos > 0.92 && d < Math.hypot(it.x - b.x, it.y - b.y) * 1.15;
            if (likely) s *= 0.08;
          }
        }
        if (s > bs) { bs = s; best = it; }
      });
      return best;
    }
    self.reset = function (w, h) {
      W = w; H = h; t = 0; picks = []; flashes = []; pending = []; statStart = 0;
      items = []; for (let i = 0; i < P.items; i++) items.push(newItem());
      bots = [{ x: W * 0.4, y: H * 0.4, vx: 0, vy: 0, target: null, me: true }, { x: W * 0.6, y: H * 0.6, vx: 0, vy: 0, target: null, me: false }];
    };
    self.step = function (dt) {
      t += dt;
      const sp = P.speed * W;
      bots.forEach(function (b, i) {
        const other = bots[1 - i];
        if (!b.target || !b.target.alive) {
          if (b.target && !b.target.alive && b.target.by !== b) flashes.push({ x: b.x, y: b.y, t: t });
          b.target = pickFor(b, b.me && self.mode === 'infer' ? other : null);
        } else if (b.me && self.mode === 'infer' && Math.random() < dt * 4) {
          b.target = pickFor(b, other) || b.target;
        }
        if (!b.target) { b.vx = b.vy = 0; return; }
        const dx = b.target.x - b.x, dy = b.target.y - b.y, d = Math.hypot(dx, dy);
        if (d < 4) {
          b.target.alive = false; b.target.by = b; picks.push(t);
          const idx = items.indexOf(b.target);
          setTimeout0(function () { items[idx] = newItem(); });
          b.target = null; b.vx = b.vy = 0; return;
        }
        b.vx = dx / d * sp; b.vy = dy / d * sp;
        b.x += b.vx * dt; b.y += b.vy * dt;
      });
      pending = pending.filter(function (p) { if (t >= p.at) { p.fn(); return false; } return true; });
      picks = picks.filter(function (x) { return t - x < 30; });
      flashes = flashes.filter(function (f) { return t - f.t < 0.8; });
    };
    function setTimeout0(fn) { pending.push({ at: t + P.respawn, fn: fn }); }
    self.stat = function () { const span = Math.min(30, t - statStart); return span < 4 ? null : picks.filter(function (x) { return x >= statStart; }).length / span * 60; };
    self.format = function (x) { return Math.round(x) + ' / min'; };
    self.clear = function () { statStart = t; };
    self.draw = function (ctx, C) {
      items.forEach(function (it) {
        if (!it.alive) return;
        const s = 3.5 + it.v * 1.8; ctx.fillStyle = C.soft; ctx.strokeStyle = C.accent; ctx.globalAlpha = 0.9; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.rect(it.x - s, it.y - s, s * 2, s * 2); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
      });
      bots.forEach(function (b) {
        if (b.target) {
          ctx.strokeStyle = b.me ? C.accent : C.subtle; ctx.globalAlpha = 0.35; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.target.x, b.target.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
      });
      bots.forEach(function (b, i) {
        let x = b.x, y = b.y;
        if (i === 1 && Math.hypot(bots[0].x - b.x, bots[0].y - b.y) < 9) { x += 7; y -= 5; }
        ctx.fillStyle = b.me ? C.accent : C.muted; ctx.strokeStyle = C.paper; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.paper; ctx.font = 'bold 8px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.me ? 'A' : 'B', x, y + 0.5); ctx.textBaseline = 'alphabetic';
      });
      flashes.forEach(function (f) {
        const a = 1 - (t - f.t) / 0.8; ctx.strokeStyle = C.jam; ctx.globalAlpha = a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(f.x, f.y, 8 + (1 - a) * 10, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      });
    };
    return self;
  }

  /* ---------------- forecast ---------------- */
  function Forecast() {
    const P = { past: 9, future: 4, lead: 1.4, dur: 2.8, depth: 0.36, horizon: 2 };
    let W, H, t, events, errs;
    const self = { P: P, modes: ['history', 'event'], mode: 'history' };
    function base(x) { return 0.62 + 0.18 * Math.sin(x * TAU / 11) + 0.05 * Math.sin(x * TAU / 3.7 + 1); }
    function noise(x) { return 0.025 * Math.sin(x * 7.3) + 0.018 * Math.sin(x * 13.1 + 2); }
    function dipAt(x, known) {
      let d = 0;
      events.forEach(function (e) {
        if (known !== undefined && e.report > known) return;
        const u = (x - e.report - P.lead) / P.dur;
        if (u > 0 && u < 1) d -= P.depth * e.size * Math.pow(Math.sin(Math.PI * u), 2);
      });
      return d;
    }
    function actual(x) { return base(x) + dipAt(x) + noise(x); }
    function forecastFrom(now, x, mode) { return base(x) + (mode === 'event' ? dipAt(x, now) : 0) + (actual(now) - base(now) - (mode === 'event' ? dipAt(now, now) : 0)) * Math.exp(-(x - now) * 1.2); }
    function ensureEvents(until) {
      let last = events.length ? events[events.length - 1].report : -P.past - 4;
      while (last < until) { last += 5 + Math.random() * 4; events.push({ report: last, size: 0.75 + Math.random() * 0.5 }); }
    }
    self.reset = function (w, h) { W = w; H = h; t = 0; events = []; errs = { history: [], event: [] }; ensureEvents(P.future + 10); };
    self.step = function (dt) {
      t += dt; ensureEvents(t + P.future + 10);
      events = events.filter(function (e) { return e.report > t - P.past - P.lead - P.dur - 1; });
      if (Math.random() < dt * 8) ['history', 'event'].forEach(function (m) {
        errs[m].push(Math.abs(actual(t) - forecastFrom(t - P.horizon, t, m)));
        if (errs[m].length > 120) errs[m].shift();
      });
    };
    self.statFor = function (m) { const e = errs[m]; return e.length < 20 ? null : e.reduce(function (a, b) { return a + b; }, 0) / e.length * 100; };
    self.stat = function () { return self.statFor(self.mode); };
    self.format = function (x) { return x.toFixed(1); };
    self.clear = function () {};
    self.draw = function (ctx, C) {
      const nowX = W * 0.66, sx = function (x) { return nowX + (x - t) / P.past * nowX; }, fx = function (x) { return nowX + (x - t) / P.future * (W - nowX - 10); };
      const sy = function (v) { return 18 + (1 - (v + 0.12) / 1.06) * (H - 32); };
      ctx.strokeStyle = C.road; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(nowX, 4); ctx.lineTo(nowX, H - 4); ctx.stroke();
      events.forEach(function (e) {
        if (e.report > t || e.report < t - P.past) return;
        const x = sx(e.report); ctx.fillStyle = C.jam;
        ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x + 4, 9); ctx.lineTo(x, 14); ctx.lineTo(x - 4, 9); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C.jamSoft; ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x, H - 4); ctx.stroke();
      });
      /* forecast band and line */
      const steps = 40, band = [], line = [];
      for (let i = 0; i <= steps; i++) {
        const x = t + i / steps * P.future, f = forecastFrom(t, x, self.mode), w = (self.mode === 'event' ? 0.03 : 0.05) + 0.03 * (i / steps) * P.future;
        band.push([fx(x), sy(f + w), sy(f - w)]); line.push([fx(x), sy(f)]);
      }
      ctx.fillStyle = C.soft; ctx.beginPath();
      band.forEach(function (b, i) { i ? ctx.lineTo(b[0], b[1]) : ctx.moveTo(b[0], b[1]); });
      for (let i = band.length - 1; i >= 0; i--) ctx.lineTo(band[i][0], band[i][2]);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath();
      line.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.setLineDash([]);
      /* what actually happens next, faint */
      ctx.strokeStyle = C.subtle; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i <= steps; i++) { const x = t + i / steps * P.future; i ? ctx.lineTo(fx(x), sy(actual(x))) : ctx.moveTo(fx(x), sy(actual(x))); }
      ctx.stroke(); ctx.globalAlpha = 1;
      /* history */
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 90; i++) { const x = t - P.past + i / 90 * P.past; i ? ctx.lineTo(sx(x), sy(actual(x))) : ctx.moveTo(sx(x), sy(actual(x))); }
      ctx.stroke();
      ctx.fillStyle = C.subtle; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('now', nowX, H - 1);
    };
    return self;
  }

  const kinds = { traffic: Traffic, intent: Intent, forecast: Forecast };

  document.querySelectorAll('[data-line-demo]').forEach(function (root) {
    const make = kinds[root.dataset.lineDemo]; if (!make) return;
    const sim = make();
    const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
    const buttons = root.querySelectorAll('[data-mode]');
    const outs = {}; root.querySelectorAll('[data-stat]').forEach(function (el) { outs[el.dataset.stat] = el; });
    const shown = {};
    let C = palette(), running = false, visible = false, last = 0, W = 0, H = 0, started = !reduceMotion, ticks = 0;

    function size() {
      W = root.querySelector('.demo-stage').clientWidth; H = W < 520 ? 104 : 118;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sim.reset(W, H); for (let i = 0; i < 300; i++) sim.step(1 / 30); sim.clear(); draw();
    }
    function draw() { if (!W) return; ctx.clearRect(0, 0, W, H); sim.draw(ctx, C); }
    function stats() {
      sim.modes.forEach(function (m) {
        const v = sim.statFor ? sim.statFor(m) : (m === sim.mode ? sim.stat() : null);
        if (v !== null && v !== undefined) shown[m] = v;
        if (outs[m]) outs[m].textContent = shown[m] === undefined ? '—' : sim.format(shown[m]);
      });
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      sim.step(dt); draw(); if (++ticks % 15 === 0) stats();
      requestAnimationFrame(frame);
    }
    function update() {
      const on = started && visible && !document.hidden;
      if (on === running) return; running = on;
      if (on) { last = performance.now(); requestAnimationFrame(frame); }
    }
    function setMode(m) {
      sim.mode = m; sim.clear();
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
      root.dataset.mode = m;
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { started = true; setMode(b.dataset.mode); update(); }); });
    new MutationObserver(function () { C = palette(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if ('ResizeObserver' in window) { let rw = 0; new ResizeObserver(function () { const w = root.querySelector('.demo-stage').clientWidth; if (Math.abs(w - rw) > 2) { rw = w; size(); } }).observe(root); } else size();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; update(); }).observe(canvas); else { visible = true; }
    document.addEventListener('visibilitychange', update);
    setMode(sim.modes[0]); update();
    root.__demo = { sim: sim, run: function (m, seconds) { sim.mode = m; sim.reset(W, H); for (let i = 0; i < 300; i++) sim.step(1 / 30); sim.clear(); for (let i = 0; i < seconds * 30; i++) sim.step(1 / 30); return sim.statFor ? sim.statFor(m) : sim.stat(); } };
  });
})();
