/* The Atlas picture on the art-movement page, moving: every work goes back and forth between its
   place by colour and its place by SigLIP 2. Data: assets/data/art-galaxy.bin (tools/art_galaxy.py),
   fetched when the figure comes near the screen. No library. The still picture stays when there is no
   WebGL or the data fails. Under reduced motion it waits for the visitor. */
(() => {
  "use strict";
  const root = document.querySelector("[data-art-galaxy]");
  if (!root) return;
  const T = document.documentElement.lang.startsWith("pt") ? { play: "Tocar", pause: "Pausar" } : { play: "Play", pause: "Pause" };
  const canvas = root.querySelector("canvas"), bar = root.querySelector(".top-bar"), play = bar.querySelector("button"), slider = bar.querySelector("input");
  const ends = bar.querySelectorAll("b"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const TRIP = 3600, HOLD = 1500; // ms from one arrangement to the other, and at rest on each
  const VERTEX = `
    attribute vec4 p, c; uniform float t, size; uniform vec2 scale; varying vec3 colour; varying float s;
    void main() {
      float k = clamp(t * 1.35 - 0.35 * c.a, 0.0, 1.0);
      k = k * k * (3.0 - 2.0 * k);
      gl_Position = vec4((mix(p.xy, p.zw, k) * 2.0 - 1.0) * scale, 0.0, 1.0);
      gl_PointSize = size + 1.0; colour = c.rgb; s = size;
    }`;
  const FRAGMENT = `
    precision mediump float; varying vec3 colour; varying float s;
    void main() {
      float a = clamp(s * 0.5 + 0.5 - length(gl_PointCoord - 0.5) * (s + 1.0), 0.0, 1.0);
      gl_FragColor = vec4(colour * a, a);
    }`;

  async function start() {
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
    if (!gl) return;
    const r = await fetch(root.dataset.artGalaxy);
    if (!r.ok) throw new Error(`art-galaxy.bin: ${r.status}`);
    const data = await r.arrayBuffer(), n = data.byteLength / 12;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [["p", gl.UNSIGNED_SHORT, 0], ["c", gl.UNSIGNED_BYTE, 8]].forEach(([name, type, at]) => {
      const i = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, type, true, 12, at);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = (name) => gl.getUniformLocation(program, name), uT = u("t"), uSize = u("size"), uScale = u("scale");

    let t = 0, way = 1, wait = HOLD, playing = !calm.matches, seen = true, before = 0, frame = 0;
    function resize() {
      const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (!W || !H) return;
      canvas.width = W * dpr; canvas.height = H * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      // the frame of the Atlas: a UMAP has no fixed proportions, so it fills a wide figure
      const k = Math.min(W, H) * 0.485, x = k * Math.min(1.75, Math.max(1, (W / H) * 0.95)), y = k * Math.min(1.35, Math.max(1, (H / W) * 0.95));
      gl.uniform2f(uScale, (x * 2) / W, (y * 2) / H);
      gl.uniform1f(uSize, Math.max(1.5, Math.sqrt((x * y * 2.6) / n)) * dpr);
      paint();
    }
    function paint() {
      gl.uniform1f(uT, t);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, n);
      slider.value = t;
      ends[0].classList.toggle("on", t < 0.5);
      ends[1].classList.toggle("on", t >= 0.5);
    }
    function tick(now) {
      frame = 0;
      const ms = Math.min(60, now - before);
      before = now;
      if (wait > 0) wait -= ms;
      else {
        t = Math.min(1, Math.max(0, t + (way * ms) / TRIP));
        if (t === 0 || t === 1) { way = t ? -1 : 1; wait = HOLD; }
        paint();
      }
      run();
    }
    function run() { if (!frame && playing && seen && !document.hidden) frame = requestAnimationFrame(tick); }
    function go() { before = performance.now(); run(); }
    function set(on) { playing = on; play.textContent = on ? T.pause : T.play; go(); }
    play.addEventListener("click", () => { wait = 0; set(!playing); });
    slider.addEventListener("input", () => { set(false); t = +slider.value; if (t === 0 || t === 1) way = t ? -1 : 1; paint(); });
    canvas.addEventListener("webglcontextlost", () => { playing = false; root.classList.remove("live"); bar.hidden = true; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: 0.1 }).observe(canvas);
    document.addEventListener("visibilitychange", go);
    root.classList.add("live");
    bar.hidden = false;
    new ResizeObserver(resize).observe(canvas);
    resize();
    set(playing);
  }

  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    start().catch((error) => console.error(error)); // the still picture stays
  }, { rootMargin: "500px" });
  near.observe(root);
})();
