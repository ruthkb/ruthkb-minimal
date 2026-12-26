// The page: choose a picture, cut it to the painting, and see which movements it resembles.
const PT = document.documentElement.lang.startsWith("pt");
const T = PT ? {
  bad: "Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG.", loading: (p) => `Baixando o modelo: ${p}%`, opening: "Preparando o modelo…", looking: "Olhando a pintura…",
  fail: "O modelo não abriu. Confira a conexão e tente de novo.", again: "Analisar de novo", done: "Pronto.", named: "O círculo é a cor média da obra: a imagem não está em domínio público.",
  bc: "a.C.", century: (n) => `século ${roman(n)}`, decade: (y) => `década de ${y}`, about: (y) => `cerca de ${y}`, kinds: ["Retrata a realidade", "Retrata em parte", "Nada reconhecível"], handle: ["Canto de cima, à esquerda", "Canto de cima, à direita", "Canto de baixo, à direita", "Canto de baixo, à esquerda"],
} : {
  bad: "This picture could not be opened. Try a JPG or PNG photo.", loading: (p) => `Downloading the model: ${p}%`, opening: "Preparing the model…", looking: "Looking at the painting…",
  fail: "The model did not open. Check the connection and try again.", again: "Analyse again", done: "Done.", named: "The circle is the mean colour of the work: its picture is not in the public domain.",
  bc: "BC", century: (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"} century`, decade: (y) => `${y}s`, about: (y) => `about ${y}`, kinds: ["Depicts reality", "Depicts it in part", "Nothing recognisable"], handle: ["Top left corner", "Top right corner", "Bottom right corner", "Bottom left corner"],
};
const HERE = new URL("./", import.meta.url), $ = (s) => document.querySelector(s);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/* ------------------------------------------------------------ what was learned */
const half = (h) => { const e = (h >> 10) & 31, f = h & 1023; return (h & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
const DIM = 768, AXES = 256;
let learned;
function learn() {
  return learned ??= (async () => {
    const get = (f) => fetch(new URL(f, HERE)).then((r) => { if (!r.ok) throw Error(f); return r; });
    const [info, model, near] = await Promise.all([get("photo.json").then((r) => r.json()), get("model.bin").then((r) => r.arrayBuffer()), get("near.bin").then((r) => r.arrayBuffer())]);
    const all = Float32Array.from(new Uint16Array(model), half), M = info.movements.length;
    let at = 0;
    const take = (n) => all.subarray(at, at += n);
    return { ...info, h: take(DIM * DIM), hb: take(DIM), w: take(M * DIM), b: take(M), w2: take(2 * DIM), b2: take(2), mean: take(DIM), axes: take(AXES * DIM), near: new Int8Array(near) };
  })().catch((e) => { learned = undefined; throw e; });
}
const dot = (a, b, from = 0) => { let s = 0; for (let i = 0; i < b.length; i++) s += a[from + i] * b[i]; return s; };

const bend = (x) => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));  // GELU, as in learn.py
function read(k, v) {
  const mid = Float32Array.from(k.hb, (b, i) => bend(dot(k.h, v, i * DIM) + b));
  const s = Array.from(k.b, (b, m) => dot(k.w, mid, m * DIM) + b), top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), sum = e.reduce((a, b) => a + b);
  const movements = e.map((x, m) => ({ m, p: x / sum })).sort((a, b) => b.p - a.p).slice(0, 3);
  const [none, partly] = [0, 1].map((i) => dot(k.w2, v, i * DIM) + k.b2[i] > 0);
  const c = v.map((x, i) => x - k.mean[i]), q = Float32Array.from({ length: AXES }, (_, i) => dot(k.axes, c, i * DIM));
  const score = k.works.map((w, i) => ({ w, i, s: dot(k.near, q, i * AXES) })).sort((a, b) => b.s - a.s);
  for (const x of movements) {  // the nearest works of each movement, one per painter; those with a picture first
    const who = new Set();
    x.near = score.filter(({ w }) => w[3] === x.m && !(w[1] && who.has(w[1])) && who.add(w[1])).slice(0, 3).sort((a, b) => !a.w[4] - !b.w[4]);
  }
  return { movements, kind: none ? 2 : partly ? 1 : 0 };
}

