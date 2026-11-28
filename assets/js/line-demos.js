/* Three small explainer animations on the Research page, one per research line.
   Each comparison runs side by side, so the difference is visible without clicking.
   traffic  (Collective):  same cars, same roads; stale individual choices herd and jam, coordination spreads the load.
   intent   (Interaction): two robots that never trained together; reading the partner's intent avoids chasing the same box.
   forecast (Individual):  a forecast that reads incident reports anticipates the slowdown that history alone misses. */
(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const FONT = '600 11px system-ui, -apple-system, "Segoe UI", sans-serif';

  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === 'dark';
    const v = function (n, f) { return cs.getPropertyValue(n).trim() || f; };
    return {
      dark: dark,
      road: dark ? '#2a3341' : '#e3e7ee', accent: v('--accent', '#1f5fa8'), soft: v('--accent-soft', '#e8f0fa'),
      ink: v('--ink', '#1a1f2b'), muted: v('--muted', '#4a5363'), subtle: v('--subtle', '#646d7c'), paper: v('--paper', '#ffffff'),
      free: dark ? '#4fbf86' : '#2f9e62', slow: dark ? '#f0b44f' : '#e09a1f', jam: dark ? '#f07167' : '#d64545',
      jamSoft: dark ? 'rgba(240,113,103,.18)' : 'rgba(214,69,69,.12)', partner: dark ? '#c9a2f2' : '#8a56c9'
    };
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ---------------- traffic ---------------- */
  function Traffic(mode) {
    const P = { rate: 3.6, freeTrip: 4, cap: 14, pow: 4, minGap: 8, accel: 260, stale: 5, selfishW: 0.15 };
    let W, H, routes, queues, t, acc, snapshot, snapAt, trips;
    const self = { mode: mode };
    function load(i) { return routes[i].cars.length + queues[i].length; }
    function cost(i, n, w) { return routes[i].L / P.vmax + n * (w || 0.3); }
    function choose() {
      let best = 0;
      if (mode === 'selfish') {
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
      const ox = 26, dx = W - 26, cy = H / 2, top = 16, bot = H - 16, bend = Math.min(46, W * 0.14);
      routes = [top, cy, bot].map(function (y) {
        /* leave A, bend to the lane, run straight, bend back into B */
        const pts = [], cum = [0], N = 120;
        for (let i = 0; i <= N; i++) {
          const x = ox + (dx - ox) * i / N; let yy;
          const l = (x - ox) / bend, r = (dx - x) / bend;
          const e = function (u) { return u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u); };
          yy = cy + (y - cy) * Math.min(e(l), e(r));
          pts.push([x, yy]);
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
    self.draw = function (ctx, C) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      routes.forEach(function (r) {
        const ratio = r.vf / P.vmax, col = ratio > 0.72 ? C.free : ratio > 0.45 ? C.slow : C.jam;
        ctx.strokeStyle = C.road; ctx.lineWidth = 10; ctx.beginPath();
        r.pts.forEach(function (p, k) { k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
        ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = 3.5; ctx.beginPath();
        r.pts.forEach(function (p, k) { k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.globalAlpha = 1;
      });
      routes.forEach(function (r) {
        r.cars.forEach(function (c) {
          const p = pos(r, c.s), q = pos(r, c.s + 1), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
          ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a);
          ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; roundRect(ctx, -4, -2.4, 8, 4.8, 1.6); ctx.fill(); ctx.stroke();
          ctx.restore();
        });
      });
      const waiting = queues.reduce(function (a, q) { return a + q.length; }, 0);
      [['A', routes.o], ['B', routes.d]].forEach(function (n) {
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(n[1][0], n[1][1], 9, 0, TAU); ctx.fill();
        ctx.fillStyle = C.paper; ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n[0], n[1][0], n[1][1] + 0.5);
      });
      if (waiting > 2) {
        ctx.fillStyle = C.jam; ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(waiting + ' waiting', routes.o[0] + 13, routes.o[1] - 1);
      }
      ctx.textBaseline = 'alphabetic';
    };
    return self;
  }

  /* ---------------- intent ---------------- */
  function Intent(mode, seed) {
    const P = { speed: 0.2, items: 4, respawn: 0.6 };
    let W, H, t, items, bots, picks, flashes, pending, rng = seed || 7;
    const self = { mode: mode };
    function rand() { rng = (rng * 16807) % 2147483647; return rng / 2147483647; }
    function newItem() { return { x: 18 + rand() * (W - 36), y: 16 + rand() * (H - 32), alive: true }; }
    function d(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function predictPartnerGoal(b) {
      /* intent inference: the box the partner is moving toward most directly */
      const m = Math.hypot(b.vx, b.vy); if (m < 1e-3) return null;
      let best = null, bs = 0.9;
      items.forEach(function (it) { if (!it.alive) return; const dd = d(it, b) || 1, cos = (b.vx * (it.x - b.x) + b.vy * (it.y - b.y)) / (m * dd); if (cos > bs) { bs = cos; best = it; } });
      return best;
    }
    function pick(b, other) {
      let best = null, bd = Infinity;
      const avoid = (b.me && mode === 'infer') ? predictPartnerGoal(other) : null;
      b.guess = avoid;
      items.forEach(function (it) {
        if (!it.alive) return;
        let dd = d(b, it);
        if (it === avoid && d(other, it) < dd * 1.2) dd *= 6;
        if (dd < bd) { bd = dd; best = it; }
      });
      return best;
    }
    self.reset = function (w, h) {
      W = w; H = h; t = 0; picks = []; flashes = []; pending = [];
      items = []; for (let i = 0; i < P.items; i++) items.push(newItem());
      bots = [{ x: W * 0.35, y: H * 0.5, vx: 0, vy: 0, target: null, me: true, guess: null }, { x: W * 0.65, y: H * 0.5, vx: 0, vy: 0, target: null, me: false }];
    };
    self.step = function (dt) {
      t += dt;
      const sp = P.speed * Math.max(W, 260);
      bots.forEach(function (b, i) {
        const other = bots[1 - i];
        if (b.target && !b.target.alive) { flashes = [{ x: b.x, y: b.y, t: t }]; b.target = null; }
        if (!b.target || (b.me && mode === 'infer' && rand() < dt * 5)) b.target = pick(b, other) || b.target;
        if (!b.target) { b.vx = b.vy = 0; return; }
        const dx = b.target.x - b.x, dy = b.target.y - b.y, dd = Math.hypot(dx, dy);
        if (dd < 5) {
          const it = b.target; it.alive = false; picks.push(t); b.target = null; b.vx = b.vy = 0;
          pending.push({ at: t + P.respawn, it: it }); return;
        }
        b.vx = dx / dd * sp; b.vy = dy / dd * sp; b.x += b.vx * dt; b.y += b.vy * dt;
      });
      pending = pending.filter(function (p) { if (t >= p.at) { items[items.indexOf(p.it)] = newItem(); return false; } return true; });
      picks = picks.filter(function (x) { return t - x < 30; });
      flashes = flashes.filter(function (f) { return t - f.t < 0.9; });
    };
    self.stat = function () { const span = Math.min(30, t); return span < 5 ? null : picks.length / span * 60; };
    self.format = function (x) { return Math.round(x) + ' / min'; };
    self.draw = function (ctx, C) {
      const clash = bots[0].target && bots[0].target === bots[1].target;
      items.forEach(function (it) {
        if (!it.alive) return;
        ctx.fillStyle = C.dark ? '#3a2f22' : '#f3e6cf'; ctx.strokeStyle = C.dark ? '#c99a5b' : '#b5833f'; ctx.lineWidth = 1.3;
        roundRect(ctx, it.x - 6, it.y - 6, 12, 12, 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(it.x - 6, it.y); ctx.lineTo(it.x + 6, it.y); ctx.stroke();
      });
      bots.forEach(function (b) {
        if (!b.target) return;
        ctx.strokeStyle = clash ? C.jam : (b.me ? C.accent : C.partner); ctx.lineWidth = clash ? 1.8 : 1.3; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.target.x, b.target.y); ctx.stroke(); ctx.setLineDash([]);
      });
      if (clash) {
        const it = bots[0].target; ctx.fillStyle = C.jam; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('!', it.x, it.y - 10);
      }
      const g = bots[0].guess;
      if (mode === 'infer' && g && g.alive) {
        ctx.strokeStyle = C.partner; ctx.lineWidth = 1.4; ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.arc(g.x, g.y, 12, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      bots.forEach(function (b, i) {
        let x = b.x, y = b.y;
        if (i === 1 && d(bots[0], b) < 16) { x += 13; y -= 8; }
        ctx.fillStyle = b.me ? C.accent : C.partner; ctx.strokeStyle = C.paper; ctx.lineWidth = 2;
        roundRect(ctx, x - 8, y - 8, 16, 16, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.me ? 'A' : 'B', x, y + 0.5);
        ctx.textBaseline = 'alphabetic';
      });
      flashes.forEach(function (f) {
        const a = 1 - (t - f.t) / 0.9; ctx.globalAlpha = a; ctx.fillStyle = C.jam; ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('wasted trip', f.x, f.y - 14 - (1 - a) * 8); ctx.globalAlpha = 1;
      });
    };
    return self;
  }

  /* ---------------- forecast ---------------- */
  function Forecast() {
    const P = { past: 9, future: 3, lead: 2.6, dur: 3.2, depth: 0.42, horizon: 2 };
    let W, H, t, events, errs;
    const self = {};
    function base(x) { return 0.66 + 0.14 * Math.sin(x * TAU / 12) + 0.04 * Math.sin(x * TAU / 4.1 + 1); }
    function noise(x) { return 0.02 * Math.sin(x * 7.3) + 0.014 * Math.sin(x * 13.1 + 2); }
    function dipAt(x, known) {
      let v = 0;
      events.forEach(function (e) {
        if (known !== undefined && e.report > known) return;
        const u = (x - e.report - P.lead) / P.dur;
        if (u > 0 && u < 1) v -= P.depth * e.size * Math.pow(Math.sin(Math.PI * u), 2);
      });
      return v;
    }
    function actual(x) { return base(x) + dipAt(x) + noise(x); }
    function fc(now, x, aware) { const known = aware ? dipAt(x, now) : 0, resid = actual(now) - base(now) - (aware ? dipAt(now, now) : 0); return base(x) + known + resid * Math.exp(-(x - now) * 1.2); }
    function ensure(until) { let last = events.length ? events[events.length - 1].report : -P.past - 3; while (last < until) { last += 6 + Math.random() * 3; events.push({ report: last, size: 0.8 + Math.random() * 0.4 }); } }
    self.reset = function (w, h) { W = w; H = h; t = 0; events = []; errs = { history: [], event: [] }; ensure(P.future + 12); };
    self.step = function (dt) {
      t += dt; ensure(t + P.future + 12);
      events = events.filter(function (e) { return e.report > t - P.past - P.lead - P.dur - 1; });
      if (Math.random() < dt * 8) {
        errs.history.push(Math.abs(actual(t) - fc(t - P.horizon, t, false))); errs.event.push(Math.abs(actual(t) - fc(t - P.horizon, t, true)));
        if (errs.history.length > 140) { errs.history.shift(); errs.event.shift(); }
      }
    };
    self.statFor = function (m) { const e = errs[m]; return e.length < 20 ? null : e.reduce(function (a, b) { return a + b; }, 0) / e.length * 100; };
    self.format = function (x) { return x.toFixed(1); };
    self.draw = function (ctx, C) {
      const padL = 34, padR = 8, top = 22, bottom = H - 16;
      const nowX = padL + (W - padL - padR) * 0.64;
      const tx = function (x) { return x <= t ? nowX - (t - x) / P.past * (nowX - padL) : nowX + (x - t) / P.future * (W - padR - nowX); };
      const sy = function (v) { return top + (1 - (v - 0.1) / 0.85) * (bottom - top); };
      /* axis */
      ctx.fillStyle = C.subtle; ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('speed', 2, top + 4);
      ctx.strokeStyle = C.road; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, bottom); ctx.lineTo(W - padR, bottom); ctx.stroke();
      /* future shading */
      ctx.fillStyle = C.dark ? 'rgba(255,255,255,.03)' : 'rgba(31,95,168,.035)'; ctx.fillRect(nowX, top - 8, W - padR - nowX, bottom - top + 8);
      ctx.strokeStyle = C.subtle; ctx.globalAlpha = 0.5; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(nowX, top - 8); ctx.lineTo(nowX, bottom); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = C.subtle; ctx.textAlign = 'center'; ctx.fillText('now', nowX, bottom + 12);
      ctx.textAlign = 'left'; ctx.fillText('next minutes →', nowX + 6, top - 10 + 9);
      /* incidents */
      events.forEach(function (e) {
        if (e.report > t || e.report < t - P.past) return;
        const x = tx(e.report);
        ctx.strokeStyle = C.jam; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = C.jam; ctx.beginPath(); ctx.moveTo(x, top - 9); ctx.lineTo(x + 6, top + 2); ctx.lineTo(x - 6, top + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 8px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x, top + 1);
        if (x - padL > 50) { ctx.fillStyle = C.jam; ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('incident reported', x - 8, top + 1); }
      });
      const line = function (f, col, w, dash, from, to) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let i = 0; i <= 60; i++) { const x = from + (to - from) * i / 60; i ? ctx.lineTo(tx(x), sy(f(x))) : ctx.moveTo(tx(x), sy(f(x))); }
        ctx.stroke(); ctx.setLineDash([]);
      };
      line(actual, C.road, 6, null, t, t + P.future);
      line(function (x) { return fc(t, x, true); }, C.accent, 2.6, null, t, t + P.future);
      line(function (x) { return fc(t, x, false); }, C.subtle, 2, [5, 4], t, t + P.future);
      line(actual, C.ink, 2, null, t - P.past, t);
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(nowX, sy(actual(t)), 3.2, 0, TAU); ctx.fill();
    };
    return self;
  }

  /* ---------------- wiring ---------------- */
  document.querySelectorAll('[data-line-demo]').forEach(function (root) {
    const kind = root.dataset.lineDemo;
    const panels = Array.prototype.map.call(root.querySelectorAll('.demo-panel'), function (el, i) {
      const sim = kind === 'traffic' ? Traffic(el.dataset.mode) : kind === 'intent' ? Intent(el.dataset.mode, 11) : Forecast();
      return { el: el, sim: sim, canvas: el.querySelector('canvas'), ctx: el.querySelector('canvas').getContext('2d'), W: 0, H: 0 };
    });
    const outs = {}; root.querySelectorAll('[data-stat]').forEach(function (el) { outs[el.dataset.stat] = el; });
    let C = palette(), running = false, visible = false, last = 0, ticks = 0, started = !reduceMotion;

    function size() {
      panels.forEach(function (p) {
        p.W = p.canvas.parentElement.clientWidth; p.H = kind === 'forecast' ? (p.W < 520 ? 130 : 140) : (p.W < 300 ? 104 : 116);
        const dpr = window.devicePixelRatio || 1;
        p.canvas.width = Math.round(p.W * dpr); p.canvas.height = Math.round(p.H * dpr); p.canvas.style.height = p.H + 'px';
        p.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        p.sim.reset(p.W, p.H); for (let i = 0; i < 240; i++) p.sim.step(1 / 30);
      });
      draw(); stats();
    }
    function draw() { panels.forEach(function (p) { if (!p.W) return; p.ctx.clearRect(0, 0, p.W, p.H); p.sim.draw(p.ctx, C); }); }
    function stats() {
      panels.forEach(function (p) {
        if (p.sim.statFor) Object.keys(outs).forEach(function (m) { const v = p.sim.statFor(m); if (v !== null) outs[m].textContent = p.sim.format(v); });
        else { const v = p.sim.stat(); if (v !== null && outs[p.el.dataset.mode]) outs[p.el.dataset.mode].textContent = p.sim.format(v); }
      });
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      panels.forEach(function (p) { p.sim.step(dt); });
      draw(); if (++ticks % 20 === 0) stats();
      requestAnimationFrame(frame);
    }
    function update() {
      const on = started && visible && !document.hidden;
      if (on === running) return; running = on;
      if (on) { last = performance.now(); requestAnimationFrame(frame); }
    }
    root.addEventListener('click', function () { if (!started) { started = true; root.classList.remove('is-paused'); update(); } });
    if (!started) root.classList.add('is-paused');
    new MutationObserver(function () { C = palette(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if ('ResizeObserver' in window) { let rw = 0; new ResizeObserver(function () { const w = root.clientWidth; if (Math.abs(w - rw) > 2) { rw = w; size(); } }).observe(root); } else size();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; update(); }).observe(root); else visible = true;
    document.addEventListener('visibilitychange', update);
    root.__demo = { panels: panels, run: function (seconds) { panels.forEach(function (p) { p.sim.reset(p.W, p.H); for (let i = 0; i < seconds * 30; i++) p.sim.step(1 / 30); }); stats(); return Object.keys(outs).map(function (k) { return k + ':' + outs[k].textContent; }).join(' '); } };
  });
})();
