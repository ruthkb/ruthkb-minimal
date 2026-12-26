/* ruthkb.github.io — small progressive enhancements. Everything works without this file. */
(() => {
  const root = document.documentElement;
  const pt = /^pt/i.test(root.lang);
  const T = pt
    ? { light: "Mudar para o tema claro", dark: "Mudar para o tema escuro", play: "Tocar", pause: "Pausar", frame: "quadro" }
    : { light: "Switch to light theme", dark: "Switch to dark theme", play: "Play", pause: "Pause", frame: "frame" };

  /* opened straight from disk (file://): folders don't open their index.html, so point links at it.
     On GitHub Pages and any local server the clean URLs stay as they are. */
  if (location.protocol === "file:") {
    document.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (/^([a-z]+:|#|\/\/)/i.test(href)) return;
      const [path, hash] = href.split("#");
      if (path === "" || !path.endsWith("/")) return;
      a.setAttribute("href", path + "index.html" + (hash !== undefined ? "#" + hash : ""));
    });
  }

  /* one theme: the pages are light (the home paints itself black); there is no theme toggle */

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* less text on screen: every word stays in the HTML (and shows without JS);
     here long passages fold behind "+" so each screen shows one idea at a time */
  const F = pt
    ? { more: "Mais", less: "Menos", details: "Detalhes", read: "Ler tudo", fold: "Recolher" }
    : { more: "More", less: "Less", details: "Details", read: "Read all", fold: "Fold" };
  const plusIcon = '<i aria-hidden="true"></i>';
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }
  const fold = (nodes, cls, label) => {
    const d = document.createElement("details");
    d.className = "more" + (cls ? " " + cls : "");
    const s = document.createElement("summary");
    s.innerHTML = `${plusIcon}<span class="lbl-open">${label}</span><span class="lbl-close">${F.less}</span>`;
    nodes[0].before(d); d.append(s, ...nodes);
    return d;
  };
  const FOLDABLE = /^(P|UL|OL|DL|BLOCKQUOTE)$/;
  document.querySelectorAll(".block .text, .marks-col").forEach((text) => {
    const kids = [...text.children];
    const h = kids.findIndex((k) => /^H[23]$/.test(k.tagName));
    let i = h + 1;
    if (!kids[i] || !FOLDABLE.test(kids[i].tagName)) return;
    i += 1;                                            // the first paragraph after the heading stays
    let run = [];
    const flush = () => {
      const chars = run.reduce((n, k) => n + k.textContent.length, 0);
      if (run.length && chars > 140) fold(run, "", F.more);
      run = [];
    };
    for (; i < kids.length; i++) {
      const k = kids[i];
      if (FOLDABLE.test(k.tagName) && !k.matches(".links, .ctas")) run.push(k); else flush();
    }
    flush();
  });
  document.querySelectorAll(".p-hero dl.facts").forEach((dl) => fold([dl], "facts-fold", F.details));
  const CLAMP = [
    [".p-hero .sub", 2], [".summary .lead", 3], [".steps-head p", 2], [".section-head p", 2],
    ["figcaption", 2], ["p.note", 2], [".step-text p", 3], [".marks .src", 1],
  ];
  const toggles = [];
  CLAMP.forEach(([sel, lines]) => document.querySelectorAll(sel).forEach((p) => {
    if (p.closest("a, .lightbox, .kinds, [data-whole]") || p.classList.contains("clamp")) return;
    if (p.textContent.trim().length < 90) return;
    p.classList.add("clamp"); p.style.setProperty("--lines", lines);
    const b = document.createElement("button");
    b.type = "button"; b.className = "more-toggle"; b.setAttribute("aria-expanded", "false");
    b.innerHTML = `${plusIcon}<span>${F.read}</span>`;
    b.addEventListener("click", () => {
      if (b._hover) { b._hover = false; return; } // opened by hover: the click keeps it open
      const open = p.classList.toggle("open");
      b.setAttribute("aria-expanded", String(open));
      b.querySelector("span").textContent = open ? F.fold : F.read;
    });
    const par = p.parentElement;   // in a grid (heading | text), keep the text and its "+" in one cell
    if (par && /grid|flex/.test(getComputedStyle(par).display) && p.tagName !== "FIGCAPTION") {
      const w = document.createElement("div"); w.className = "clamp-wrap"; p.before(w); w.append(p);
    }
    p.after(b); toggles.push([p, b]);
  }));
  const measure = () => toggles.forEach(([p, b]) => {
    if (p.classList.contains("open")) return;
    b.hidden = p.scrollHeight <= p.clientHeight + 2;
  });
  measure();
  let mt = 0;
  window.addEventListener("resize", () => { clearTimeout(mt); mt = setTimeout(measure, 150); });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  document.addEventListener("toggle", measure, true);

  /* every "+" opens by itself when the mouse rests on it for a moment (touch and keyboard still
     click); a click right after keeps it open instead of closing it again */
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const onHover = (el, open) => {
    let t = 0;
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !finePointer.matches) return;
      t = setTimeout(() => { if (open()) { el._hover = true; setTimeout(() => { el._hover = false; }, 1500); } }, 140);
    });
    el.addEventListener("pointerleave", () => clearTimeout(t));
  };
  document.querySelectorAll("details.more > summary").forEach((sum) => {
    const d = sum.parentElement;
    onHover(sum, () => (d.open ? false : (d.open = true)));
    sum.addEventListener("click", (e) => { if (sum._hover) { e.preventDefault(); sum._hover = false; } });
  });
  toggles.forEach(([p, b]) => onHover(b, () => (p.classList.contains("open") ? false : (b.click(), b._hover = false, true))));

  /* visit statistics: GoatCounter counts every visit anonymously (no cookies, no personal data);
     Google Analytics is loaded only after the reader allows it (no cookies before that).
     The choice is kept in this browser; "Cookie settings" in the footer asks again. Global Privacy Control
     counts as a no. Nothing is loaded while GA_ID is empty, or away from the published site. */
  const GA_ID = "G-ZYYMMKTH6F";
  const GC_CODE = "ruthkb";   // GoatCounter: anonymous page counts for every visitor, no cookies, so no question needed
  const C = pt
    ? { text: (GC_CODE ? "As visitas são contadas de forma anônima, sem cookies. Posso usar também o Google Analytics? " : "Posso contar a sua visita com o Google Analytics? ") +
          "Ele usa cookies e só é ativado se você permitir.",
        yes: "Permitir", no: "Recusar", label: "Cookies de estatística", settings: "Preferências de cookies" }
    : { text: (GC_CODE ? "Visits are counted anonymously, without cookies. May I also use Google Analytics? " : "May I count your visit with Google Analytics? ") +
          "It uses cookies and only runs if you allow it.",
        yes: "Allow", no: "Decline", label: "Statistics cookies", settings: "Cookie settings" };
  const published = /(^|\.)ruthkb\.github\.io$/.test(location.hostname);
  const getConsent = () => { try { return localStorage.getItem("analytics"); } catch (e) { return null; } };
  const setConsent = (v) => { try { localStorage.setItem("analytics", v); } catch (e) { /* private mode: ask next time */ } };
  let gaLoaded = false;
  const loadGA = () => {
    if (gaLoaded || !GA_ID || !published) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
    const sc = document.createElement("script");
    sc.async = true; sc.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.append(sc);
  };
  const dropGA = () => {
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
    const host = location.hostname;
    document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      for (const d of ["", "; domain=" + host, "; domain=." + host]) document.cookie = n + "=; Max-Age=0; path=/" + d;
    });
  };
  const askConsent = () => new Promise((done) => {
    const box = document.createElement("aside");
    box.className = "lang-hint consent"; box.setAttribute("aria-label", C.label);
    box.innerHTML = `<p></p><span class="choices"><button type="button" class="yes"></button><button type="button" class="no"></button></span>`;
    box.querySelector("p").textContent = C.text;
    const answer = (v) => {
      setConsent(v);
      if (v === "yes") loadGA(); else dropGA();
      box.classList.remove("in"); setTimeout(() => { box.remove(); done(); }, 400);
    };
    const yes = box.querySelector(".yes"), no = box.querySelector(".no");
    yes.textContent = C.yes; no.textContent = C.no;
    yes.addEventListener("click", () => answer("yes"));
    no.addEventListener("click", () => answer("no"));
    setTimeout(() => { document.body.append(box); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("in"))); }, 600);
  });
  if (GC_CODE && published) {
    const gc = document.createElement("script");
    gc.async = true; gc.src = "https://gc.zgo.at/count.js";
    gc.dataset.goatcounter = "https://" + GC_CODE + ".goatcounter.com/count";
    document.head.append(gc);
  }
  if (GA_ID) {
    const gpc = navigator.globalPrivacyControl === true;
    const chosen = gpc ? "no" : getConsent();
    if (chosen === "yes") loadGA();
    else if (!chosen) window.__consentPending = askConsent();
    const foot = document.querySelector(".site-footer .wrap, .h-foot");
    if (foot && !gpc) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "cookie-settings"; b.textContent = C.settings;
      b.addEventListener("click", () => { if (!document.querySelector(".consent")) askConsent(); });
      foot.append(b);
    }
  }

  /* language: the EN/PT switch remembers the choice; until there is one, a reader whose browser
     prefers the other language gets a small, dismissable hint. Never a redirect. */
  const sw = document.querySelector(".lang-switch");
  const store = (v) => { try { localStorage.setItem("lang", v); } catch (e) { /* private mode: fine */ } };
  if (sw) {
    const other = pt ? "en" : "pt";
    sw.addEventListener("click", () => store(other));
    let chosen = null;
    try { chosen = localStorage.getItem("lang"); } catch (e) { /* ignore */ }
    const first = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
    const wantsPt = first.startsWith("pt");
    if (!chosen && first && wantsPt !== pt) {
      const H = pt
        ? { lang: "en", text: "This site is also in English.", go: "Read in English", close: "Dismiss" }
        : { lang: "pt-BR", text: "Este site também está em português.", go: "Ler em português", close: "Fechar" };
      const box = document.createElement("aside");
      box.className = "lang-hint"; box.lang = H.lang; box.setAttribute("aria-label", H.go);
      box.innerHTML = `<p></p><a></a><button type="button" class="x"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>`;
      box.querySelector("p").textContent = H.text;
      const go = box.querySelector("a");
      go.href = sw.href; go.hreflang = H.lang; go.textContent = H.go + " →";
      go.addEventListener("click", () => store(other));
      const x = box.querySelector(".x");
      x.setAttribute("aria-label", H.close);
      x.addEventListener("click", () => { store(pt ? "pt" : "en"); box.classList.remove("in"); setTimeout(() => box.remove(), 400); });
      const showHint = () => setTimeout(() => { document.body.append(box); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("in"))); }, 900);
      if (window.__consentPending) window.__consentPending.then(showHint); else showHint();
    }
  }

  /* charts grow when they first scroll into view (they are fully drawn before that) */
  const charts = document.querySelectorAll(".chart");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -15% 0px" });
    charts.forEach((c) => {
      const r = c.getBoundingClientRect();
      if (r.top > window.innerHeight) io.observe(c); // only animate what starts below the fold
    });
  }

  /* recorded clips: native controls without JS; with JS, one Pause/Play button and
     play-while-visible (never automatically under reduced motion) */
  document.querySelectorAll(".clip video").forEach((v) => {
    v.removeAttribute("controls");
    const ctl = document.createElement("button");
    ctl.type = "button"; ctl.className = "ctl";
    v.after(ctl);
    let userPaused = false;
    const sync = () => { ctl.textContent = v.paused ? T.play : T.pause; };
    v.addEventListener("play", sync); v.addEventListener("pause", sync); sync();
    const play = () => { const p = v.play(); if (p) p.catch(() => {}); };
    ctl.addEventListener("click", () => { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
    if (!reduced && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !userPaused) play();
        if (!e.isIntersecting && !v.paused) v.pause();
      }, { threshold: 0.5 }).observe(v);
    }
  });

  /* home lightbox: the 2015 live clip plays once (under 5 s) and replays on hover */
  document.querySelectorAll(".lightbox video").forEach((v) => {
    const stopAt = parseFloat(v.dataset.stop || "4.6");
    const run = () => { v.currentTime = 0; const p = v.play(); if (p) p.catch(() => {}); };
    v.addEventListener("timeupdate", () => { if (v.currentTime >= stopAt) v.pause(); });
    if (reduced) return;
    v.preload = "auto";
    run();
    v.closest("a").addEventListener("mouseenter", () => { if (v.paused) run(); });
  });

  /* work lightbox: real tool output, line by line, once; replays on hover */
  document.querySelectorAll(".lb-term").forEach((a) => {
    if (reduced) return;
    const run = () => { a.classList.remove("play"); void a.offsetWidth; a.classList.add("play"); };
    run();
    a.addEventListener("mouseenter", run);
  });

  /* embedded project pages: grow the iframe to its content (same origin only; otherwise keep its height) */
  document.querySelectorAll("iframe[data-autoheight]").forEach((f) => {
    const fit = () => { try { const h = f.contentDocument.documentElement.scrollHeight; if (h) f.style.height = h + 2 + "px"; } catch (e) { /* cross-origin or file://: keep the default */ } };
    f.addEventListener("load", () => { fit(); setTimeout(fit, 400); });
    window.addEventListener("resize", fit);
  });

  /* LIBRAS landmark replay */
  document.querySelectorAll(".replay[data-src]").forEach(async (box) => {
    const canvas = box.querySelector("canvas");
    const ctl = box.querySelector(".ctl");
    const frameNo = box.querySelector(".frame-no");
    const ctx = canvas.getContext("2d");
    let data;
    try { data = await (await fetch(box.dataset.src)).json(); } catch (e) { return; }
    const W = 960, H = 720, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    const teal = "oklch(0.8 0.11 186)", tealDim = "oklch(0.8 0.11 186 / .6)", bone = "oklch(0.78 0.01 215)";
    // landmarks are 0..1000 of a 16:9 video; fit the signer's bounding box (all frames) into the canvas
    const SX = 16, SY = 9;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const grow = (pt) => { if (!pt || !(pt[0] || pt[1])) return; const x = pt[0] * SX, y = pt[1] * SY; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    data.frames.forEach((f) => { f.p.forEach(grow); f.h.forEach((h) => h && h.forEach(grow)); });
    const pad = 0.08 * Math.max(x1 - x0, y1 - y0);
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const k = Math.min(W / (x1 - x0), H / (y1 - y0));
    const ox = (W - (x1 - x0) * k) / 2, oy = (H - (y1 - y0) * k) / 2;
    const P = (pt) => [ox + (pt[0] * SX - x0) * k, oy + (pt[1] * SY - y0) * k];
    const frames = data.frames;
    const trail = [[], []];

    function draw(i, withTrail) {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      // trail of the wrists so far
      ctx.lineWidth = 4; ctx.lineJoin = ctx.lineCap = "round";
      for (const t of withTrail) {
        if (t.length < 2) continue;
        ctx.strokeStyle = tealDim; ctx.beginPath();
        t.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
      const f = frames[i];
      // upper body: shoulders, elbows, wrists
      const p = f.p.map(P);
      const ok = (k) => f.p[k][0] || f.p[k][1];
      ctx.strokeStyle = bone; ctx.lineWidth = 4;
      const seg = (a, b) => { if (ok(a) && ok(b)) { ctx.beginPath(); ctx.moveTo(...p[a]); ctx.lineTo(...p[b]); ctx.stroke(); } };
      seg(1, 2); seg(1, 3); seg(3, 5); seg(2, 4); seg(4, 6);
      if (ok(0)) { ctx.fillStyle = bone; ctx.beginPath(); ctx.arc(...p[0], 7, 0, Math.PI * 2); ctx.fill(); }
      // hands
      f.h.forEach((hand) => {
        if (!hand) return;
        const q = hand.map(P);
        ctx.strokeStyle = teal; ctx.lineWidth = 3;
        for (const [a, b] of data.handEdges) { ctx.beginPath(); ctx.moveTo(...q[a]); ctx.lineTo(...q[b]); ctx.stroke(); }
        ctx.fillStyle = "#fff";
        for (const pt of q) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.2, 0, Math.PI * 2); ctx.fill(); }
      });
      if (frameNo) frameNo.textContent = `${T.frame} ${String(i + 1).padStart(3, "0")} / ${frames.length}`;
    }

    // full trail for the static (reduced-motion / paused-at-end) view
    const fullTrail = [[], []];
    frames.forEach((f) => f.h.forEach((h, s) => h && fullTrail[s].push(P(h[0]))));

    let i = 0, playing = false, last = 0, raf = 0, visible = false;
    const step = 1000 / (data.fps || 30);
    function tick(ts) {
      if (!playing) return;
      if (ts - last >= step) {
        last = ts;
        const f = frames[i];
        f.h.forEach((h, s) => h && trail[s].push(P(h[0])));
        draw(i, trail);
        i += 1;
        if (i >= frames.length) { i = 0; trail[0] = []; trail[1] = []; last = ts + 900; }
      }
      raf = requestAnimationFrame(tick);
    }
    const setPlaying = (on) => {
      playing = on;
      if (ctl) ctl.textContent = on ? T.pause : T.play;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(tick); else if (i) draw(i - 1, trail); else draw(still, fullTrail);
    };
    let userPaused = false;
    let still = 0, top = Infinity;
    frames.forEach((f, n) => f.h.forEach((h) => { if (h && h[0][1] < top) { top = h[0][1]; still = n; } }));
    draw(still, fullTrail);
    if (ctl) ctl.addEventListener("click", () => { const want = !playing; userPaused = !want; setPlaying(want); });
    if (!reduced && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !userPaused && !playing) setPlaying(true);
        if (!visible && playing) setPlaying(false);
      }, { threshold: 0.4 }).observe(box);
    }
  });
})();
