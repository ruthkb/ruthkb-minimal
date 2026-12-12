/* Home: the two 2015 clips play one after the other, the next one fading in while the last
   seconds of the current one fade out (both play and mix for a moment), a pause button,
   the "+" toggles open on hover, and "Contact" in the header opens the "+ Contact" toggle. Without this file the first clip shows its poster. */
(() => {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const clips = [...stage.querySelectorAll(".clip")];
  const btn = stage.querySelector(".pause");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = 0, paused = reduced, loops = 0, fading = false;
  const FADE = 1.6; // seconds the two clips overlap

  const show = (i) => {
    clips.forEach((c, k) => c.classList.toggle("on", k === i));
    cur = i;
  };
  const play = () => { const v = clips[cur]; if (!paused && !document.hidden) v.play().catch(() => {}); };
  // the TLD clip (9.7 s) plays once, the short one (4.8 s, data-plays="2") twice; the next clip
  // starts FADE seconds before the current one ends, so the old one keeps moving while it fades out
  const plays = clips.map((c) => +c.dataset.plays || 1);
  // the fade is driven frame by frame: a CSS transition on a video that has just started can
  // wait a second for its first frame, and then the two clips would not overlap
  const fade = (from, to) => {
    const t0 = performance.now();
    const step = (now) => {
      const e = Math.min(1, (now - t0) / (FADE * 1000));
      to.style.opacity = e; from.style.opacity = 1 - e;
      if (e < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const crossTo = (n) => {
    const old = clips[cur];
    fading = true; loops = 0;
    clips[n].currentTime = 0;
    show(n); play(); fade(old, clips[n]);
    setTimeout(() => { old.pause(); old.currentTime = 0; fading = false; }, FADE * 1000 + 150);
  };
  clips.forEach((c, k) => {
    c.addEventListener("timeupdate", () => {
      if (k !== cur || fading || paused || loops + 1 < (plays[k] || 1)) return;
      if (c.duration && c.duration - c.currentTime <= FADE) crossTo((k + 1) % clips.length);
    });
    c.addEventListener("ended", () => {
      if (k !== cur) return; // it already faded away
      if (++loops < (plays[k] || 1)) { c.currentTime = 0; play(); return; }
      crossTo((k + 1) % clips.length);
    });
  });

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
