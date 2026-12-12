/* =====================================================================
   fio.js — the line that follows the scroll (vanilla, no dependencies).
   Adapted from the "site-fio-condutor" skill engine (thread.js): one organic
   line that leaves the text, draws a one-stroke sketch for each research topic,
   and ends by drawing the RK mark. Used on the Research page prototype.
   Original notes below are in Portuguese, as in the skill.

   thread.js — o motor da linha que segue o scroll (vanilla, sem dependências)

   Como funciona, em uma frase: construímos a rota inteira como uma polilinha
   densa (um ponto a cada ~5px) dentro de um SVG que cobre .t-body; guardamos
   uma tabela [comprimento, x, y]; a cada quadro convertemos "onde está a ponta
   na tela" (scrollY + tipAt × altura da janela) em "quanto da linha está
   desenhado" e aplicamos isso como stroke-dasharray.

   Tudo é configurável por window.THREAD_CONFIG (veja DEFAULTS).
   ===================================================================== */
(function () {
  "use strict";

  const DEFAULTS = {
    route: "meander",   // meander | wave | loops | circuit | straight
    bow: 0.045,         // quanto a linha se curva para LONGE do texto (fração da largura)
    waveAmp: 14,        // route "wave": amplitude (px) da ondulação sobre a rota
    waveLength: 180,    // route "wave": comprimento de onda (px)
    loopSize: 34,       // route "loops": raio do laço cursivo entre momentos (px)
    cornerRadius: 28,   // route "circuit": raio das curvas a 90°
    stroke: "solid",    // solid | stitch | dots | double
    width: 2,           // espessura da linha (px)
    gradient: false,    // true: a cor vai de --line (topo) a --accent-2 (fim)
    ghost: false,       // true: mostra a rota à frente, bem clara
    tip: "dot",         // dot | pulse | nib | none
    nodes: false,       // marcos na linha (um por momento; nas curvas do circuit) que acendem quando a ponta passa
    tipAt: 0.6,         // altura da ponta na tela: 0 topo, 1 base
    inertia: 0.16,      // 1 = cola no scroll; menor = a linha alcança o scroll com atraso macio
    sketches: true,     // desenha o ícone de traço único dos momentos com data-sketch
    sketchPace: 1,      // scroll consumido por desenho (× altura do desenho)
    sketchPick: "random", // com data-sketch="a|b|c": random = sorteia a cada visita · first = sempre o primeiro
    sketchSwap: true,   // quando o leitor volta e a linha desfaz o desenho, desenha outro da lista ao descer de novo
    wobble: 0.6,        // tremor de mão nos desenhos (0 = perfeito)
    ending: true,       // a linha termina desenhando a marca .t-mark
  };
  const cfg = Object.assign({}, DEFAULTS, window.THREAD_CONFIG || {});
  // pré-visualização: ?route=loops&stroke=stitch&tip=nib&nodes=1 sobrescreve a config (bom para comparar variações)
  new URLSearchParams(location.search).forEach((v, k) => {
    if (!(k in DEFAULTS)) return;
    const d = DEFAULTS[k];
    cfg[k] = typeof d === "number" ? +v : typeof d === "boolean" ? v === "1" || v === "true" : v;
  });

  /* ---------- desenhos de traço único (caixa 100×100). Cada "M" levanta a caneta;
     o salto até o próximo traço também é desenhado, então o fio nunca se rompe.
     Comece perto do canto superior esquerdo e termine perto do inferior esquerdo:
     é o lado que encara o fio (o motor espelha quando o desenho fica à esquerda). ---------- */
  const SKETCHES = {
    house: "M16 48 L50 18 L84 48 L84 88 L60 88 L60 64 L40 64 L40 88 L16 88 L16 48",
    heart: "M14 38 C12 18 36 12 50 30 C64 12 88 18 86 38 C84 56 66 70 50 86 C34 70 16 56 14 38",
    book: "M12 24 C24 20 38 22 50 30 C62 22 76 20 88 24 L88 80 C76 76 62 78 50 86 C38 78 24 76 12 80 L12 24 M50 30 L50 86",
    cloud: "M24 70 C12 70 8 58 14 50 C18 44 26 42 30 46 C30 32 42 24 54 28 C64 30 70 38 70 46 C80 42 92 50 88 62 C86 68 80 70 74 70 L24 70",
    leaf: "M18 82 C18 44 44 18 84 16 C84 56 60 82 18 82 L62 38 L18 82",
    bulb: "M42 70 C42 60 28 54 28 38 C28 24 38 14 50 14 C62 14 72 24 72 38 C72 54 58 60 58 70 L58 80 L42 80 L42 70 M46 88 L54 88",
    chat: "M14 22 L86 22 L86 66 L44 66 L26 82 L28 66 L14 66 L14 22 M30 38 L70 38 M58 50 L30 50",
    cube: "M16 32 L50 14 L84 32 L84 70 L50 88 L16 70 L16 32 L50 50 L84 32 M50 50 L50 88",
    spark: "M12 50 L42 42 L50 12 L58 42 L88 50 L58 58 L50 88 L42 58 L12 50",
    bars: "M12 14 L12 84 L88 84 M24 84 L24 60 L36 60 L36 84 M48 84 L48 44 L60 44 L60 84 M72 84 L72 28 L84 28 L84 84",
    sprout: "M50 88 L50 52 M50 64 C36 64 26 54 26 40 C40 40 50 50 50 64 M50 52 C50 36 62 26 76 26 C76 42 64 52 50 52",
    code: "M36 30 L16 50 L36 70 M44 78 L56 22 M64 30 L84 50 L64 70",
    circle: "M50 18 C72 18 84 34 82 54 C80 74 62 84 46 82 C28 80 16 64 20 46 C24 28 38 20 50 18",
  };
  /* research topics (caixa 100×100). Rings are drawn with arc(): a full circle from a start angle */
  const f1 = (v) => +v.toFixed(1);
  const at = (cx, cy, r, a) => `${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`;
  const arc = (cx, cy, r, a0) => {
    let s = ""; const k = 0.5523 * r;
    for (let q = 0; q < 4; q++) {
      const a = a0 + (q * Math.PI) / 2, b = a + Math.PI / 2;
      s += ` C${f1(cx + r * Math.cos(a) - k * Math.sin(a))} ${f1(cy + r * Math.sin(a) + k * Math.cos(a))} ${f1(cx + r * Math.cos(b) + k * Math.sin(b))} ${f1(cy + r * Math.sin(b) - k * Math.cos(b))} ${at(cx, cy, r, b)}`;
    }
    return s;
  };
  const net = (nodes, r) => nodes.map(([x, y], i) => {
    const prev = nodes[i - 1], a = prev ? Math.atan2(prev[1] - y, prev[0] - x) : Math.PI;
    return `${i ? "L" : "M"}${at(x, y, r, a)}${arc(x, y, r, a)}`;
  }).join(" ");
  Object.assign(SKETCHES, {
    // Libras: an open hand, and a hand signing with two fingers up
    hand: "M14 40 C18 34 26 36 30 46 L32 22 C32 15 40 15 40 22 L41 42 L42 13 C42 6 51 6 51 13 L51 42 L53 17 C53 10 62 10 62 17 L61 44 L65 30 C67 23 75 25 73 32 L69 62 C67 76 62 84 60 94 L34 94 C32 84 28 74 22 64 C17 56 13 47 14 40",
    handV: "M18 46 C22 40 30 42 32 52 L30 18 C30 11 38 11 39 18 L43 44 L49 16 C50 9 58 10 57 17 L53 46 C58 44 64 46 64 52 C66 48 74 50 72 58 L68 70 C66 82 62 88 60 96 L34 96 C32 86 26 76 22 66 C18 58 15 51 18 46",
    // the live demo: an eye (computer vision) and a laptop with its webcam
    eye: "M8 50 C24 26 76 26 92 50 C76 74 24 74 8 50 M64 50" + arc(50, 50, 14, 0),
    laptop: "M20 66 L20 22 L80 22 L80 66 L20 66 L8 82 L92 82 L80 66",
    // art: a framed landscape, and a palette
    frame: "M14 16 L86 16 L86 84 L14 84 L14 16 M14 68 L34 46 L50 62 L64 48 L86 70",
    palette: "M48 12 C24 12 8 28 8 50 C8 72 26 88 46 88 C56 88 58 80 54 74 C50 68 54 62 62 62 L74 62 C86 62 92 54 92 44 C92 26 72 12 48 12 M30 40" + arc(34, 40, 4, Math.PI),
    // pets: a sitting cat with its tail, and a cat's face
    cat: "M28 24 L42 38 C46 36 54 36 58 38 L72 24 L66 50 C76 60 76 78 66 92 C80 94 92 84 88 70 C86 64 80 66 82 72 M66 92 L34 92 C24 78 24 60 34 50 L28 24",
    catface: "M22 40 L20 12 L40 28 C46 26 54 26 60 28 L80 12 L78 40 C84 50 84 64 76 74 C68 84 32 84 24 74 C16 64 16 50 22 40",
    // the social network: a small signed graph, and two people
    graph: net([[20, 24], [76, 16], [84, 66], [28, 82], [20, 24]], 7),
    // work: a shield and a plug (safe OData), a checklist (evals), a tree and a page (SAP Notes),
    // a briefcase (client work), a trophy (talks and awards)
    shield: "M50 8 L84 20 C84 50 74 76 50 92 C26 76 16 50 16 20 L50 8 M34 50 L46 62 L68 38",
    plug: "M50 94 L50 72 M32 52 C32 64 40 72 50 72 C60 72 68 64 68 52 L68 38 L32 38 L32 52 M42 38 L42 16 M58 38 L58 16",
    check: "M14 20 L22 28 L34 14 M44 22 L86 22 M14 50 L22 58 L34 44 M44 52 L86 52 M14 80 L22 88 L34 74 M44 82 L74 82",
    tree: "M50 26" + arc(50, 18, 8, Math.PI / 2) + " L28 54" + arc(28, 62, 8, -Math.PI / 2) + " M50 26 L72 54" + arc(72, 62, 8, -Math.PI / 2) + " M24 70 L16 88 M32 70 L40 88",
    doc: "M24 10 L62 10 L78 26 L78 90 L24 90 L24 10 M62 10 L62 26 L78 26 M34 44 L68 44 M34 58 L68 58 M34 72 L56 72",
    briefcase: "M12 34 L88 34 L88 84 L12 84 L12 34 M38 34 L38 24 C38 20 40 18 44 18 L56 18 C60 18 62 20 62 24 L62 34 M12 54 L88 54 M46 54 L46 62 L54 62 L54 54",
    trophy: "M30 14 L70 14 L70 34 C70 50 60 58 50 58 C40 58 30 50 30 34 L30 14 M30 20 C16 20 16 40 32 42 M70 20 C84 20 84 40 68 42 M50 58 L50 74 M40 74 L60 74 L64 88 L36 88 L40 74",
    people: "M14 84 C14 66 24 58 34 58 C44 58 54 66 54 84 M24 38" + arc(34, 38, 10, Math.PI) + " M50 60 C54 56 60 54 66 54 C76 54 86 62 86 80 M56 34" + arc(66, 34, 10, Math.PI),
  });
  window.THREAD_SKETCHES = SKETCHES; // dá para registrar novos: THREAD_SKETCHES.rocket = "M..."

  const wrap = document.querySelector(".thread");
  if (!wrap) return;
  const intro = wrap.querySelector(".t-intro");
  const body = wrap.querySelector(".t-body");
  const moments = [...body.querySelectorAll(".t-m")];
  const end = body.querySelector(".t-end");
  const mark = end && cfg.ending ? end.querySelector(".t-mark") : null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- desenhos de cada momento: data-sketch="cloud|cube|code" é uma lista ----------
     Na carga sorteia um (evitando repetir o de outro momento); ao ser desfeito pelo scroll, troca por outro. */
  const pickFrom = (list, avoid) => { const pool = list.filter((k) => !avoid.includes(k)), src = pool.length ? pool : list; return src[Math.floor(Math.random() * src.length)]; };
  const SK = moments.map((n) => {
    const list = (n.dataset.sketch || "").split("|").map((s) => s.trim()).filter(Boolean);
    return list.length ? { list, cur: list[0], touched: false } : null;
  });
  if (cfg.sketchPick === "random") { const used = []; SK.forEach((s) => { if (!s) return; s.cur = pickFrom(s.list, used); used.push(s.cur); }); }
  const syncSketchAttr = () => moments.forEach((n, i) => { if (SK[i]) n.dataset.sketchNow = SK[i].cur.startsWith("M") ? "custom" : SK[i].cur; });
  syncSketchAttr();

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- o SVG ---------- */
  const svg = el("svg", { class: "t-line", "aria-hidden": "true" });
  const defs = el("defs");
  const grad = el("linearGradient", { id: "t-grad", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: 1000 });
  grad.append(el("stop", { offset: "0", class: "t-stop-a" }), el("stop", { offset: "1", class: "t-stop-b" }));
  const patterned = cfg.stroke !== "solid";
  const mask = el("mask", { id: "t-mask", maskUnits: "userSpaceOnUse" });
  const maskPath = el("path", { fill: "none", stroke: "#fff", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-width": cfg.width * 4 + 8 });
  mask.appendChild(maskPath);
  defs.append(grad, mask);
  const ghost = el("path", { class: "t-ghost" });
  const main = el("path", { class: "t-path" });
  const inner = cfg.stroke === "double" ? el("path", { class: "t-path t-inner" }) : null;
  const lineG = el("g");
  lineG.append(main); if (inner) lineG.append(inner);
  const nodesG = el("g", { class: "t-nodes" });
  const tip = el("g", { class: "t-tip" + (cfg.tip === "pulse" ? " pulse" : "") });
  if (cfg.tip === "nib") tip.append(el("path", { class: "t-tip-dot", d: "M11 0 L-5 -6 L-1.5 0 L-5 6 Z" }));
  else if (cfg.tip !== "none") tip.append(el("circle", { r: 14, class: "t-tip-ring" }), el("circle", { r: 5.5, class: "t-tip-dot" }));
  tip.style.opacity = 0;
  svg.append(defs);
  if (cfg.ghost) { svg.append(ghost); svg.classList.add("has-ghost"); }
  svg.append(lineG, nodesG, tip);
  body.insertBefore(svg, body.firstChild);

  // aparência do traço
  const strokeColor = cfg.gradient ? "url(#t-grad)" : null;
  if (strokeColor) main.style.stroke = strokeColor;
  body.style.setProperty("--line-w", cfg.width + "px");
  if (cfg.stroke === "stitch") main.setAttribute("stroke-dasharray", `${cfg.width * 5} ${cfg.width * 3.5}`);
  if (cfg.stroke === "dots") { main.setAttribute("stroke-dasharray", `0.1 ${cfg.width * 4.5}`); main.style.strokeWidth = cfg.width * 1.8 + "px"; }
  if (cfg.stroke === "double") { main.style.strokeWidth = cfg.width * 3.2 + "px"; inner.style.stroke = "var(--bg)"; inner.style.strokeWidth = cfg.width * 1.2 + "px"; }
  if (patterned) lineG.setAttribute("mask", "url(#t-mask)");

  /* ---------- curvas ---------- */
  // Catmull-Rom centrípeta (alpha 0.5): passa pelos pontos sem dar laços indesejados
  function catmull(pts, step = 5) {
    if (pts.length < 2) return pts.slice();
    const out = [pts[0]];
    const ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i], p2 = pts[i + 1];
      const p0 = pts[i - 1] || ext(p1, p2), p3 = pts[i + 2] || ext(p2, p1);
      const d = (a, b) => Math.pow(Math.max(hyp(a, b), 1e-3), 0.5);
      const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
      const n = Math.max(2, Math.ceil(hyp(p1, p2) / step));
      for (let s = 1; s <= n; s++) {
        const t = t1 + ((t2 - t1) * s) / n;
        const L = (a, b, ta, tb) => { const u = (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
        const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
        const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
        out.push(L(B1, B2, t1, t2));
      }
    }
    return out;
  }
  // polilinha ortogonal com cantos arredondados (route "circuit"); devolve também os cantos
  function ortho(c, r, step = 5) {
    const out = [c[0]], corners = [];
    const line = (a, b) => { const n = Math.max(1, Math.ceil(hyp(a, b) / step)); for (let s = 1; s <= n; s++) out.push([a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]); };
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1], b = c[i], nx = c[i + 1], last = out[out.length - 1];
      if (!nx) { line(last, b); break; }
      const d1 = hyp(a, b), d2 = hyp(b, nx);
      if (d1 < 0.5 || d2 < 0.5) continue;
      const rr = Math.min(r, d1 / 2, d2 / 2);
      const p = [b[0] - ((b[0] - a[0]) / d1) * rr, b[1] - ((b[1] - a[1]) / d1) * rr];
      const q = [b[0] + ((nx[0] - b[0]) / d2) * rr, b[1] + ((nx[1] - b[1]) / d2) * rr];
      line(last, p);
      const n = Math.max(4, Math.ceil(rr / 3));
      for (let s = 1; s <= n; s++) { const t = s / n, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
      corners.push(b);
    }
    return { pts: out, corners };
  }
  // laço cursivo (trocoide alongada): desce, enrola para cima e volta a descer
  function loop(P, r, side) {
    const a = r * 0.45, b = r, out = [];
    for (let k = 1; k <= 56; k++) { const th = (k / 56) * Math.PI * 2; out.push([P[0] + side * b * (1 - Math.cos(th)), P[1] + a * th + b * Math.sin(th)]); }
    return out;
  }
  // amostra um desenho (caixa 100) em pontos; espelha se preciso; tremor de mão
  const measure = el("svg", { "aria-hidden": "true" });
  measure.style.cssText = "position:absolute;width:0;height:0;visibility:hidden;pointer-events:none";
  document.body.appendChild(measure);
  function sketchPoints(key, flip, seed) {
    const d = SKETCHES[key] || (key && key.trim().startsWith("M") ? key : SKETCHES.circle);
    const strokes = d.split("M").filter((s) => s.trim()).map((s) => {
      const p = el("path", { d: "M" + s }); measure.appendChild(p);
      const L = p.getTotalLength(), n = Math.max(12, Math.round(L / 1.3)), pts = [];
      for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((i / n) * L); pts.push([flip ? 100 - q.x : q.x, q.y]); }
      measure.removeChild(p); return pts;
    });
    const dense = [];
    strokes.forEach((pts) => {
      if (dense.length) { const A = dense[dense.length - 1], B = pts[0], m = Math.max(1, Math.round(hyp(A, B) / 1.4)); for (let k = 1; k < m; k++) dense.push([A[0] + ((B[0] - A[0]) * k) / m, A[1] + ((B[1] - A[1]) * k) / m]); }
      pts.forEach((p) => dense.push(p));
    });
    let l = 0; const ph = seed % 6.28;
    return dense.map((q, i) => {
      if (i) l += hyp(dense[i - 1], q);
      const w = (v) => Math.sin(l * 0.1 + v) * 0.6 + Math.sin(l * 0.29 + v * 1.9) * 0.25;
      return [q[0] + w(ph) * cfg.wobble, q[1] + w(ph + 2.1) * cfg.wobble];
    });
  }

  /* ---------- geometria ---------- */
  let G = null; // { T, X, Y, Ys, total, nodes, yEnd, yDone, mark... }
  const rel = (r, bb) => ({ x: r.left - bb.left, y: r.top - bb.top, w: r.width, h: r.height });

  function build() {
    const W = body.clientWidth, H = body.offsetHeight, vh = innerHeight, small = W < 820;
    const bb = body.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    grad.setAttribute("y2", H);
    mask.setAttribute("x", -100); mask.setAttribute("y", -100); mask.setAttribute("width", W + 200); mask.setAttribute("height", H + 200);
    const cx = small ? 20 : W * 0.5;
    const route = cfg.route;

    const dense = [], kind = [], runs = [], cornerPts = [], nodeY = [];
    const push = (p, k = 0) => { const q = dense[dense.length - 1]; if (q && Math.abs(q[0] - p[0]) < 0.05 && Math.abs(q[1] - p[1]) < 0.05) return; dense.push(p); kind.push(k); };
    const addCurve = (pts) => catmull(pts).forEach((p) => push(p));
    const addOrtho = (pts) => { const o = ortho(pts, small ? 14 : cfg.cornerRadius); o.pts.forEach((p) => push(p)); cornerPts.push(...o.corners); };

    // onde a linha termina: o primeiro ponto da marca (ou o topo do bloco final)
    let startPt = end ? [cx, end.offsetTop + 30] : [cx, H - 40], markGeo = null;
    if (mark) {
      mark.style.transform = ""; markLast = -1; // mede sem a escala da animação
      const first = mark.querySelector(".draw");
      const vb = mark.viewBox.baseVal, mr = rel(mark.getBoundingClientRect(), bb), k = mr.w / vb.width;
      const m = (first.getAttribute("d") || "").match(/^\s*M\s*([-\d.]+)[ ,]+([-\d.]+)/i);
      const sx = m ? +m[1] : vb.x + vb.width / 2, sy = m ? +m[2] : vb.y;
      startPt = [mr.x + (sx - vb.x) * k, mr.y + (sy - vb.y) * k];
      markGeo = { x: mr.x, y: mr.y, k, vb, h: mr.h, ox: (sx - vb.x) / vb.width, oy: (sy - vb.y) / vb.height };
    }

    const ortho_ = route === "circuit";
    let cur = ortho_ ? (small ? [[W / 2, 0], [W / 2, 60], [cx, 60]] : [[cx, 0]]) : (small ? [[W / 2, 0], [W / 2, 70]] : [[cx, 0]]);
    const flush = () => { if (cur.length > 1) (ortho_ ? addOrtho : addCurve)(cur); };

    moments.forEach((n, i) => {
      const y = n.offsetTop + n.offsetHeight / 2, left = !n.classList.contains("right");
      const sk = SK[i], art = cfg.sketches && sk ? n.querySelector(".t-art") : null;
      const lastY = cur[cur.length - 1][1];
      if (art) {
        // sai da linha, desenha o ícone num traço só, volta
        const a = rel(art.getBoundingClientRect(), bb), flip = !small && a.x + a.w / 2 < cx;
        const px = sketchPoints(sk.cur, flip, sk.cur.length * 1.7 + i).map(([x, yy]) => [a.x + (x * a.w) / 100, a.y + (yy * a.h) / 100]);
        const s0 = px[0], e0 = px[px.length - 1];
        const ay0 = Math.max(small ? a.y - 36 : a.y - a.h * 0.8, lastY + 70);
        const sx = small && cur.length <= 2 ? W / 2 : cx;
        if (ortho_) { cur.push([sx, ay0], [s0[0], ay0], s0); flush(); }
        else { cur.push([sx, ay0]); flush(); addCurve([[sx, ay0], [(sx + s0[0]) / 2, (ay0 + s0[1]) / 2 - 20], s0]); }
        const r0 = dense.length; px.forEach((p) => push(p, 1)); runs.push({ i0: r0, i1: dense.length - 1, h: a.h, mi: i, ay: ay0 });
        const exitY = Math.max(a.y + a.h * 1.1 + 50, e0[1] + 100);
        if (ortho_) cur = small ? [e0, [e0[0], a.y + a.h + 14], [cx, a.y + a.h + 14]] : [e0, [e0[0], exitY], [cx, exitY]];
        else cur = small ? [e0, [(cx + e0[0]) / 2, Math.min(e0[1] + 12, a.y + a.h + 6)], [cx, a.y + a.h + 14]] : [e0, [(cx + e0[0]) / 2, e0[1] + 44], [cx, exitY]];
      } else if (ortho_) {
        const off = small ? 10 : (left ? 1 : -1) * W * cfg.bow * 1.6, x = cx + off, dy = small ? 90 : 160;
        cur.push([cx, Math.max(y - dy, lastY + 20)], [x, Math.max(y - dy, lastY + 20)], [x, y + dy], [cx, y + dy]);
        nodeY.push(y);
      } else if (route === "straight") {
        cur.push([cx, y]); nodeY.push(y);
      } else {
        // a linha sempre se curva para longe das palavras: nunca as cruza
        const s = left ? 1 : -1;
        if (small) cur.push([20 + (i % 2 ? -6 : 6), y - 120], [20 + (i % 2 ? 8 : -2), y], [cx, y + 120]);
        else cur.push([cx + s * W * 0.02, y - 120], [cx + s * W * cfg.bow, y], [cx, y + 120]);
        nodeY.push(y);
      }
      // laço cursivo no vão entre um momento e o próximo
      if (route === "loops" && i < moments.length - 1) {
        const yb = n.offsetTop + n.offsetHeight, ly = Math.max(yb - 20, cur[cur.length - 1][1] + 60);
        cur.push([cx, ly - 30], [cx, ly]); flush();
        loop([cx, ly], small ? 8 : cfg.loopSize, small ? 1 : i % 2 ? 1 : -1).forEach((p) => push(p));
        const q = dense[dense.length - 1]; cur = [q, [q[0], q[1] + 30]];
      }
    });
    // o último trecho cai direto no início da marca (nunca passa dela e volta)
    {
      const lastY = cur[cur.length - 1][1];
      if (ortho_) { const my = Math.max(lastY + 40, startPt[1] - 90); cur.push([cx, my], [startPt[0], my], startPt); }
      else { const mid = Math.max(lastY + 40, startPt[1] - 160); if (mid < startPt[1] - 30) cur.push([cx, mid]); else if (lastY > startPt[1] - 30 && cur.length > 1) cur.pop(); cur.push(startPt); }
      flush();
    }

    // route "wave": ondula a rota inteira na perpendicular, sumindo perto dos desenhos e das pontas
    if (route === "wave" && !small) {
      const M = dense.length, S = new Float64Array(M);
      for (let i = 1; i < M; i++) S[i] = S[i - 1] + hyp(dense[i - 1], dense[i]);
      const distSk = new Float64Array(M).fill(1e9);
      for (let i = 0, last = -1e9; i < M; i++) { if (kind[i]) last = S[i]; distSk[i] = Math.min(distSk[i], S[i] - last); }
      for (let i = M - 1, last = 1e9; i >= 0; i--) { if (kind[i]) last = S[i]; distSk[i] = Math.min(distSk[i], last - S[i]); }
      const out = dense.map((p, i) => {
        if (kind[i]) return p;
        const a = dense[Math.max(0, i - 2)], b = dense[Math.min(M - 1, i + 2)], len = hyp(a, b) || 1;
        const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
        const env = smooth(clamp(Math.min(distSk[i], S[i], S[M - 1] - S[i]) / 90));
        const o = Math.sin((S[i] / cfg.waveLength) * Math.PI * 2) * cfg.waveAmp * env;
        return [p[0] + nx * o, p[1] + ny * o];
      });
      out.forEach((p, i) => (dense[i] = p));
    }

    // tabela de comprimento
    const M = dense.length, T = new Float64Array(M);
    for (let i = 1; i < M; i++) T[i] = T[i - 1] + hyp(dense[i - 1], dense[i]);
    const total = T[M - 1];
    // LA: onde começa a aproximação de cada desenho (ela muda junto com o desenho). Só trocamos com a linha recuada até aqui.
    runs.forEach((r) => { let j = r.i0 - 1; while (j > 0 && dense[j][1] >= r.ay - 40) j--; r.LA = T[Math.max(0, j)]; });
    const d = "M" + dense.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
    main.setAttribute("d", d); if (inner) inner.setAttribute("d", d); maskPath.setAttribute("d", d); ghost.setAttribute("d", d);

    // scroll -> comprimento. Fora dos desenhos, a linha avança com a própria altura;
    // cada desenho ganha um trecho de scroll proporcional à sua altura (sketchPace)
    const Ys = new Float64Array(M); let Yv = dense[0][1], run = null, ri = 0;
    for (let i = 0; i < M; i++) {
      const ds = i ? T[i] - T[i - 1] : 0, y = dense[i][1];
      if (kind[i]) {
        if (!run || i > run.i1) { run = runs[ri++]; run.Y0 = Yv; run.L0 = T[Math.max(0, run.i0 - 1)]; run.L1 = T[run.i1]; }
        const f = (T[i] - run.L0) / Math.max(1, run.L1 - run.L0);
        Yv = Math.max(Yv + ds * 0.08, run.Y0 + f * run.h * cfg.sketchPace, y - vh * 0.2);
      } else Yv = Math.max(Yv + ds * 0.25, y);
      Ys[i] = Yv;
    }

    // marcos
    nodesG.replaceChildren();
    const nodes = [];
    const addNode = (L, x, y) => { const c = el("circle", { class: "t-node", cx: x, cy: y, r: 4.5 }); nodesG.appendChild(c); nodes.push({ L, c, lit: false }); };
    if (cfg.nodes) {
      nodeY.forEach((ny) => { let bi = -1, bd = 1e9; for (let i = 0; i < M; i++) if (!kind[i]) { const dd = Math.abs(dense[i][1] - ny) + Math.abs(dense[i][0] - cx) * 0.2; if (dd < bd) { bd = dd; bi = i; } } if (bi >= 0 && !ortho_) addNode(T[bi], dense[bi][0], dense[bi][1]); });
      if (ortho_) { let j = 0; cornerPts.forEach((c) => { let bi = j, bd = 1e9; for (let i = j; i < M; i++) { const dd = hyp(dense[i], c); if (dd < bd) { bd = dd; bi = i; } if (dd > bd + 200) break; } j = bi; addNode(T[bi], c[0], c[1]); }); }
    }

    // fim: com que scroll a marca termina de se desenhar (marca + texto centralizados)
    let yDone = Ys[M - 1] + vh * 0.4;
    if (end && markGeo) { const endBottom = rel(end.lastElementChild.getBoundingClientRect(), bb).y + end.lastElementChild.offsetHeight; yDone = (markGeo.y + endBottom) / 2 + vh * (cfg.tipAt - 0.5); }
    G = { dense, T, Ys, M, total, nodes, runs, yEnd: Ys[M - 1], yDone, markGeo, vh };
    lastDrawn = -1;
    if (mark) mark.style.transformOrigin = `${(markGeo.ox * 100).toFixed(1)}% ${(markGeo.oy * 100).toFixed(1)}%`;
  }

  const lenAtY = (yy) => { const { Ys, T, M } = G; let lo = 0, hi = M - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (Ys[m] < yy) lo = m + 1; else hi = m; } if (lo === 0) return 0; const y0 = Ys[lo - 1], y1 = Ys[lo], f = y1 > y0 ? clamp((yy - y0) / (y1 - y0)) : 1; return T[lo - 1] + (T[lo] - T[lo - 1]) * f; };
  const posAt = (L) => { const { T, dense, M } = G; let lo = 0, hi = M - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] < L) lo = m + 1; else hi = m; } if (lo === 0) return { x: dense[0][0], y: dense[0][1], a: Math.PI / 2 }; const A = dense[lo - 1], B = dense[lo], f = T[lo] > T[lo - 1] ? (L - T[lo - 1]) / (T[lo] - T[lo - 1]) : 1; return { x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, a: Math.atan2(B[1] - A[1], B[0] - A[0]) }; };

  /* ---------- a marca final: contorno traço a traço, depois o preenchimento ---------- */
  const markStrokes = mark ? [...mark.querySelectorAll(".draw")] : [];
  const markFill = mark ? mark.querySelector(".fill") : null;
  let markLens = null, markLast = -1;
  const markInit = () => { markLens = markStrokes.map((s) => { const L = s.getTotalLength(); s.style.strokeDasharray = L; s.style.strokeDashoffset = L; return L; }); };
  const markSet = (p) => {
    if (!mark) return; if (!markLens) markInit(); p = clamp(p); if (p === markLast) return; markLast = p;
    const tot = markLens.reduce((a, b) => a + b, 0) || 1; let c = 0;
    markStrokes.forEach((s, i) => { const w = (markLens[i] / tot) * 0.62; s.style.strokeDashoffset = markLens[i] * (1 - clamp((p - c) / w)); c += w; });
    const f = smooth(clamp((p - 0.55) / 0.45)); if (markFill) markFill.style.opacity = f;
    mark.style.transform = `scale(${(0.93 + 0.07 * f).toFixed(4)})`;
  };
  const markPoint = (p) => { const s = markStrokes[0], tot = markLens.reduce((a, b) => a + b, 0), w = (markLens[0] / tot) * 0.62; return s.getPointAtLength(markLens[0] * clamp(p / w)); };

  /* ---------- quadro a quadro ---------- */
  let drawn = 0, lastDrawn = -1, markT = 0, markC = 0, lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(64, now - lastTime); lastTime = now;
    if (G) {
      const bodyTop = body.getBoundingClientRect().top + scrollY;
      const tipY = scrollY - bodyTop + innerHeight * cfg.tipAt;
      const target = reduce ? G.total : clamp(lenAtY(tipY), 0, G.total);
      const k = reduce ? 1 : 1 - Math.pow(1 - clamp(cfg.inertia, 0.01, 1), dt / 16.7);
      drawn += (target - drawn) * k; if (Math.abs(target - drawn) < 0.3) drawn = target;
      // troca de desenho: a caneta entrou num desenho (touched) e depois a linha recuou até antes da
      // aproximação dele. Desenho e aproximação estão 100% apagados, então trocamos e refazemos a rota;
      // nada que está visível muda de forma.
      if (cfg.sketchSwap && !reduce) {
        let swapped = false;
        for (const r of G.runs) {
          const s = SK[r.mi]; if (!s || s.list.length < 2) continue;
          if (drawn > r.L0 + 4) s.touched = true;
          else if (s.touched && drawn < r.LA) { s.touched = false; s.cur = pickFrom(s.list, [s.cur]); swapped = true; }
        }
        if (swapped) { syncSketchAttr(); build(); }
      }
      if (drawn !== lastDrawn) {
        lastDrawn = drawn;
        const dash = `${drawn.toFixed(1)} ${(G.total + 10).toFixed(0)}`;
        if (patterned) maskPath.style.strokeDasharray = dash; else main.style.strokeDasharray = dash;
        G.nodes.forEach((n) => { const on = drawn >= n.L - 1; if (on !== n.lit) { n.lit = on; n.c.classList.toggle("lit", on); } });
      }
      // marca final: o scroll define o alvo; o desenho desliza até ele
      const arrived = drawn >= G.total - 1;
      markT = reduce ? 1 : arrived ? clamp((tipY - G.yEnd) / Math.max(G.yDone - G.yEnd, G.vh * 0.3)) : 0;
      markC += (markT - markC) * (1 - Math.exp(-dt / 150)); if (Math.abs(markT - markC) < 0.0004) markC = markT;
      const mp = easeIO(markC); markSet(mp);
      // a ponta
      if (cfg.tip === "none" || reduce) tip.style.opacity = 0;
      else if (mark && arrived && mp > 0 && mp < 0.14) { const pt = markPoint(mp), m = G.markGeo; tip.setAttribute("transform", `translate(${m.x + (pt.x - m.vb.x) * m.k},${m.y + (pt.y - m.vb.y) * m.k})`); tip.style.opacity = 1 - mp / 0.14; }
      else if (drawn > 0.5 && (!arrived || mp === 0)) {
        const p = posAt(drawn), e = Math.min(1, drawn / 140), s = 0.25 + 0.75 * (1 - Math.pow(1 - e, 3));
        tip.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) scale(${s.toFixed(3)})${cfg.tip === "nib" ? ` rotate(${((p.a * 180) / Math.PI).toFixed(1)})` : ""}`);
        tip.style.opacity = (1 - Math.pow(1 - e, 2)).toFixed(3);
      } else tip.style.opacity = 0;
    }
    introCue(); momentsFrame();
    requestAnimationFrame(frame);
  }

  /* ---------- o "Role" da abertura vira o começo do fio ---------- */
  const cueLine = intro && intro.querySelector(".t-cue i"), pin = intro && intro.querySelector(".t-sticky");
  let reach = 0;
  const measureCue = () => { if (!cueLine) return; cueLine.style.height = ""; const a = pin.getBoundingClientRect(), b = cueLine.getBoundingClientRect(); reach = a.height - (b.top - a.top); };
  function introCue() {
    if (!cueLine || reduce) return;
    const span = Math.max(1, intro.offsetHeight - innerHeight), p = clamp((scrollY - intro.offsetTop) / span);
    intro.classList.toggle("scrolled", p > 0.012);
    cueLine.style.height = 36 + (reach - 36) * p + "px";
    cueLine.style.setProperty("--keep", Math.min(1, p / 0.5) * 100 + "%");
  }

  /* ---------- momentos: entrada, palavras que acendem, números que contam, paralaxe, trilho ---------- */
  const fmtNum = (v, o) => `${o.pre || ""}${o.dec ? v.toFixed(o.dec) : Math.round(v).toLocaleString(document.documentElement.lang || "pt-BR")}${o.suf || ""}`;
  function countUp(node, dur = 1600) {
    const o = { to: +node.dataset.count || +node.dataset.n || 0, dec: +node.dataset.dec || 0, pre: node.dataset.pre || "", suf: node.dataset.suf || "" };
    if (reduce) { node.textContent = fmtNum(o.to, o); return; }
    const t0 = performance.now(); const step = (t) => { const f = clamp((t - t0) / dur), e = 1 - Math.pow(1 - f, 3); node.textContent = fmtNum(o.to * e, o); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  // reserva a largura final de cada número para nada ao redor se mexer enquanto ele conta
  const nums = [...wrap.querySelectorAll("em[data-count], em[data-n]")];
  const reserve = () => nums.forEach((e) => { const o = { to: +e.dataset.count || +e.dataset.n || 0, dec: +e.dataset.dec || 0, pre: e.dataset.pre || "", suf: e.dataset.suf || "" }; const cur = e.textContent; e.style.width = ""; e.textContent = fmtNum(o.to, o); e.style.width = Math.ceil(e.getBoundingClientRect().width) + "px"; e.textContent = reduce ? e.textContent : cur; });
  nums.forEach((e) => { if (!reduce) e.textContent = fmtNum(0, { dec: +e.dataset.dec || 0, pre: e.dataset.pre || "", suf: e.dataset.suf || "" }); });
  // palavras das frases .t-say
  function splitWords(node) { const out = []; const walk = (n) => [...n.childNodes].forEach((c) => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) f.appendChild(document.createTextNode(w)); else { const s = document.createElement("span"); s.className = "w"; s.textContent = w; f.appendChild(s); out.push(s); } }); c.replaceWith(f); } else if (c.nodeType === 1 && !c.hasAttribute("data-count")) walk(c); }); walk(node); return out; }
  const M_ = moments.map((n) => { const say = n.querySelector(".t-say"); const words = say ? splitWords(say) : []; if (!reduce) words.forEach((w) => (w.style.opacity = 0.18)); return { n, copy: n.querySelector(".t-copy"), words, seen: false }; });
  const enter = (m) => {
    m.seen = true; m.n.classList.add("in");
    m.words.forEach((w, i) => setTimeout(() => (w.style.opacity = 1), i * 35));
    m.n.querySelectorAll("em[data-count]").forEach((e) => setTimeout(() => countUp(e), 300));
  };
  let endSeen = false;
  // trilho
  const rail = document.createElement("nav"); rail.className = "t-rail"; rail.setAttribute("aria-label", /^pt/.test(document.documentElement.lang) ? "Ir para um tópico" : "Go to a topic");
  rail.innerHTML = moments.map((n, k) => { const l = n.dataset.label || (n.querySelector(".t-title, .t-say") || n).textContent.trim().slice(0, 48); return `<button type="button" data-k="${k}" data-label="${l.replace(/"/g, "&quot;")}" aria-label="${l.replace(/"/g, "&quot;")}"><i></i></button>`; }).join("");
  document.body.appendChild(rail);
  const dots = [...rail.querySelectorAll("button")]; let active = -1;
  rail.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const n = moments[+b.dataset.k]; const y = n.getBoundingClientRect().top + scrollY + n.offsetHeight / 2 - innerHeight / 2; glideTo(y); });
  function glideTo(y) { const d = Math.abs(y - scrollY), dur = Math.min(2.6, Math.max(1.1, 0.9 + (d / innerHeight) * 0.28)); if (window.lenis) window.lenis.scrollTo(y, { duration: dur, easing: easeIO, lock: false }); else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }

  function momentsFrame() {
    const vh = innerHeight;
    M_.forEach((m, k) => {
      const r = m.n.getBoundingClientRect();
      if (!m.seen && r.top < vh * 0.7) enter(m);
      if (!reduce && r.top < vh && r.bottom > 0) { const p = clamp((vh - r.top) / (vh + r.height)); m.copy.style.transform = `translateY(${(4 - 8 * p).toFixed(2)}%)`; }
      const c = r.top + r.height / 2; if (c > vh * 0.38 && c < vh * 0.62 && k !== active) { active = k; dots.forEach((b, i) => b.classList.toggle("on", i === k)); }
    });
    const br = body.getBoundingClientRect(); rail.classList.toggle("show", br.top < vh * 0.7 && br.bottom > vh * 0.3);
    if (end && !endSeen && end.getBoundingClientRect().top < vh * 0.4) { endSeen = true; end.querySelectorAll("em[data-n]").forEach((e, i) => setTimeout(() => countUp(e, 1800), i * 100)); }
  }

  /* ---------- media in the moments: a clip plays only while it is on screen ---------- */
  const clips = [...wrap.querySelectorAll(".t-media video")];
  if (clips.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !reduce) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.35 });
    clips.forEach((v) => io.observe(v));
  }

  /* ---------- the pen: the line circles the title a few times, then runs down into the cue line,
     which grows into the line of the page as you scroll ---------- */
  const pen = intro && intro.querySelector(".t-pen path");
  if (pen) {
    const box = intro.querySelector(".t-sticky"), lit = intro.querySelector(".t-lit"), cueI = intro.querySelector(".t-cue i");
    const penSeed = (Math.random() * 2 ** 31) | 0;
    const drawPen = () => {
      // circle the first word ("Research," / "Pesquisa,"); when the title wraps there is no room between
      // the lines, so the loops go round the whole title instead
      const words = lit.querySelectorAll(".wm"), first = words[0].getBoundingClientRect(), last = words[words.length - 1].getBoundingClientRect();
      const one = Math.abs(first.top - last.top) < 4;
      const rg = document.createRange(); rg.selectNodeContents(lit);
      const b = box.getBoundingClientRect(), r = one ? first : rg.getBoundingClientRect(), c = cueI.getBoundingClientRect();
      const cx = r.left - b.left + r.width / 2, cy = r.top - b.top + r.height / 2, Hh = r.height / 2;
      const W = Math.min(r.width / 2, (Math.min(cx, b.width - cx) - 8) / 1.19); // keep the loops on screen
      // one word: a squarer loop that stays inside the space before the next word
      const gap = one && words[1] ? Math.max(8, words[1].getBoundingClientRect().left - first.right) : 0;
      // a hand-drawn scribble: each quarter turn gets its own radius, the centre wanders, and the
      // pen shakes a little; a new scribble on every visit (the same one on resize)
      let sd = penSeed;
      const rnd = () => { sd = (sd + 0x6d2b79f5) | 0; let q = Math.imul(sd ^ (sd >>> 15), 1 | sd); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      const n = one ? 3.6 : 3, sp = (v) => Math.sign(v) * Math.abs(v) ** (2 / n), N = 44, a0 = ((-150 + 40 * rnd()) * Math.PI) / 180;
      const a1 = ((one ? 16 : 64) * Math.PI) / 180, turns = 3 + (a1 - a0) / (2 * Math.PI), P = [];
      const keys = (lo, hi) => Array.from({ length: Math.ceil(turns * 4) + 3 }, () => lo + (hi - lo) * rnd());
      const kx = keys(0, 1), ky = keys(0, 1), kl = keys(0, 1), kox = keys(-1, 1), koy = keys(-1, 1), ktl = keys(-1, 1);
      const at = (k, u) => { const i = Math.floor(u), fr = u - i, e = (1 - Math.cos(fr * Math.PI)) / 2; return k[i] * (1 - e) + k[i + 1] * e; };
      // each turn has its own size: small ones hug the word and touch some letters, big ones swing
      // out; they take turns, so the scribble never settles into one regular ring
      const odd = rnd() < 0.5 ? 0 : 1;
      const kt = Array.from({ length: Math.ceil(turns) + 3 }, (_, i) =>
        (i + odd) % 2 ? (one ? 1.3 : 1.12) + (one ? 0.3 : 0.14) * rnd() : (one ? 0.86 : 0.94) + 0.08 * rnd());
      for (let i = 0; i <= Math.round(N * turns); i++) {
        const t = i / N, a = a0 + t * 2 * Math.PI, u = t * 4;
        const left = Math.cos(a) < 0 ? W * (one ? 0.05 : 0.12) * at(kl, u) : 0; // the left side has room to wander
        const rx = (one ? W * (0.96 + 0.08 * at(kx, u)) : W * (1.08 + 0.15 * at(kx, u))) + left; // one word: tight, it may touch a letter
        const ry = Hh * ((one ? 1.02 : 1.75) + (one ? 0.42 : 0.75) * at(ky, u));
        const tl = (((one ? 1.2 : 2.4) * at(ktl, u)) * Math.PI) / 180;
        const ox = (one ? W * 0.025 : W * 0.03) * at(kox, u), oy = Hh * (one ? 0.12 : 0.22) * at(koy, u);
        const sz = at(kt, t + 0.5), sx = Math.cos(a) < 0 ? sz : 1 + (sz - 1) * 0.3; // the next word is on the right
        const jx = (rnd() - 0.5) * Hh * 0.07, jy = (rnd() - 0.5) * Hh * 0.07; // the hand shakes
        const x = rx * sx * sp(Math.cos(a)), y = ry * (one ? sz : 1 + (sz - 1) * 0.4) * sp(Math.sin(a)); // whole title: the kicker is close above
        P.push([cx + ox + jx + x * Math.cos(tl) - y * Math.sin(tl), cy + oy + jy + x * Math.sin(tl) + y * Math.cos(tl)]);
      }
      const f = (v) => v.toFixed(1);
      let d = `M${f(P[0][0])} ${f(P[0][1])}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, P.length - 1)];
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
      }
      // the tail: from the last loop, curving down into the top of the cue line
      const e = P[P.length - 1], q = P[P.length - 2], tx = c.left - b.left + c.width / 2, ty = c.top - b.top + 1;
      const dx = e[0] - q[0], dy = e[1] - q[1], dl = Math.hypot(dx, dy) || 1, k = Math.max(24, Math.min(90, (ty - e[1]) * 0.6));
      d += `C${f(e[0] + (dx / dl) * k)} ${f(e[1] + (dy / dl) * k)} ${f(tx)} ${f(ty - Math.max(14, (ty - e[1]) * 0.55))} ${f(tx)} ${f(ty)}`;
      pen.setAttribute("d", d);
    };
    drawPen();
    addEventListener("resize", drawPen);
    if (document.fonts) document.fonts.ready.then(drawPen);
  }

  /* ---------- the header turns black while the black opening is under it ---------- */
  const head = document.querySelector(".site-header");
  if (head && intro) {
    const darkHead = () => head.classList.toggle("on-dark", intro.getBoundingClientRect().bottom - intro.offsetHeight * 0.24 > head.offsetHeight); // until the fade turns light
    addEventListener("scroll", darkHead, { passive: true }); darkHead();
  }

  /* ---------- montagem ---------- */
  function rebuild() { reserve(); measureCue(); build(); }
  rebuild();
  requestAnimationFrame(frame);
  document.fonts && document.fonts.ready.then(rebuild);
  addEventListener("load", rebuild);
  let first = true, t = 0; new ResizeObserver(() => { if (first) { first = false; return; } clearTimeout(t); t = setTimeout(rebuild, 200); }).observe(body);
  window.THREAD = { rebuild, config: cfg, sketches: SK, get drawn() { return drawn; }, get runs() { return G ? G.runs.map((r) => ({ moment: r.mi, approach: r.LA, from: r.L0, to: r.L1 })) : []; } };
})();
