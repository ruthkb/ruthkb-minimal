/* Home: the two 2015 clips play one after the other (with a cross-fade), a pause button,
   the "+" toggles open on hover, and "Contact" in the header opens the "+ Contact" toggle. Without this file the first clip shows its poster. */
(() => {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const clips = [...stage.querySelectorAll(".clip")];
  const btn = stage.querySelector(".pause");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = 0, paused = reduced, loops = 0;

  const show = (i) => {
    clips.forEach((c, k) => c.classList.toggle("on", k === i));
    cur = i;
  };
  const play = () => { const v = clips[cur]; if (!paused && !document.hidden) v.play().catch(() => {}); };
  // the short clip (4.8 s) plays twice, the TLD one (9.7 s) once
  clips.forEach((c, k) => c.addEventListener("ended", () => {
    if (k === 0 && ++loops < 2) { c.currentTime = 0; play(); return; }
    loops = 0;
    const next = (k + 1) % clips.length;
    clips[next].currentTime = 0;
    show(next); play();
    setTimeout(() => { c.pause(); c.currentTime = 0; }, 950);
  }));

  const setPaused = (p) => {
    paused = p;
    stage.classList.toggle("paused", p);
    btn.setAttribute("aria-label", p ? btn.dataset.play : btn.dataset.pause);
    if (p) clips.forEach((c) => c.pause()); else play();
  };
  btn.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", () => { if (document.hidden) clips[cur].pause(); else play(); });
  setPaused(paused);

  // the "+" toggles on the left open while the mouse is over them, and close when it leaves;
  // a click keeps one open. Touch and keyboard use the normal click toggle.
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const plus = document.querySelectorAll(".plus details");
  let dwell = 0, leave = 0;
  plus.forEach((d) => {
    const sum = d.querySelector("summary");
    d.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      clearTimeout(leave); clearTimeout(dwell);
      dwell = setTimeout(() => {
        plus.forEach((o) => { if (o !== d && o._hover) { o.open = false; o._hover = false; } });
        if (!d.open) { d._hover = true; d.open = true; }
      }, 110);
    });
    d.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") clearTimeout(dwell); });
    sum.addEventListener("click", (e) => {
      if (d._hover) { e.preventDefault(); d._hover = false; d._pinned = true; }   // opened by hover: the click keeps it
      else d._pinned = !d.open;
    });
  });
  const box = document.querySelector(".plus");
  if (box) box.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(dwell); clearTimeout(leave);
    leave = setTimeout(() => plus.forEach((d) => { if (d._hover) { d.open = false; d._hover = false; } }), 350);
  });

  // "Contact" in the header: open the toggle instead of only jumping to it
  const contact = document.getElementById("contact");
  document.querySelectorAll('.site-nav a[href="#contact"]').forEach((a) => a.addEventListener("click", (e) => {
    if (!contact) return;
    e.preventDefault();
    contact.open = true;
    contact.querySelector("summary").focus({ preventScroll: true });
    contact.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }));
})();
