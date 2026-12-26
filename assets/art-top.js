/* The top of the art-movement page: the 2015 streamgraph standing up, and the colours of painting
   through time. No library.
   - streamgraph: colour/streamgraph-2015/data.js (window.STREAM_2015, the 2015 file as it is), same
     order, same centring and same curve as the 2015 page; only turned, so the movements read downwards.
     It comes in once, one colour at a time, each at its own speed (the sway is drawing, the final shape
     is the data), then the chart itself takes over and answers to the pointer
   - the example works: assets/data/stream-examples.json, public domain and CC0, asked for on the first
     hover (scripts/atlas/origin/stream_examples.py in the art-movement-recognition repository)
   - time: atlas/data/time.json, time_bins.bin, time_clouds.bin, the files of the Atlas's Cloud room.
     The cloud stops at periods; what is between two stops is drawing, not data
   Plays only while on screen; under reduced motion it waits for the visitor and nothing turns. */
(() => {
  "use strict";
  const root = document.querySelector("[data-art-top]");
  if (!root) return;
  const pt = document.documentElement.lang.startsWith("pt"), locale = pt ? "pt-BR" : "en-GB";
  const T = pt
    ? { play: "Tocar", pause: "Pausar", time: "Período", sample: (w, a) => `${w} obras de ${a} artistas`, upTo: "até 0,1%", none: "Sem obra em domínio público desta cor.", again: "Rever a animação", count: (n, all) => `${n} de ${all} cores`, skip: "Pular", today: "Exemplo do acervo de hoje: as imagens de 2015 se perderam.", other: (m) => `Exemplo em outro movimento, ${m}: neste não há obra em domínio público desta cor.`, failed: "Os dados não carregaram. A animação também está no Atlas." }
    : { play: "Play", pause: "Pause", time: "Period", sample: (w, a) => `${w} works by ${a} artists`, upTo: "up to 0.1%", none: "No public-domain work of this colour.", again: "Play again", count: (n, all) => `${n} of ${all} colours`, skip: "Skip", today: "Example from today's collection: the 2015 images are lost.", other: (m) => `Example from another movement, ${m}: this one has no public-domain work of this colour.`, failed: "The data did not load. The animation is also in the Atlas." };
  const NAMES = {"Prehistory": "Pré-história", "Antiquity": "Antiguidade", "Gothic": "Gótico", "Renaissance": "Renascimento", "Chinese Modern": "Chinês moderno", "Mannerism": "Maneirismo", "Baroque": "Barroco", "Rococo": "Rococó", "Neoclassicism": "Neoclassicismo", "Romanticism": "Romantismo", "Realism": "Realismo", "Impressionism": "Impressionismo", "Symbolism": "Simbolismo", "Post-Impressionism": "Pós-impressionismo", "Neo-Impressionism": "Neoimpressionismo", "Art Nouveau": "Art Nouveau", "Russian Avant-garde": "Vanguarda russa", "Fauvism": "Fauvismo", "Expressionism": "Expressionismo", "Cubism": "Cubismo", "Futurism": "Futurismo", "Dada": "Dadaísmo", "De Stijl": "De Stijl", "Surrealism": "Surrealismo", "Abstract Expressionism": "Expressionismo abstrato", "Pop Art": "Pop art", "Op Art": "Op art", "Graffiti": "Grafite", "Hyperrealism": "Hiper-realismo"};
  const script = document.currentScript.src, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const int = (n) => n.toLocaleString(locale);
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  /* What was happening: [year, text, where on the 2015 axis (its movements have an order, not dates)] */
  const MARKS = (pt ? [
    [1435, "Alberti descreve a perspectiva linear em um tratado", 2.5], [1789, "Revolução Francesa", 8],
    [1826, "O azul ultramarino passa a ser feito em laboratório"], [1839, "A fotografia é anunciada em Paris", 9.5], [1841, "A tinta a óleo ganha o tubo de metal"],
    [1874, "Primeira exposição dos impressionistas", 11], [1914, "Começa a Primeira Guerra", 20.5], [1917, "Revolução Russa"],
    [1937, "O nazismo expõe a arte moderna como “degenerada”", 22.6], [1945, "Fim da Segunda Guerra", 23.5], [1969, "Pintores copiam fotografias: o fotorrealismo ganha nome", 28], [1989, "Cai o Muro de Berlim"],
  ] : [
    [1435, "Alberti describes linear perspective in a treatise", 2.5], [1789, "French Revolution", 8],
    [1826, "Ultramarine blue starts to be made in a laboratory"], [1839, "Photography is announced in Paris", 9.5], [1841, "Oil paint gets the metal tube"],
    [1874, "First exhibition of the Impressionists", 11], [1914, "The First World War begins", 20.5], [1917, "Russian Revolution"],
    [1937, "The Nazis exhibit modern art as “degenerate”", 22.6], [1945, "The Second World War ends", 23.5], [1969, "Painters copy photographs: Photorealism gets its name", 28], [1989, "The Berlin Wall falls"],
  ]).map(([year, text, at]) => ({ year, text, at }));

  /* ------------------------------------------------------------ 2015 */
  const RAIN = 11000, FALL = [1500, 4400]; // ms over which the colours set off; the fastest and the slowest descent
  const TAIL = 2.4, BACK = 9, SWING = 0.045; // movements a head takes to swell, and its sway to die down; the sway, in widths
  const FINE = 5; // points per movement along the curve

  /* the short addresses of stream-examples.json */
  const COMMONS = "https://commons.wikimedia.org/wiki/File:", THUMB = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
  function picture(short) {
    const at = short.indexOf(":"), kind = short.slice(0, at), rest = short.slice(at + 1), name = rest.split("/")[2];
    if (kind === "t") return [`${THUMB}${rest}/250px-${name}`, COMMONS + name];
    if (kind === "T") return [THUMB + rest, COMMONS + name];
    if (kind === "o") return [`https://upload.wikimedia.org/wikipedia/commons/${rest}`, COMMONS + name];
    return [kind === "m" ? rest.slice(rest.indexOf("|") + 1) : rest, null];
  }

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
    const marks = MARKS.filter((m) => m.at !== undefined).map((m) => {
      const e = el("g", { class: "mark" }, svg);
      return { ...m, e, dash: el("line", {}, e), tag: Object.assign(el("text", { "text-anchor": "end", dy: ".35em" }, e), { textContent: m.year }) };
    });
    let ys = [], left = 0, width = 0, fine = null;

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
      width = W - left - 40; // the years stand on the right
      const step = (H - 20) / (M - 1), mid = left + width / 2, k = width / most;
      ys = names.map((_, j) => 10 + j * step);
      layers.forEach(([lo, hi], i) => {
        const a = ys.map((y, j) => [mid + hi[j] * k, y]), b = ys.map((y, j) => [mid + lo[j] * k, y]).reverse();
        paths[i].setAttribute("d", `M${a[0].map((v) => v.toFixed(1)).join(" ")}${curve(a)}L${b[0].map((v) => v.toFixed(1)).join(" ")}${curve(b)}Z`);
      });
      labels.forEach((e, j) => { e.setAttribute("x", left - 14); e.setAttribute("y", ys[j]); });
      for (const { at, dash, tag } of marks) {
        const y = 10 + at * step;
        for (const [a, b] of [["x1", left], ["x2", W - 34], ["y1", y], ["y2", y]]) dash.setAttribute(a, b);
        tag.setAttribute("x", W); tag.setAttribute("y", y);
      }
      /* the same curves as points: one row per edge between two colours */
      const edges = [layers[0][0], ...layers.map((l) => l[1])], at = (v, i) => v[Math.min(M - 1, Math.max(0, i))], n = (M - 1) * FINE + 1;
      const along = (v, s) => {
        const i = Math.min(M - 2, Math.floor(s / FINE)), t = s / FINE - i, u = 1 - t, a = v[i], b = v[i + 1];
        return u * u * u * a + 3 * u * u * t * (a + 0.15 * (b - at(v, i - 1))) + 3 * u * t * t * (b - 0.15 * (at(v, i + 2) - a)) + t * t * t * b;
      };
      fine = { W, H, mid, n, y: Float32Array.from({ length: n }, (_, s) => along(ys, s)), x: edges.map((e) => { const v = e.map((q) => q * k); return Float32Array.from({ length: n }, (_, s) => along(v, s)); }) };
    }

    /* ---- the waves */
    /* two sheets: what has come to rest is drawn once on the first, only the moving ends again and again on the second */
    const sheets = [make("canvas"), make("canvas")], [rest, pen] = sheets.map((c) => c.getContext("2d")), button = make("button", "", T.skip), said = make("span");
    sheets.forEach((c) => c.setAttribute("aria-hidden", "true"));
    button.type = "button";
    let run = 0, clock = 0, before = 0, playing = false, seen = false, bands = [], landed = 0;
    const weight = D.values.map((v) => v.reduce((a, b) => a + b));
    /* wide colours tend to come first, so they set the shape and the thin ones run down between them */
    function deal() {
      const rank = weight.map((w, k) => [w * (0.15 + Math.random()), k]).sort((p, q) => q[0] - p[0]);
      bands = rank.map(([, k], i) => ({ k, start: RAIN * (i / rank.length) ** 0.62, fall: FALL[0] + (FALL[1] - FALL[0]) * Math.random(), turn: Math.random() * 6.28, sway: 0.5 + Math.random(), still: 0 }));
    }
    function thread(cx, { k, turn, sway }, front, from, until) {
      if (until - from < 2) return;
      const { mid, y, x } = fine, calmer = Math.max(0, 1 - Math.max(0, front - (M - 1)) / TAIL) ** 2, back = [];
      cx.fillStyle = D.colours[k];
      cx.beginPath();
      for (let s = from; s < until; s++) {
        const d = Math.max(0, front - s / FINE), g = Math.min(1, d / TAIL), grow = g * g * (3 - 2 * g), far = Math.max(0, 1 - d / BACK) ** 1.5;
        const a = x[k][s], b = x[k + 1][s], half = Math.max((b - a) / 2, 0.9 * far) * grow + 0.3;
        const c = mid + (a + b) / 2 + width * SWING * sway * far * calmer * Math.sin(s / FINE * 0.8 - clock * 0.0026 + turn);
        cx.lineTo(c - half, y[s]);
        back.push(c + half);
      }
      for (let s = until - 1; s >= from; s--) cx.lineTo(back[s - from], y[s]);
      cx.closePath();
      cx.fill();
    }
    function step(time) {
      run = 0;
      if (!playing || !seen || document.hidden) return;
      const ms = Math.min(120, time - before);
      before = time; clock += ms;
      if (fine) {
        const { W, H, n } = fine, dpr = Math.min(1.5, devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr);
        if (rest.canvas.width !== w || rest.canvas.height !== h) {
          for (const c of sheets) { c.width = w; c.height = h; c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); }
          for (const b of bands) { b.still = 0; if (b.done) thread(rest, b, 2 * M, 0, n); }
        }
        pen.clearRect(0, 0, W, H);
        let lead = -1, count = 0;
        for (const b of bands) {
          const front = ((clock - b.start) / b.fall) * (M - 1);
          if (front <= 0) continue;
          count++;
          lead = Math.max(lead, front);
          if (b.done) continue;
          b.done = front >= M - 1 + TAIL;
          const still = b.done ? n : Math.max(0, Math.floor((front - BACK) * FINE));
          if (still > b.still + 1) { thread(rest, b, b.done ? 2 * M : front, Math.max(0, b.still - 1), still); b.still = still - 1; }
          if (b.done) landed++;
          else thread(pen, b, front, b.still, Math.min(n, Math.ceil(front * FINE) + 1));
        }
        labels.forEach((e, j) => e.classList.toggle("wait", j > lead));
        for (const m of marks) m.e.classList.toggle("wait", m.at > lead);
        said.textContent = T.count(count, bands.length);
        if (landed === bands.length) return finish();
      }
      run = requestAnimationFrame(step);
    }
    function go() { if (playing && !run && seen) { before = performance.now(); run = requestAnimationFrame(step); } }
    function finish() {
      playing = false;
      host.classList.remove("pouring");
      [...labels, ...marks.map((m) => m.e)].forEach((e) => e.classList.remove("on", "wait"));
      button.textContent = T.again;
      readout.replaceChildren(button);
    }
    function pour() {
      leave();
      deal();
      clock = 0; landed = 0; playing = true;
      rest.canvas.width = 0; // both sheets start clean
      host.classList.add("pouring");
      button.textContent = T.skip;
      readout.replaceChildren(said, button);
      go();
    }
    button.addEventListener("click", () => (playing ? finish() : pour()));

    /* ---- the work under the pointer */
    const tip = make("div", "top-tip"), chip = make("i"), what = make("p"), shot = make("img"), line1 = make("p", "tip-work"), line2 = make("p", "tip-note");
    tip.hidden = true;
    shot.referrerPolicy = "no-referrer"; shot.alt = "";
    what.append(chip, make("b"), document.createTextNode(""));
    tip.append(what, shot, line1, line2);
    shot.addEventListener("error", () => { shot.hidden = true; });
    let examples = null, asked = null, late = 0, key = "", last = null;
    const load = () => (asked ||= fetch(new URL("data/stream-examples.json", script)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { examples = d; }).catch((e) => console.error(e)));
    function example(k, j) {
      if (!examples) { shot.hidden = true; line1.textContent = line2.textContent = ""; return; }
      /* most of the 20th century is in copyright: then the closest movement that has a work of this colour */
      const row = examples.at[k], near = row.map((w, i) => i).filter((i) => row[i] >= 0).sort((a, b) => Math.abs(a - j) - Math.abs(b - j))[0], w = examples.works[row[near]];
      shot.hidden = true;
      if (!w || D.values[k][j] <= 0.001) { line1.textContent = ""; line2.textContent = w ? "" : T.none; return; }
      line1.textContent = [w[0], w[1], w[2] || ""].filter(Boolean).join(" · ");
      line2.textContent = near === j ? T.today : T.other(names[near]);
      clearTimeout(late);
      late = setTimeout(() => { shot.src = picture(w[3])[0]; shot.hidden = false; }, 90); // not one request per colour crossed
    }
    shot.addEventListener("load", () => { if (last) place(last); }); // the picture makes the note taller
    function place(ev) {
      last = ev;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let x = ev.clientX + 16, y = ev.clientY + 16;
      if (x + w > innerWidth - 8) x = Math.max(8, ev.clientX - w - 16);
      if (y + h > innerHeight - 8) y = Math.max(8, innerHeight - h - 8);
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    function leave() {
      svg.classList.remove("lit");
      svg.querySelectorAll(".on").forEach((e) => e.classList.remove("on"));
      tip.hidden = true;
      key = "";
      clearTimeout(late);
    }
    function point(ev) {
      const mark = marks.find((m) => m.e.contains(ev.target));
      if (mark) {
        leave();
        mark.e.classList.add("on");
        chip.style.display = "none"; what.children[1].textContent = mark.year; what.lastChild.data = ""; shot.hidden = true;
        line1.textContent = mark.text; line2.textContent = "";
        tip.hidden = false;
        return place(ev);
      }
      if (playing) return;
      chip.style.display = "";
      const k = ev.target.dataset && ev.target.dataset.k;
      if (k === undefined) return leave();
      const y = ev.clientY - svg.getBoundingClientRect().top;
      const j = ys.reduce((best, v, i) => (Math.abs(v - y) < Math.abs(ys[best] - y) ? i : best), 0), v = D.values[k][j];
      if (key !== `${k}:${j}`) {
        leave();
        key = `${k}:${j}`;
        svg.classList.add("lit");
        paths[k].classList.add("on");
        labels[j].classList.add("on");
        for (const [a, b] of [["x1", left], ["x2", left + width], ["y1", ys[j]], ["y2", ys[j]]]) line.setAttribute(a, b);
        chip.style.background = D.colours[k];
        what.children[1].textContent = names[j];
        /* the 2015 file wrote zero as 0.001 */
        what.lastChild.data = v <= 0.001 ? T.upTo : `${(v * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
        const mine = key;
        example(k, j);
        if (!examples) load().then(() => { if (key === mine && examples) { example(k, j); place(ev); } });
        tip.hidden = false;
      }
      place(ev);
    }
    host.addEventListener("pointermove", point);
    host.addEventListener("pointerdown", point);
    host.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") leave(); });
    document.addEventListener("pointerdown", (ev) => { if (!host.contains(ev.target)) leave(); });
    addEventListener("scroll", leave, { passive: true });
    host.append(...sheets);
    document.body.append(tip);
    new ResizeObserver(draw).observe(host);
    document.fonts && document.fonts.ready.then(draw);
    draw();
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: 0.2 }).observe(host);
    document.addEventListener("visibilitychange", go);
    if (calm.matches) finish(); else pour();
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
  const READ = 1100; // ms more on a period for each event to read, up to two
  const HOLD = 4200, TURN = 0.00011; // ms on the last period, radians per ms

  async function years(host, bar) {
    const canvas = host.querySelector("canvas"), when = host.querySelector("b"), who = host.querySelector("span");
    const events = make("ul", "top-events");
    canvas.after(events);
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
      const here = MARKS.filter((m) => m.year >= p.from && m.year <= p.to);
      events.replaceChildren(...here.map((m) => { const e = make("li"); e.append(make("b", "", String(m.year)), ` ${m.text}`); return e; }));
      slider.value = k;
      slider.setAttribute("aria-valuetext", `${when.textContent}, ${who.textContent}${here.map((m) => `. ${m.year}: ${m.text}`).join("")}`);
    }
    function show(k, ms) { say(k); aim(row(k), calm.matches ? 0 : ms); }
    function next() {
      if (stage === "empty") { stage = "years"; show(0, PACE); wait = 0; return; }
      if (period < last) { show(period + 1, info.periods[period + 1].from < SLOW_FROM ? QUICK : PACE); wait = calm.matches ? PACE : period === last ? HOLD : events.childElementCount ? READ * Math.min(2, events.childElementCount) : 0; return; }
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

  /* ------------------------------------------------------------ how much of the world painting shows */
  for (const box of document.querySelectorAll("[data-decades]")) {
    const say = box.querySelector(".decades-say"), bars = [...box.querySelectorAll(".decades-bars li")];
    const show = (li) => { bars.forEach((b) => b.classList.toggle("on", b === li)); say.textContent = li.querySelector("span").textContent; };
    for (const li of bars) for (const e of ["pointerenter", "pointerdown", "focus"]) li.addEventListener(e, () => show(li));
    show(bars[10]);
  }
})();