/* ------------------------------------------------------------ the picture and its frame */
const stage = $("#stage"), view = $("#view"), frame = $("#frame"), go = $("#go"), say = $("#say"), bar = $("#bar"), result = $("#result");
const LARGE = 1600, READ = 640;
let photo, box;  // box: left, top, right, bottom as shares of the picture
const handles = T.handle.map((name, i) => {
  const h = make("button", "handle"); h.type = "button"; h.setAttribute("aria-label", name); h.dataset.at = i; frame.append(h); return h;
});
function draw() {
  const [l, t, r, b] = box;
  Object.assign(frame.style, { left: `${l * 100}%`, top: `${t * 100}%`, width: `${(r - l) * 100}%`, height: `${(b - t) * 100}%` });
}
const SMALL = 0.08, hold = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function pull(i, dx, dy, from = box) {
  const n = [...from], x = i === 0 || i === 3 ? 0 : 2, y = i < 2 ? 1 : 3;
  n[x] = x ? hold(from[2] + dx, from[0] + SMALL, 1) : hold(from[0] + dx, 0, from[2] - SMALL);
  n[y] = y === 3 ? hold(from[3] + dy, from[1] + SMALL, 1) : hold(from[1] + dy, 0, from[3] - SMALL);
  box = n; draw();
}
function slide(dx, dy, [l, t, r, b]) {
  dx = hold(dx, -l, 1 - r); dy = hold(dy, -t, 1 - b);
  box = [l + dx, t + dy, r + dx, b + dy]; draw();
}
frame.addEventListener("pointerdown", (e) => {
  const i = e.target.dataset.at, start = box, x = e.clientX, y = e.clientY, size = view.getBoundingClientRect();
  e.preventDefault(); e.target.focus?.(); frame.setPointerCapture(e.pointerId);
  const move = (m) => { const dx = (m.clientX - x) / size.width, dy = (m.clientY - y) / size.height; if (i === undefined) slide(dx, dy, start); else pull(+i, dx, dy, start); };
  const end = () => { frame.removeEventListener("pointermove", move); changed(); };
  frame.addEventListener("pointermove", move);
  frame.addEventListener("lostpointercapture", end, { once: true });
});
frame.addEventListener("keydown", (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], i = e.target.dataset.at;
  if (!d || i === undefined) return;
  e.preventDefault(); pull(+i, d[0] * 0.01, d[1] * 0.01); changed();
});
function changed() { if (!result.hidden) go.textContent = T.again; }

