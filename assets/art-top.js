/* The top of the art-movement page: the 2015 streamgraph standing up, and the colours of painting
   through time. No library.
   - streamgraph: colour/streamgraph-2015/data.js (window.STREAM_2015, the 2015 file as it is), same
     order, same centring and same curve as the 2015 page; only turned, so the movements read downwards
   - time: atlas/data/time.json, time_bins.bin, time_clouds.bin, the files of the Atlas's Cloud room.
     The cloud stops at periods; what is between two stops is drawing, not data
   Plays only while on screen; under reduced motion it waits for the visitor and nothing turns. */
(() => {
  "use strict";
  const root = document.querySelector("[data-art-top]");
  if (!root) return;
  const pt = document.documentElement.lang.startsWith("pt"), locale = pt ? "pt-BR" : "en-GB";
  const T = pt
    ? { play: "Tocar", pause: "Pausar", time: "Período", sample: (w, a) => `${w} obras de ${a} artistas`, upTo: "até 0,1%", failed: "Os dados não carregaram. A animação também está no Atlas." }
    : { play: "Play", pause: "Pause", time: "Period", sample: (w, a) => `${w} works by ${a} artists`, upTo: "up to 0.1%", failed: "The data did not load. The animation is also in the Atlas." };
  const NAMES = {"Prehistory": "Pré-história", "Antiquity": "Antiguidade", "Gothic": "Gótico", "Renaissance": "Renascimento", "Chinese Modern": "Chinês moderno", "Mannerism": "Maneirismo", "Baroque": "Barroco", "Rococo": "Rococó", "Neoclassicism": "Neoclassicismo", "Romanticism": "Romantismo", "Realism": "Realismo", "Impressionism": "Impressionismo", "Symbolism": "Simbolismo", "Post-Impressionism": "Pós-impressionismo", "Neo-Impressionism": "Neoimpressionismo", "Art Nouveau": "Art Nouveau", "Russian Avant-garde": "Vanguarda russa", "Fauvism": "Fauvismo", "Expressionism": "Expressionismo", "Cubism": "Cubismo", "Futurism": "Futurismo", "Dada": "Dadaísmo", "De Stijl": "De Stijl", "Surrealism": "Surrealismo", "Abstract Expressionism": "Expressionismo abstrato", "Pop Art": "Pop art", "Op Art": "Op art", "Graffiti": "Grafite", "Hyperrealism": "Hiper-realismo"};
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const int = (n) => n.toLocaleString(locale);

  /* ------------------------------------------------------------ 2015 */
  function streamgraph(host, readout) {
    const D = window.STREAM_2015;
    if (!D) return;
    const NS = "http://www.w3.org/2000/svg", M = D.movements.length;
    const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
    const names = D.movements.map((m) => (pt ? NAMES[m.name] || m.name : m.name));
    const totals = D.movements.map((_, j) => D.values.reduce((s, v) => s + v[j], 0)), most = Math.max(...totals);
    let edge = totals.map((t) => -t / 2);
    const layers = D.values.map((row) => { const lo = edge; edge = lo.map((v, j) => v + row[j]); return [lo, edge]; });
    const svg = el("svg", { "aria-hidden": "true" }, host), g = el("g", { class: "layers" }, svg);
    const paths = D.colours.map((c, k) => el("path", { fill: c, "data-k": k }, g));
    const line = el("line", { class: "marker" }, svg);
    const labels = names.map((n) => { const e = el("text", { "text-anchor": "end", dy: ".35em" }, svg); e.textContent = n; return e; });
    let ys = [], left = 0, width = 0;

    /* d3 v2 "cardinal", tension 0.7, as in 2015 */
    const curve = (p) => {
      const at = (k) => p[Math.min(p.length - 1, Math.max(0, k))], pull = (i) => [0, 1].map((d) => 0.15 * (at(i + 1)[d] - at(i - 1)[d]));
      return p.slice(1).map((q, i) => { const a = pull(i), b = pull(i + 1); return "C" + [p[i][0] + a[0], p[i][1] + a[1], q[0] - b[0], q[1] - b[1], q[0], q[1]].map((v) => v.toFixed(1)).join(" "); }).join("");
    };
    function draw() {
      const W = host.clientWidth, H = host.clientHeight;
      if (W < 60 || H < 60) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      left = Math.max(...labels.map((e) => e.getComputedTextLength())) + 14;
      width = W - left;
      const step = (H - 20) / (M - 1), mid = left + width / 2, k = width / most;
      ys = names.map((_, j) => 10 + j * step);
      layers.forEach(([lo, hi], i) => {
        const a = ys.map((y, j) => [mid + hi[j] * k, y]), b = ys.map((y, j) => [mid + lo[j] * k, y]).reverse();
        paths[i].setAttribute("d", `M${a[0].map((v) => v.toFixed(1)).join(" ")}${curve(a)}L${b[0].map((v) => v.toFixed(1)).join(" ")}${curve(b)}Z`);
      });
      labels.forEach((e, j) => { e.setAttribute("x", left - 14); e.setAttribute("y", ys[j]); });
    }
    function leave() {
      svg.classList.remove("lit");
      svg.querySelectorAll(".on").forEach((e) => e.classList.remove("on"));
      readout.replaceChildren();
    }
    host.addEventListener("pointermove", (ev) => {
      const k = ev.target.dataset && ev.target.dataset.k;
      if (k === undefined) return leave();
      const y = ev.clientY - svg.getBoundingClientRect().top;
      const j = ys.reduce((best, v, i) => (Math.abs(v - y) < Math.abs(ys[best] - y) ? i : best), 0), v = D.values[k][j];
      leave();
      svg.classList.add("lit");
      paths[k].classList.add("on");
      labels[j].classList.add("on");
      for (const [a, b] of [["x1", left], ["x2", left + width], ["y1", ys[j]], ["y2", ys[j]]]) line.setAttribute(a, b);
      const chip = document.createElement("i");
      chip.style.background = D.colours[k];
      /* the 2015 file wrote zero as 0.001 */
      const share = v <= 0.001 ? T.upTo : `${(v * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
      readout.append(chip, `${names[j]}: ${share}`);
    });
    host.addEventListener("pointerleave", leave);
    new ResizeObserver(draw).observe(host);
    document.fonts && document.fonts.ready.then(draw);
    draw();
  }

  /* ------------------------------------------------------------ OKLab (Björn Ottosson, 2020) */
  const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  function toLab(r, g, b) {
    [r, g, b] = [r, g, b].map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function toRgb(L, a, b) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
      .map((c) => Math.round(255 * gamma(Math.min(1, Math.max(0, c)))));
  }

  /* ------------------------------------------------------------ the years */
  const AREA = 0.36, SPREAD = 1.6, FAR = 2.75, PITCH = 0.2, ZOOM = 1.25; // as in the Atlas (rooms/cloud/layer.js)
  const PACE = 1100, QUICK = 340, SLOW_FROM = 1900; // ms per period; little changes before 1900, so those pass quickly
  const HOLD = 4200, TURN = 0.00011; // ms on the last period, radians per ms

  async function years(host, bar) {
    const canvas = host.querySelector("canvas"), when = host.querySelector("b"), who = host.querySelector("span");
    const play = bar.querySelector("button"), slider = bar.querySelector("input");
    const base = root.dataset.atlas + "data/";
    const get = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r[as](); };
    let info, bins, clouds;
    try {
      const [a, b, c] = await Promise.all([get("time.json", "json"), get("time_bins.bin", "arrayBuffer"), get("time_clouds.bin", "arrayBuffer")]);
      [info, bins, clouds] = [a, new Float32Array(b), new Float32Array(c)];
    } catch (e) {
      console.error(e);
      who.textContent = T.failed;
      return;
    }
    const n = bins.length / 3, last = info.periods.length - 1, cx = canvas.getContext("2d");
    const pos = new Float32Array(n * 3), css = [], rim = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) {
      const [L, a, b] = bins.subarray(i * 3, i * 3 + 3), rgb = toRgb(L, a, b);
      pos.set([a * SPREAD, L - 0.5, -b * SPREAD], i * 3);
      css.push(`rgb(${rgb.join(" ")})`);
      rim[i] = L > 0.86 ? 0.34 : 0.14; // a hairline keeps a pale dot visible on the pale page
    }
    const edges = []; // the solid of every colour a screen can show, as an outline
    for (let axis = 0; axis < 3; axis++) for (const p of [0, 1]) for (const q of [0, 1]) {
      edges.push(Array.from({ length: 13 }, (_, s) => { const c = [p, q]; c.splice(axis, 0, s / 12); const [L, a, b] = toLab(...c); return [a * SPREAD, L - 0.5, -b * SPREAD]; }));
    }

    const none = new Float32Array(n), row = (k) => clouds.subarray(k * n, k * n + n);
    let from = none, to = none, now = new Float32Array(n), t = 1, span = 1, period = 0, yaw = 0.62;
    let playing = !calm.matches, seen = false, wait = 0, before = 0, frame = 0, W = 0, H = 0, stage = "years";
    const depth = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n), S = new Float32Array(n);

    function resize() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (W && H) paint();
    }
    function paint() {
      const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(PITCH), sp = Math.sin(PITCH), f = Math.min(H * ZOOM, W * 1.1) / 2 / Math.tan((13 * Math.PI) / 180), ox = W / 2, oy = H / 2 + H * 0.05;
      const at = (x, y, z) => { const x1 = ca * x + sa * z, z1 = ca * z - sa * x, y2 = cp * y - sp * z1, d = FAR - (sp * y + cp * z1), k = f / d; return [ox + x1 * k, oy - y2 * k, k, d]; };
      cx.clearRect(0, 0, W, H);
      cx.lineWidth = 1;
      cx.strokeStyle = "rgb(20 28 32 / .2)";
      cx.beginPath();
      for (const e of edges) e.forEach((p, i) => { const [x, y] = at(...p); if (i) cx.lineTo(x, y); else cx.moveTo(x, y); });
      cx.stroke();
      for (let i = 0; i < n; i++) [X[i], Y[i], S[i], depth[i]] = at(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      order.sort((i, j) => depth[j] - depth[i]);
      for (const i of order) {
        const w = now[i];
        if (w < 4e-6) continue;
        const r = Math.max(0.7, AREA * Math.sqrt(w) * S[i]);
        cx.fillStyle = css[i];
        if (r < 1.2) { cx.fillRect(X[i] - r, Y[i] - r, 2 * r, 2 * r); continue; }
        cx.beginPath();
        cx.arc(X[i], Y[i], r, 0, 6.2832);
        cx.fill();
        if (r > 2.2) { cx.strokeStyle = `rgb(20 28 32 / ${rim[i]})`; cx.stroke(); }
      }
    }
    function mix() { for (let i = 0; i < n; i++) now[i] = from[i] + (to[i] - from[i]) * t; }
    function aim(next, ms) { from = now.slice(); to = next; span = ms; t = ms ? 0 : 1; if (!ms) mix(); }
    function say(k) {
      const p = info.periods[k];
      period = k;
      when.textContent = `${p.from}–${p.to}`;
      who.textContent = T.sample(int(p.works), int(p.artists));
      slider.value = k;
      slider.setAttribute("aria-valuetext", `${when.textContent}, ${who.textContent}`);
    }
    function show(k, ms) { say(k); aim(row(k), calm.matches ? 0 : ms); }
    function next() {
      if (stage === "empty") { stage = "years"; show(0, PACE); wait = 0; return; }
      if (period < last) { show(period + 1, info.periods[period + 1].from < SLOW_FROM ? QUICK : PACE); wait = calm.matches ? PACE : period === last ? HOLD : 0; return; }
      stage = "empty"; // empties, then fills again from the first period
      aim(none, calm.matches ? 0 : 700); wait = 0;
    }
    function tick(time) {
      frame = 0;
      const ms = Math.min(60, time - before);
      before = time;
      if (t < 1) { t = Math.min(1, t + ms / span); mix(); }
      else if (playing) { if (wait > 0) wait -= ms; else next(); }
      if (playing && !calm.matches && !held) yaw += ms * TURN;
      paint();
      run();
    }
    function run() { if (!frame && seen && !document.hidden && (playing || t < 1)) { frame = requestAnimationFrame(tick); } }
    function start() { before = performance.now(); run(); }
    function set(on) { playing = on; play.textContent = on ? T.pause : T.play; start(); }

    play.addEventListener("click", () => { if (!playing && period === last && stage === "years") wait = 0; set(!playing); });
    slider.addEventListener("input", () => { stage = "years"; wait = 0; set(false); show(+slider.value, 350); start(); if (calm.matches) paint(); });
    let held = null; // dragging sideways turns the cloud
    canvas.addEventListener("pointerdown", (e) => { held = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (held === null) return; yaw += (e.clientX - held) * 0.008; held = e.clientX; paint(); });
    for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held = null; });

    slider.max = last;
    slider.setAttribute("aria-label", T.time);
    bar.hidden = false;
    if (calm.matches) show(last, 0); else { say(0); aim(row(0), PACE); }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) start(); }, { threshold: 0.15 }).observe(host);
    document.addEventListener("visibilitychange", start);
    set(playing);
  }

  streamgraph(root.querySelector(".top-stream"), root.querySelector(".top-readout"));
  years(root.querySelector(".top-years"), root.querySelector(".top-bar"));
})();
