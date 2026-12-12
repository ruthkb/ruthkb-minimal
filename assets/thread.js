/* The "fio condutor" of the detail pages, drawn like the hand traces of the Libras work.
   Two lines draw themselves as you scroll:
     teal  = now:  the 21 MediaPipe landmarks of a hand, as the 2026 demo draws them;
     amber = then: the path of that hand's wrist over its sign, the drawing the 2015 SVM classified.
   Wide screens: the sections take turns left and right (min.css); the lines run down the free lane
   beside each section and cross the page through the middle between sections, drawing a hand there.
   Tall sections get a small hand in their lane too. Narrow screens: one rail on the left, a hand above
   each section. The hands are real frames from ten MINDS-Libras signs (assets/thread-data.js).
   Decorative: aria-hidden, no layout of its own; under reduced motion it is drawn complete. */
(() => {
  const D = window.THREAD_HANDS;
  if (!D || !document.body.classList.contains("threaded")) return;
  // complete and still under reduced motion (and with ?fio=full, for screenshots)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]fio=full/.test(location.search);
  const NS = "http://www.w3.org/2000/svg";
  const EDGE_ORDER = [0, 1, 2, 3, 4, 3, 2, 1, 0, 5, 6, 7, 8, 7, 6, 5, 9, 10, 11, 12, 11, 10, 9, 13, 14, 15, 16, 15, 14, 13, 17, 18, 19, 20, 19, 18, 17, 0];
  const TIP_AT = 0.62;      // where the pen sits on screen (0 top, 1 bottom)
  const PACE = 1.25;        // scroll spent on a drawing, times its height
  const POSES = D.poses && D.poses.length ? D.poses : D.hands.map((h) => ({ h, t: D.traj }));

  const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const svg = el("svg", { class: "fio", "aria-hidden": "true", focusable: "false" });
  const gA = el("g", { class: "fio-now" }), gB = el("g", { class: "fio-then" });
  const pathA = el("path", { class: "fio-path" }), pathB = el("path", { class: "fio-path" });
  const dotsA = el("g", { class: "fio-dots" });
  const tipA = el("g", { class: "fio-tip" }), tipB = el("g", { class: "fio-tip" });
  for (const t of [tipA, tipB]) { t.append(el("circle", { r: 9, class: "halo" }), el("circle", { r: 3.4 })); }
  gB.append(pathB, tipB); gA.append(pathA, dotsA, tipA);
  svg.append(gB, gA);
  document.body.append(svg);

  /* ------------------------------------------------------------ geometry */
  const sway = (arr, y, per) => {          // smooth cyclic lookup, -1..1
    const n = arr.length, f = ((y / per) % n + n) % n, i = Math.floor(f), t = f - i;
    const a = arr[i], b = arr[(i + 1) % n];
    return a + (b - a) * (t * t * (3 - 2 * t));
  };
  function seg(out, x0, y0, x1, y1, step = 5) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 1; i <= n; i++) out.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  }
  function cubic(out, x0, y0, ax, ay, bx, by, x1, y1) {
    const n = Math.max(4, Math.ceil((Math.hypot(ax - x0, ay - y0) + Math.hypot(bx - ax, by - ay) + Math.hypot(x1 - bx, y1 - by)) / 5));
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      out.push([a * x0 + b * ax + c * bx + d * x1, a * y0 + b * ay + c * by + d * y1]);
    }
  }
  // draw a shape (hand skeleton or wrist path) given its placement P(); returns the last point
  function trace(pts, marks, which, shape, P) {
    let cur = P(shape[0]);
    if (which === 0) {
      const seen = new Set([0]);
      marks.push({ at: pts.length - 1, x: cur[0], y: cur[1] });
      for (let j = 1; j < EDGE_ORDER.length; j++) {
        const q = P(shape[EDGE_ORDER[j]]);
        seg(pts, cur[0], cur[1], q[0], q[1], 3);
        cur = q;
        if (!seen.has(EDGE_ORDER[j])) { seen.add(EDGE_ORDER[j]); marks.push({ at: pts.length - 1, x: q[0], y: q[1], tip: [4, 8, 12, 16, 20].includes(EDGE_ORDER[j]) }); }
      }
    } else {
      for (let j = 1; j < shape.length; j++) { const q = P(shape[j]); seg(pts, cur[0], cur[1], q[0], q[1], 3); cur = q; }
    }
    return cur;
  }

  let lines = [], dots = [], built = false, docH = 0;
  const inner = (s) => (s.matches(".wrap") ? s : s.querySelector(":scope > .wrap")) || s;
  const dark = (s) => s.matches(".plate") && !s.matches(".p-hero:not(.live-hero)");

  function build() {
    const main = document.querySelector("main");
    if (!main) return;
    const sy = window.scrollY;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const all = [...main.querySelectorAll(":scope > section, :scope > nav.pager")];
    const secs = all.filter((s, i) => i > 0 && !s.matches(".pager") && s.getBoundingClientRect().height > 40);
    if (!secs.length) return;
    // the empty band above a section: the previous section's bottom padding and this one's top padding,
    // unless one of them is a dark plate (then only this section's own padding)
    const band = (s) => {
      const i = all.indexOf(s), prev = all[i - 1];
      const r = s.getBoundingClientRect(), top = inner(s).getBoundingClientRect().top;
      const from = dark(s) !== dark(prev) ? r.top : inner(prev).getBoundingClientRect().bottom;
      return { top: from + sy, bot: top + sy };
    };
    // lanes: which side of each section is free (min.css pads its .wrap on that side)
    const info = secs.map((s) => {
      const w = inner(s), cs = getComputedStyle(w), r = w.getBoundingClientRect();
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      const side = pr > pl + 40 ? 1 : pl > pr + 40 ? -1 : 0;
      const lane = side ? Math.abs(pr - pl) : 0;
      return { s, band: band(s), top: r.top + sy, bot: r.bottom + sy, L: r.left, R: r.right, side, lane,
               c: side > 0 ? r.right - lane / 2 : r.left + lane / 2 };
    });
    const lanes = info.every((x) => x.side !== 0);
    const foot = document.querySelector("body > footer");
    const yFoot = (foot ? foot.getBoundingClientRect().top + sy : main.getBoundingClientRect().bottom + sy);
    let poseN = 0;
    const nextPose = () => POSES[(poseN++) % POSES.length];

    function route(which) {
      const pts = [], marks = [], sketches = [];
      const swayArr = which ? D.swayB : D.swayA;
      let x, y;
      const push = () => pts.push([x, y]);
      // a sketch: approach from (x, y), draw, leave to (toX, toY); every control point stays in [y, toY]
      const sketch = (shape, P, toX, toY, room, from = y) => {
        const first = P(shape[0]);
        const k = Math.max(4, room * 0.85);
        const a = pts.length;
        cubic(pts, x, y, x, Math.min(toY - 2, y + (first[1] - y) * 0.9 + k * 0.5), first[0], Math.min(toY - 2, first[1] + k), first[0], first[1]);
        const b = pts.length;
        const cur = trace(pts, marks, which, shape, P);
        const c = pts.length;
        // cross over halfway through the free space under the drawing, then down to (toX, toY)
        const ex = Math.max(cur[1], toY - Math.max(0, room) * 0.5);
        cubic(pts, cur[0], cur[1], cur[0], ex, toX + (cur[0] - toX) * 0.3, ex, toX, ex);
        if (toY > ex + 1) seg(pts, toX, ex, toX, toY);
        sketches.push({ a, b, c, from, S: Math.max(20, toY - from) / PACE * 1.1 });
        x = toX; y = toY;
      };

      if (lanes) {
        const gap = 8;
        const laneX = (f, yy) => f.c + (which ? gap : -gap) + Math.min(18, f.lane * 0.1) * sway(swayArr, yy, 26);
        const midX = (info[0].L + info[0].R) / 2;
        // start: in the middle of the first band, just under the hero
        x = midX + (which ? gap : -gap); y = info[0].band.top + 8; push();
        info.forEach((f, i) => {
          // the band above this section: cross through the middle, drawing a hand there
          const bt = Math.max(y, f.band.top), bb = f.band.bot, space = bb - bt;
          const pose = f._pose || (f._pose = nextPose());
          const S = Math.min(170, space * 0.62);
          const toX = laneX(f, bb - 2);
          if (S >= 40) {
            if (y < bt) { seg(pts, x, y, x, bt); y = bt; }
            const top = bt + (space - S) * 0.5;
            let shape, ox, w;
            const dir = Math.sign(toX - midX) || 1;     // the side the line is heading to
            if (which === 0) { shape = pose.h; w = S; ox = midX - dir * S * 0.55; }
            else { shape = pose.t; w = S * 0.86; ox = midX + dir * S * 0.6; }
            const P = (p) => [ox + p[0] * w, top + S * 0.5 + p[1] * w];
            sketch(shape, P, toX, bb - 2, bb - 2 - (top + S));
          } else {
            cubic(pts, x, y, x, (y + bb) / 2, toX, (y + bb) / 2, toX, bb - 2); x = toX; y = bb - 2;
          }
          // down the lane beside the section; a tall section gets a small hand halfway
          const end = i + 1 < info.length ? Math.max(y + 6, info[i + 1].band.top) : f.bot;
          const walk = (toY) => { for (let yy = y + 6; yy < toY; yy += 6) pts.push([laneX(f, yy), yy]); y = toY; x = laneX(f, y); push(); };
          const h = end - y;
          if (h > vh * 1.3 && f.lane >= 110) {
            const S2 = f.lane * 0.56, w2 = f.lane * 0.42, k2 = S2 * 0.3;
            const zone = w2 + 18 + S2 + k2 + 24;
            const zt = y + (h - zone) * 0.5;
            walk(zt);
            const lp = nextPose();
            if (which === 0) {   // teal: down the inner edge, then up into the wrist from below
              const edge = f.c - f.side * f.lane * 0.36;
              const P = (p) => [f.c + p[0] * S2, zt + w2 + 18 + S2 * 0.5 + p[1] * S2];
              const a0 = pts.length;
              cubic(pts, x, y, edge, y + 20, edge, zt + zone - 10, edge, zt + zone - 24);
              x = edge; y = zt + zone - 24;
              sketch(lp.h, P, laneX(f, zt + zone), zt + zone, k2, zt + w2);
              sketches[sketches.length - 1].a = a0;   // the way down the edge is part of the drawing's stretch
            } else {             // amber: the wrist path first, above the hand, then down the outer edge
              const edge = f.c + f.side * f.lane * 0.36;
              const P = (p) => [f.c + p[0] * w2, zt + w2 * 0.5 + p[1] * w2];
              sketch(lp.t, P, edge, zt + w2 + 30, 10);
              seg(pts, x, y, edge, zt + zone - 10); x = edge; y = zt + zone - 10;
              cubic(pts, x, y, x, y + 6, laneX(f, zt + zone), zt + zone - 4, laneX(f, zt + zone), zt + zone);
              y = zt + zone; x = laneX(f, y);
            }
          }
          walk(end);
        });
        // end: both lines meet in the middle, below the last section
        const last = info[info.length - 1];
        const yEnd = Math.min(last.bot + 60, yFoot - 20);
        cubic(pts, x, y, x, (y + yEnd) / 2, midX + (which ? 2 : -2), (y + yEnd) / 2, midX + (which ? 2 : -2), yEnd);
      } else {
        // one rail in the left margin; a hand in the band above each section
        const main0 = info[0].L;
        const padL = parseFloat(getComputedStyle(inner(info[0].s)).paddingLeft) || 0;
        const contentL = main0 + padL;
        const railW = Math.max(28, contentL - 6);
        const cx = railW * 0.5, gap = Math.min(10, railW * 0.13), amp = Math.min(22, railW * 0.16);
        const railX = (yy) => cx + (which ? gap : -gap) + amp * sway(swayArr, yy, 26);
        y = main.getBoundingClientRect().top + sy + 28; x = railX(y); push();
        const walk = (toY) => { for (let yy = y + 6; yy < toY; yy += 6) pts.push([railX(yy), yy]); y = toY; x = railX(y); push(); };
        info.forEach((f) => {
          const space = f.band.bot - f.band.top, S = Math.min(170, space * 0.66);
          if (S < 36) return;
          const pose = f._pose || (f._pose = nextPose());
          const top = f.band.top + (space - S) * 0.5;
          const inY = f.band.top + Math.min(S * 0.25, space * 0.15);
          walk(Math.max(y + 6, inY));
          let shape, ox, w;
          if (which === 0) { shape = pose.h; w = S; ox = contentL + S * 0.5; }
          else { shape = pose.t; w = S * 0.86; ox = contentL + S * 1.12 + w * 0.5; }
          const P = (p) => [ox + p[0] * w, top + S * 0.5 + p[1] * w];
          sketch(shape, P, railX(f.band.bot - 2), f.band.bot - 2, f.band.bot - (top + S));
        });
        const yEnd = yFoot + 56;
        walk(yEnd - 30);
        cubic(pts, x, y, x, y + 15, cx + (which ? 2 : -2), yEnd - 15, cx + (which ? 2 : -2), yEnd);
      }

      // reveal positions: the scroll position at which each point is drawn
      const L = new Float32Array(pts.length), Y = new Float32Array(pts.length);
      let len = 0, Ymax = -Infinity, si = 0;
      for (let i = 0; i < pts.length; i++) {
        if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        L[i] = len;
        while (sketches[si] && i >= sketches[si].c) si += 1;
        const sk = sketches[si];
        if (sk && i >= sk.a && i < sk.c) {
          // the approach, then the drawing, take a fixed stretch of scroll, wherever they go
          const t = (i - sk.a) / (sk.c - sk.a);
          Y[i] = Math.max(Ymax, sk.from + t * sk.S * PACE);
        } else {
          Y[i] = Math.max(Ymax, pts[i][1]);
        }
        Ymax = Y[i];
      }
      return { pts, L, Y, total: len, marks };
    }

    // the amber line takes the same poses, in the same places, as the teal one
    poseN = 0;
    const lineA = route(0);
    poseN = 0; info.forEach((f) => { delete f._pose; });
    lines = [lineA, route(1)];
    docH = Math.max(document.documentElement.scrollHeight, yFoot + 120);
    svg.setAttribute("width", vw); svg.setAttribute("height", docH);
    svg.setAttribute("viewBox", `0 0 ${vw} ${docH}`);
    svg.style.height = docH + "px";
    [pathA, pathB].forEach((p, w) => {
      const pts = lines[w].pts;
      let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
      for (let i = 1; i < pts.length; i++) d += "L" + pts[i][0].toFixed(1) + " " + pts[i][1].toFixed(1);
      p.setAttribute("d", d);
      p.style.strokeDasharray = lines[w].total + " " + (lines[w].total + 10);
    });
    dotsA.textContent = "";
    dots = lines[0].marks.map((m) => {
      const c = el("circle", { cx: m.x.toFixed(1), cy: m.y.toFixed(1), r: m.tip ? 2.6 : 2, class: m.tip ? "tipdot" : "" });
      dotsA.append(c);
      return { c, L: lines[0].L[m.at], on: false };
    });
    built = true;
    shown = [-1, -1];
    if (reduced) { draw(true); }
  }

  /* ------------------------------------------------------------ scroll → length */
  const lenAt = (ln, Yq) => {
    const { Y, L } = ln; let lo = 0, hi = Y.length - 1;
    if (Yq <= Y[0]) return 0;
    if (Yq >= Y[hi]) return ln.total;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Y[m] < Yq) lo = m; else hi = m; }
    const t = (Yq - Y[lo]) / Math.max(1e-3, Y[hi] - Y[lo]);
    return L[lo] + (L[hi] - L[lo]) * t;
  };
  const ptAt = (ln, l) => {
    const { L, pts } = ln; let lo = 0, hi = L.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] < l) lo = m; else hi = m; }
    const t = (l - L[lo]) / Math.max(1e-3, L[hi] - L[lo]);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
  };
  let shown = [-1, -1], raf = 0, lastT = 0;
  function draw(full) {
    if (!built) return;
    const tipY = window.scrollY + window.innerHeight * TIP_AT;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let moving = false;
    [[pathA, tipA], [pathB, tipB]].forEach(([p, tip], w) => {
      const ln = lines[w];
      const want = full || atEnd ? ln.total : lenAt(ln, tipY);
      let cur = shown[w] < 0 ? want : shown[w];
      const now = performance.now(), dt = lastT ? Math.min(64, now - lastT) : 16.7;
      cur += (want - cur) * (1 - Math.pow(1 - 0.18, dt / 16.7));
      if (Math.abs(want - cur) < 0.4) cur = want; else moving = true;
      shown[w] = cur;
      p.style.strokeDashoffset = (ln.total - cur).toFixed(1);
      const end = cur >= ln.total - 0.5 || cur <= 0.5;
      tip.style.opacity = end || full ? 0 : 1;
      if (!end) { const [x, y] = ptAt(ln, cur); tip.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`); }
    });
    lastT = performance.now();
    for (const d of dots) { const on = shown[0] >= d.L - 0.5; if (on !== d.on) { d.on = on; d.c.classList.toggle("on", on); } }
    return moving;
  }
  const loop = () => { const moving = draw(false); raf = moving ? requestAnimationFrame(loop) : 0; if (!moving) lastT = 0; };
  const kick = () => { if (!raf && !reduced) raf = requestAnimationFrame(loop); };
  window.addEventListener("scroll", kick, { passive: true });

  /* ------------------------------------------------------------ (re)build */
  let timer = 0, lastW = 0, lastH = 0;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = document.documentElement.clientWidth, h = document.documentElement.scrollHeight;
      if (w === lastW && h === lastH && built) return;
      lastW = w; lastH = h;
      build(); reduced ? draw(true) : kick();
    }, 120);
  };
  if ("ResizeObserver" in window) new ResizeObserver(rebuild).observe(document.body);
  window.addEventListener("resize", rebuild);
  window.addEventListener("load", rebuild);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
  build(); reduced ? draw(true) : kick();
  window.THREAD = { rebuild: () => { build(); kick(); } };
})();
