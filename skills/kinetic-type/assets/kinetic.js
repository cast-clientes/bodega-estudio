// Motor de tipografía cinética del reel (compartido por reel-k15 y reel-k30).
// Cada composición define window.REEL = { id, duration, cards: [...] } antes de
// cargar este archivo. Una tarjeta es un "plano": fondo + 1..n líneas que
// entran al golpe de la música (pulso de 0,5 s) y una cámara que deriva.
(function () {
  const R = window.REEL;
  const root = document.getElementById("root");
  const stage = document.getElementById("stage");
  const bgLight = document.getElementById("bg-light");
  const bgDark = document.getElementById("bg-dark");
  const flash = document.getElementById("flash");

  const tl = gsap.timeline({ paused: true });

  const ENTER = {
    swingR: { from: { rotationY: 78, x: 260, opacity: 0, filter: "blur(22px)" }, dur: 0.34, ease: "expo.out" },
    swingL: { from: { rotationY: -78, x: -260, opacity: 0, filter: "blur(22px)" }, dur: 0.34, ease: "expo.out" },
    slam: { from: { scale: 2.4, opacity: 0, filter: "blur(26px)" }, dur: 0.24, ease: "power4.out" },
    flip: { from: { rotationX: -95, y: 90, opacity: 0, filter: "blur(14px)" }, dur: 0.32, ease: "back.out(1.4)" },
    rise: { from: { y: 150, opacity: 0, filter: "blur(18px)" }, dur: 0.3, ease: "expo.out" },
    drop: { from: { y: -170, rotationZ: -8, opacity: 0, filter: "blur(18px)" }, dur: 0.3, ease: "expo.out" },
    zoom: { from: { z: -900, opacity: 0, filter: "blur(30px)" }, dur: 0.4, ease: "expo.out" },
  };

  function lineEl(L, theme) {
    const el = document.createElement("div");
    el.className = `line ${theme}${L.box ? " box" : ""}${L.glow ? " glow" : ""}${L.flat ? " flat" : ""}`;
    el.style.fontSize = `${L.size}px`;
    if (L.weight) el.style.fontWeight = L.weight;
    if (L.color) el.style.setProperty("--c", L.color);
    if (L.track) el.style.letterSpacing = `${L.track}em`;
    if (L.dx) el.style.marginLeft = `${L.dx}px`;
    if (L.split) {
      for (const ch of L.text) {
        const s = document.createElement("span");
        s.className = "ch";
        s.textContent = ch === " " ? " " : ch;
        el.appendChild(s);
      }
    } else {
      el.textContent = L.text;
    }
    return el;
  }

  R.cards.forEach((C, ci) => {
    const theme = C.bg === "light" ? "on-light" : "on-dark";
    const card = document.createElement("div");
    card.className = `card${C.replace ? " replace" : ""}`;
    if (C.align) card.style.alignItems = C.align;
    const cam = document.createElement("div");
    cam.className = "cam";
    card.appendChild(cam);
    stage.appendChild(card);

    const end = C.t + C.d;
    tl.set(card, { visibility: "visible" }, C.t);
    tl.set(card, { visibility: "hidden" }, end);
    // Fondo del plano (corte seco al golpe).
    tl.set(bgLight, { opacity: C.bg === "light" ? 1 : 0 }, C.t);
    tl.set(bgDark, { opacity: C.bg === "light" ? 0 : 1 }, C.t);
    if (C.flash) tl.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.22, ease: "power2.out" }, C.t);

    // Cámara: deriva continua durante todo el plano.
    const c0 = C.cam?.from ?? { rotationZ: 0, rotationY: 0, scale: 1 };
    const c1 = C.cam?.to ?? { rotationZ: 0, rotationY: 0, scale: 1.06 };
    tl.fromTo(cam, { ...c0 }, { ...c1, duration: C.d, ease: "none" }, C.t);

    C.lines.forEach((L, li) => {
      const el = lineEl(L, theme);
      cam.appendChild(el);
      const at = C.t + (L.at ?? li * (C.stagger ?? 0.5));
      const fx = ENTER[L.enter ?? C.enter ?? "swingR"];
      if (L.split) {
        const chars = el.querySelectorAll(".ch");
        tl.from(chars, { ...fx.from, duration: fx.dur, ease: fx.ease, stagger: 0.025 }, at);
      } else {
        tl.from(el, { ...fx.from, duration: fx.dur, ease: fx.ease }, at);
      }
      if (L.chroma) {
        // Separación RGB que se cierra y termina en el brillo propio de la línea
        // (mismo nº de sombras en ambos extremos para que GSAP interpole bien).
        const c = L.color ?? "#ffffff";
        tl.fromTo(
          el,
          { textShadow: `-14px 0px 0px rgba(255,40,90,0.85), 14px 0px 0px rgba(40,220,255,0.85), 0px 0px 18px ${c}00, 0px 0px 64px ${c}00` },
          { textShadow: `0px 3px 0px rgba(0,0,0,0.6), 0px 0px 18px ${c}cc, 0px 0px 64px ${c}8c, 0px 0px 140px ${c}59`, duration: 0.35, ease: "power3.out" },
          at,
        );
      }
      // Golpe de cámara cuando entra una línea "slam".
      if ((L.enter ?? C.enter) === "slam") {
        tl.fromTo(card, { x: 0 }, { keyframes: { x: [14, -10, 6, 0] }, duration: 0.18, ease: "none" }, at + 0.04);
      }
      // Las líneas anteriores se apagan si la tarjeta es de "reemplazo".
      if (C.replace && li > 0) {
        const prev = cam.children[li - 1];
        tl.to(prev, { opacity: 0, filter: "blur(16px)", scale: 0.9, duration: 0.18, ease: "power2.in" }, at - 0.06);
      }
    });
  });

  tl.set({}, {}, R.duration);
  window.__timelines = window.__timelines || {};
  window.__timelines[R.id] = tl;
})();
