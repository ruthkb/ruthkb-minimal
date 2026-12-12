/* Header menu lists: hovering (or focusing) Research, Work or Contact opens a short list of
   what is inside, under the header. The lists are built here, in both languages, so every page
   carries the same menu. Without JS the header links simply go to their pages. */
(() => {
  const nav = document.querySelector(".site-header .site-nav");
  if (!nav) return;
  const pt = (document.documentElement.lang || "").toLowerCase().startsWith("pt");
  const script = document.currentScript || document.querySelector('script[src*="menu.js"]');
  const root = new URL("../", script.src);                 // the site root (assets/..)
  const file = location.protocol === "file:";
  const url = (p) => {
    if (/^https?:/.test(p)) return p;
    const [path, hash] = p.split("#");
    let u = new URL((pt ? "pt/" : "") + path, root).href;
    if (file && u.endsWith("/")) u += "index.html";
    return u + (hash ? "#" + hash : "");
  };

  const L = pt ? {
    research: [
      ["2015 · Libras", "Traduzindo a Língua Brasileira de Sinais", "research/libras-action-recognition/"],
      ["2026 · Demo", "Sinalize para a sua webcam", "research/libras-action-recognition/live/"],
      ["2015 · Arte", "Pesquisa, extração de características e análise em Artes Plásticas", "research/art-movement-recognition/"],
      ["2013 · Pets", "Reconhecimento de ações em pets", "research/pet-action-recognition/"],
      ["2014 · Rede social", "Amigo ou inimigo numa rede social", "research/slashdot-zoo-signs/"],
    ],
    researchAll: ["Todas as pesquisas", "research/"],
    work: [
      ["Sobre", "Arquiteta de soluções SAP BTP, Business AI e aprendizado de máquina", "work/#about"],
      ["sap-cap-agent-harness", "Um harness que torna agentes de código confiáveis no SAP CAP", "work/sap-cap-agent-harness/"],
      ["mcp-sap-odata", "Um servidor MCP que deixa agentes consultarem OData do SAP com segurança", "work/mcp-sap-odata/"],
      ["sap-ai-evals-starter", "Evals para IA que preenche campos de documentos SAP", "work/sap-ai-evals-starter/"],
      ["sap-notes-api", "SAP Notes como API REST, com árvores de pré-requisitos", "work/sap-notes-api/"],
      ["Clientes", "Trabalhos selecionados com clientes", "work/#clients"],
    ],
    workAll: ["Todo o trabalho", "work/"],
    contact: [["LinkedIn", "linkedin.com/in/ruth-keglevich-14004622", "https://www.linkedin.com/in/ruth-keglevich-14004622"],
              ["GitHub", "github.com/ruthkb", "https://github.com/ruthkb"]],
  } : {
    research: [
      ["2015 · Libras", "Translating Brazilian Sign Language", "research/libras-action-recognition/"],
      ["2026 · Demo", "Sign to your webcam", "research/libras-action-recognition/live/"],
      ["2015 · Art", "Research, feature extraction and analysis in fine arts", "research/art-movement-recognition/"],
      ["2013 · Pets", "Action recognition in pets", "research/pet-action-recognition/"],
      ["2014 · Social network", "Friend or foe in a social network", "research/slashdot-zoo-signs/"],
    ],
    researchAll: ["All research", "research/"],
    work: [
      ["About", "Solution architect: SAP BTP, Business AI and machine learning", "work/#about"],
      ["sap-cap-agent-harness", "A harness that makes coding agents reliable on SAP CAP", "work/sap-cap-agent-harness/"],
      ["mcp-sap-odata", "An MCP server that lets agents query SAP OData safely", "work/mcp-sap-odata/"],
      ["sap-ai-evals-starter", "Evals for AI that fills SAP document fields", "work/sap-ai-evals-starter/"],
      ["sap-notes-api", "SAP Notes as a REST API, with prerequisite trees", "work/sap-notes-api/"],
      ["Clients", "Selected client work", "work/#clients"],
    ],
    workAll: ["All work", "work/"],
    contact: [["LinkedIn", "linkedin.com/in/ruth-keglevich-14004622", "https://www.linkedin.com/in/ruth-keglevich-14004622"],
              ["GitHub", "github.com/ruthkb", "https://github.com/ruthkb"]],
  };
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  const kindOf = (a) => {
    const h = a.getAttribute("href") || "";
    if (/#contact$/.test(h)) return "contact";
    if (/(^|\/)research\/?$/.test(h) || /research\/(index\.html)?$/.test(h)) return "research";
    if (/(^|\/)work\/?$/.test(h) || /work\/(index\.html)?$/.test(h)) return "work";
    return null;
  };
  const here = location.href.split("#")[0].replace(/index\.html$/, "");

  /* the home shows each list as a vertical column of clips under its menu item */
  const HOME = document.body.classList.contains("home");
  const asset = (p) => new URL("assets/" + p, root).href;
  const TERM = {
    cap: ["POST …/Loans", '<span class="c">// a second open loan</span>', '{"error":{', ' "message":"This member', '  already has 1 open loans…",', ' "code":<span class="k">"LOAN_LIMIT_REACHED"</span>}}'],
    mcp: ["npm run smoke", '<span class="c">odata_query</span>', '{"select":["ShipCountri"]}', '<span class="e">Invalid query for Orders:</span>', '- Unknown field "ShipCountri".', '  Did you mean <mark>"ShipCountry"</mark>?'],
    evals: ["baseline check", 'field_accuracy       <span class="k">✓</span>', 'out_of_list_rate     <span class="k">✓</span>', 'invented_value_rate  <span class="k">✓</span>', 'cost_usd.per_case    <span class="k">✓</span>', '<span class="k">Baseline check: PASSED</span>'],
    notes: ["tree-preconditions", '<span class="w">Note D</span>  <span class="c">← target</span>', '└─ Note C', '   ├─ Note A', '   └─ Note B', '<span class="k">order: A B C D</span>'],
  };
  const MEDIA = {
    "research/pet-action-recognition/": { v: "pets/replay-2013" },
    "research/slashdot-zoo-signs/": { i: "slashdot/mds-dark" },
    "research/libras-action-recognition/": { v: "libras/feliz" },
    "research/art-movement-recognition/": { i: "art/scatter-2015-dark" },
    "research/libras-action-recognition/live/": { v: "libras/webcam-2026-signing" },
    "work/sap-cap-agent-harness/": { term: "cap" },
    "work/mcp-sap-odata/": { term: "mcp" },
    "work/sap-ai-evals-starter/": { term: "evals" },
    "work/sap-notes-api/": { term: "notes" },
  };
  const mediaHTML = (href) => {
    const m = MEDIA[href];
    if (!m) return "";
    const pos = m.pos ? ` style="object-position:${m.pos} center"` : "";
    if (m.v) {
      const [dir, name] = m.v.split("/");
      return `<video src="${asset(`video/${dir}/${name}.mp4`)}" poster="${asset(`img/${dir}/video/${name}.webp`)}" muted loop playsinline preload="none"${pos}></video>`;
    }
    if (m.i) return `<img src="${asset(`img/${m.i}.webp`)}" alt="" loading="lazy" decoding="async"${pos}>`;
    const t = TERM[m.term];
    return `<div class="term"><div class="bar-top"><i></i><i></i><i></i>${t[0]}</div><pre>${t.slice(1).map((l, i) => `<span class="ln" style="--i:${i}">${l}</span>`).join("\n")}</pre></div>`;
  };
  function buildReel(li, kind) {
    const items = L[kind];
    const reel = document.createElement("div");
    reel.className = "menu-reel" + (kind === "contact" ? " still" : "");
    const card = ([meta, title, href], copy) => {
      const ext = /^https?:/.test(href);
      const m = mediaHTML(href);
      const hide = copy ? ' aria-hidden="true" tabindex="-1"' : "";
      return `<a class="reel-item${m ? "" : " text"}" href="${url(href)}"${ext ? ' rel="me"' : ""}${hide}>${m ? `<span class="media">${m}</span>` : ""}<span class="cap"><small>${esc(meta)}</small>${esc(title)}${ext ? OUT : ""}</span></a>`;
    };
    // the column loops: enough copies to fill twice the screen
    const copies = kind === "contact" ? 1 : 3;
    let inner = "";
    for (let c = 0; c < copies; c++) inner += `<div class="copy">${items.map((it) => card(it, c > 0)).join("")}</div>`;
    reel.innerHTML = `<div class="track">${inner}</div>`;
    li.append(reel);
    return reel;
  }

  const lis = [];
  nav.querySelectorAll(":scope > ul > li").forEach((li) => {
    const a = li.querySelector(":scope > a");
    const kind = a && kindOf(a);
    if (!kind) return;
    li.classList.add("has-menu");
    lis.push(li);
    if (HOME) { li._reel = buildReel(li, kind); return; }
    const items = L[kind];
    const all = L[kind + "All"];
    const panel = document.createElement("div");
    panel.className = "menu-panel";
    panel.innerHTML = `<ul>${items.map(([meta, title, href], i) => {
      const ext = /^https?:/.test(href);
      const u = url(href);
      const cur = u.split("#")[0].replace(/index\.html$/, "") === here && !u.includes("#") ? ' aria-current="page"' : "";
      return `<li style="--i:${i}"><a href="${u}"${cur}${ext ? ' rel="me"' : ""}><small>${esc(meta)}</small><span>${esc(title)}</span>${ext ? OUT : ""}</a></li>`;
    }).join("")}</ul>${all ? `<a class="menu-all" style="--i:${items.length}" href="${url(all[1])}">${esc(all[0])} ${ARROW}</a>` : ""}`;
    li.append(panel);
  });
  if (!lis.length) return;

  const html = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* home columns: placed under their menu item, drifting slowly upward; wheel moves them too */
  let reel = null, off = 0, vel = 0, last = 0, raf = 0, period = 0, lastCheck = 0;
  const place = (li) => {
    const r = li._reel, a = li.querySelector(":scope > a").getBoundingClientRect();
    const w = r.offsetWidth, vw = document.documentElement.clientWidth;
    r.style.left = Math.round(Math.max(8, Math.min(vw - w - 8, a.left + a.width / 2 - w / 2))) + "px";
    const copy = r.querySelector(".copy");
    period = r.classList.contains("still") ? 0 : copy.offsetHeight;
  };
  const playVisible = () => {
    if (!reel) return;
    const vh = innerHeight;
    reel.querySelectorAll("video").forEach((v) => {
      const b = v.getBoundingClientRect();
      const vis = b.bottom > 0 && b.top < vh;
      if (vis && v.paused) { v.preload = "auto"; v.play().catch(() => {}); } else if (!vis && !v.paused) v.pause();
    });
  };
  const tick = (t) => {
    if (!reel) { raf = 0; return; }
    const dt = last ? Math.min(64, t - last) / 1000 : 0; last = t;
    if (period) {
      off += (reduced ? 0 : 24) * dt + vel * dt; vel *= Math.pow(0.04, dt);
      off = ((off % period) + period) % period;
      reel.firstElementChild.style.transform = `translate3d(0, ${-off.toFixed(1)}px, 0)`;
    }
    if (t - lastCheck > 300) { lastCheck = t; playVisible(); }
    raf = requestAnimationFrame(tick);
  };
  const openReel = (li) => {
    if (reel) reel.querySelectorAll("video").forEach((v) => v.pause());
    reel = li ? li._reel : null;
    if (!reel) return;
    place(li); off = 0; vel = 0; last = 0; lastCheck = 0;
    reel.firstElementChild.style.transform = "";
    if (!raf) raf = requestAnimationFrame(tick);
  };
  if (HOME) {
    lis.forEach((li) => li._reel.addEventListener("wheel", (e) => {
      if (!period) return;
      e.preventDefault(); vel += e.deltaY * 6;
    }, { passive: false }));
    addEventListener("resize", () => { if (open) place(open); });
  }

  let open = null, timer = 0;
  const set = (li) => {
    clearTimeout(timer);
    if (open === li) return;
    if (open) open.classList.remove("open");
    open = li;
    if (li) li.classList.add("open");
    html.classList.toggle("menu-open", !!li);
    if (HOME) openReel(li);
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => set(null), 220); };
  const hover = matchMedia("(hover: hover) and (pointer: fine)");

  lis.forEach((li) => {
    li.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && hover.matches) set(li); });
    li.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") later(); });
    li.addEventListener("focusin", () => set(li));
    li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) later(); });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) { const a = open.querySelector(":scope > a"); set(null); a.focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (open && !open.contains(e.target)) set(null); });
})();