async function show(blob, whole = false) {
  let im;
  try { im = await createImageBitmap(blob); } catch { say.textContent = T.bad; return; }
  const k = Math.min(1, LARGE / Math.max(im.width, im.height));
  photo = Object.assign(document.createElement("canvas"), { width: Math.round(im.width * k), height: Math.round(im.height * k) });
  photo.getContext("2d").drawImage(im, 0, 0, photo.width, photo.height);
  im.close();
  view.width = photo.width; view.height = photo.height;
  view.getContext("2d").drawImage(photo, 0, 0);
  stage.style.setProperty("--shape", photo.width / photo.height);
  box = whole ? [0, 0, 1, 1] : [0.06, 0.06, 0.94, 0.94]; draw();
  stage.dataset.state = "cut"; result.hidden = true; say.textContent = ""; go.textContent = go.dataset.first;
  learn().catch(() => {});
}
function cut() {
  const [l, t, r, b] = box, w = (r - l) * photo.width, h = (b - t) * photo.height, k = Math.min(1, READ / Math.max(w, h));
  const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);  // a transparent PNG reads as if on white
  g.drawImage(photo, l * photo.width, t * photo.height, w, h, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

/* ------------------------------------------------------------ asking the model */
let worker, turn = 0;
function ask(picture) {
  worker ??= new Worker(new URL("worker.js", HERE), { type: "module" });
  const id = ++turn;
  return new Promise((ok, no) => {
    worker.onmessage = ({ data }) => {
      if (data.part !== undefined) {
        bar.hidden = data.part === 1; bar.value = data.part;
        say.textContent = data.part === 1 ? T.opening : T.loading(Math.floor(data.part * 100));
      } else if (data.id === id) { bar.hidden = true; data.error ? no(Error(data.error)) : ok(data.vector); }
    };
    worker.onerror = (e) => { worker.terminate(); worker = undefined; bar.hidden = true; no(Error(e.message)); };
    worker.postMessage({ id, picture });
  });
}
go.addEventListener("click", async () => {
  if (go.disabled) return;
  go.disabled = true; say.textContent = T.looking;
  try {
    const [k, v] = await Promise.all([learn(), ask(cut())]);
    tell(k, read(k, v));
    say.textContent = T.done; $("#size").hidden = true;
  } catch (e) { console.warn(e); say.textContent = T.fail; }
  go.disabled = false;
});
const roman = (n) => "X".repeat(n / 10) + ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n % 10];

function when(v) {  // a year, or [year, how well it is known]
  if (v == null) return "";
  const [y, how] = [v].flat(), n = Math.abs(y);
  const text = how === "c" && n < 3000 ? T.century(Math.ceil(n / 100)) : how === "d" && y > 0 ? T.decade(Math.floor(n / 10) * 10) : how ? T.about(n) : `${n}`;
  return y < 0 ? `${text} ${T.bc}` : text;
}

function work({ w: [title, artist, year, , link, colour], i }) {
  const li = make("li"), a = make(link ? "a" : "span", "work"), im = make(link ? "img" : "i");
  if (link) { im.src = new URL(`im/${i}.webp`, HERE); im.alt = ""; im.loading = "lazy"; a.href = link; } else im.style.background = colour;
  a.append(im, make("b", "", title), make("span", "", [artist, when(year)].filter(Boolean).join(" ·\u00a0"))); li.append(a); return li;
}
function tell(k, r) {
  const list = $("#top3"), kind = $("#kind");
  list.replaceChildren(...r.movements.map(({ m, p, near }) => {
    const li = make("li"), i = make("i"), ul = make("ul", "near"); i.style.setProperty("--p", p / r.movements[0].p);
    ul.append(...near.map(work)); li.append(make("h3", "", k.movements[m][PT ? "pt" : "en"]), i, ul);
    if (near.some(({ w }) => !w[4])) li.append(make("p", "hint", T.named));
    return li;
  }));
  kind.textContent = T.kinds[r.kind]; kind.dataset.kind = r.kind;
  result.hidden = false;
  if (innerWidth < 900) result.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/* ------------------------------------------------------------ ways in */
globalThis.caches?.has("siglip2-q4").then((kept) => { $("#size").hidden = kept; }).catch(() => {});
for (const f of document.querySelectorAll("input[type=file]")) f.addEventListener("change", () => { if (f.files[0]) show(f.files[0]); f.value = ""; });
for (const b of document.querySelectorAll("[data-sample]")) b.addEventListener("click", async () => {
  try { const r = await fetch(b.querySelector("img").src); if (r.ok) show(await r.blob(), true); } catch { say.textContent = T.bad; }
});
for (const n of ["dragenter", "dragover"]) stage.addEventListener(n, (e) => { e.preventDefault(); stage.classList.add("over"); });
for (const n of ["dragleave", "drop"]) stage.addEventListener(n, (e) => { e.preventDefault(); stage.classList.remove("over"); });
stage.addEventListener("drop", (e) => { const f = e.dataTransfer.files[0]; if (f) show(f); });
document.addEventListener("paste", (e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/")); if (f) show(f); });
