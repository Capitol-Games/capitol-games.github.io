/* =========================================================
   EL CAPITOLIO · home
   - Lenis (scroll suave) sincronizado con ScrollTrigger
   - Timeline de entrada del hero
   - Parallax con scrub, lema fijado (pin + scrub)
   - Animaciones al entrar en pantalla (toggleActions)
   - Cuenta atrás en JavaScript nativo
   - Respeta prefers-reduced-motion
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 1. Lenis + ScrollTrigger ---------- */
  let lenis = null;
  if (!reduceMotion.matches) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else document.querySelector(target).scrollIntoView();
  };

  /* ---------- 1b. Pantalla de inicio: BIENVENIDO · A · EL · CAPITOLIO ---------- */
  const intro = document.getElementById("intro");
  let resolveIntro;
  const introDone = new Promise((r) => (resolveIntro = r));
  const pageLoaded = new Promise((r) =>
    document.readyState === "complete" ? r() : window.addEventListener("load", r, { once: true })
  );

  const closeIntro = () => {
    if (!intro.isConnected || intro.dataset.closing) return;
    intro.dataset.closing = "1";
    document.body.classList.remove("is-intro");
    if (lenis) lenis.start();
    resolveIntro(); // el emblema 3D aparece mientras la intro se desvanece
    const finish = () => { intro.remove(); ScrollTrigger.refresh(); };
    if (reduceMotion.matches) return finish();
    gsap.to(intro, { opacity: 0, duration: 1.6, ease: "power1.inOut", onComplete: finish });
  };

  {
    if (lenis) lenis.stop();
    const words = gsap.utils.toArray(".intro__word");

    if (reduceMotion.matches) {
      // Sin movimiento: solo la palabra final, y fuera cuando cargue
      pageLoaded.then(() => setTimeout(closeIntro, 900));
    } else {
      // Cada palabra cruza la pantalla de izquierda a derecha, una detrás de otra
      const tl = gsap.timeline({ paused: true });
      words.forEach((w, i) => {
        tl.fromTo(w,
          { x: () => -w.offsetWidth, opacity: 1 },
          { x: () => window.innerWidth, duration: 5.6, ease: "power1.inOut" },
          i * 2.1);
      });
      tl.play();

      // Sale cuando han pasado todas las palabras Y la página ha cargado
      Promise.all([new Promise((r) => tl.eventCallback("onComplete", r)), pageLoaded])
        .then(closeIntro);
    }
  }

  /* ---------- 2. Menú desplegable ---------- */
  const menuBtn = document.getElementById("menuBtn");
  const menuPanel = document.getElementById("menuPanel");

  const toggleMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuPanel.hidden = !open;
  };
  menuBtn.addEventListener("click", () => toggleMenu(menuPanel.hidden));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menuPanel.hidden) { toggleMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (!menuPanel.hidden && !e.target.closest("nav")) toggleMenu(false);
  });

  document.querySelectorAll("[data-lenis-link]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      toggleMenu(false);
      scrollToTarget(link.getAttribute("href"));
    });
  });

  /* ---------- 3. Cuenta atrás para la próxima cosecha (4 de julio, 12:00) ---------- */
  const cd = {
    d: document.getElementById("cdDays"),
    h: document.getElementById("cdHours"),
    m: document.getElementById("cdMinutes"),
    s: document.getElementById("cdSeconds")
  };
  const nextReaping = () => {
    const now = new Date();
    let target = new Date(now.getFullYear(), 6, 4, 12, 0, 0);
    if (target <= now) target = new Date(now.getFullYear() + 1, 6, 4, 12, 0, 0);
    return target;
  };
  const target = nextReaping();
  const pad = (n, l = 2) => String(n).padStart(l, "0");
  const tick = () => {
    const diff = Math.max(0, target - new Date());
    const sec = Math.floor(diff / 1000);
    cd.d.textContent = pad(Math.floor(sec / 86400), 3);
    cd.h.textContent = pad(Math.floor((sec % 86400) / 3600));
    cd.m.textContent = pad(Math.floor((sec % 3600) / 60));
    cd.s.textContent = pad(sec % 60);
  };
  tick();
  setInterval(tick, 1000);

  /* ---------- 4. Emblema 3D: pantalla de carga y giro ---------- */
  const emblema = document.getElementById("emblema3d");
  const loader = document.getElementById("emblemaLoader");
  const loaderBar = document.getElementById("emblemaLoaderBar");
  const loaderPct = document.getElementById("emblemaLoaderPct");
  const RING = 327; // longitud del círculo (2·π·52)

  emblema.addEventListener("progress", (e) => {
    const p = e.detail.totalProgress;
    loaderBar.style.strokeDashoffset = RING * (1 - p);
    loaderPct.textContent = Math.round(p * 100) + "%";
  });

  emblema.addEventListener("load", () => {
    loaderPct.textContent = "100%";
    loader.classList.add("is-done");
    emblema.classList.add("is-loaded");
    loader.setAttribute("aria-hidden", "true");
    if (!reduceMotion.matches) {
      gsap.set(emblema, { scale: 0.6, autoAlpha: 0 });
      introDone.then(() => gsap.to(emblema, { scale: 1, autoAlpha: 1, duration: 1.4, ease: "power3.out" }));
    }
  });

  // Con movimiento reducido, el emblema se queda quieto de frente
  const syncRotation = () => {
    if (reduceMotion.matches) emblema.removeAttribute("auto-rotate");
    else emblema.setAttribute("auto-rotate", "");
  };
  syncRotation();
  reduceMotion.addEventListener("change", syncRotation);

  /* ---------- 5. Animaciones ---------- */
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    // 4a. Timeline de entrada del hero
    const heroTl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } })
      .from(".menu-btn", { x: -30, opacity: 0, duration: 0.8 }, 0.4);
    introDone.then(() => heroTl.play());

    // 4b. Al bajar, la ciudad se aleja y el emblema sube (scrub)
    gsap.timeline({
      scrollTrigger: { trigger: "#inicio", start: "top top", end: "bottom top", scrub: true }
    })
      .to(".hero__city", { yPercent: 20, scale: 1.08, ease: "none" }, 0)
      .to(".hero__emblem", { yPercent: -35, scale: 0.85, opacity: 0, ease: "none" }, 0);

    // 4c. Elementos que aparecen al entrar en pantalla
    gsap.utils.toArray(".reveal").forEach((el) => {
      gsap.from(el.children, {
        y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 80%", toggleActions: "play none none reverse" }
      });
    });

    // 4d. Escenas flotantes: entran y se mueven a distinta velocidad
    gsap.utils.toArray(".escena").forEach((el, i) => {
      gsap.from(el, {
        opacity: 0, scale: 0.85, rotate: i % 2 ? 4 : -4, duration: 0.9, ease: "back.out(1.6)",
        delay: i * 0.08,
        scrollTrigger: { trigger: ".escenas", start: "top 85%", toggleActions: "play none none reverse" }
      });
      gsap.to(el, {
        y: Number(el.dataset.speed),
        ease: "none",
        scrollTrigger: { trigger: ".escenas", start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    // 4e. El Presidente: la imagen se abre con el scroll
    gsap.fromTo(".presidente__figure img",
      { clipPath: "inset(18% 22% 18% 22%)", scale: 1.15 },
      {
        clipPath: "inset(0% 0% 0% 0%)", scale: 1, ease: "none",
        scrollTrigger: { trigger: "#presidente", start: "top 85%", end: "center 55%", scrub: true }
      });

    // 4f. Mapa: se acerca al entrar
    gsap.fromTo(".mapa__img", { scale: 1.25 }, {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: "#mapa", start: "top bottom", end: "bottom bottom", scrub: true }
    });

    // 4g. Lema fijado: las letras se encienden con el scroll (pin + scrub)
    const lemaSplit = new SplitText(".lema__text", { type: "words" });
    gsap.timeline({
      scrollTrigger: { trigger: "#lema", start: "top top", end: "+=120%", pin: true, scrub: 1 }
    })
      .from(".lema__text", { scale: 0.7, letterSpacing: "0.25em", ease: "none" }, 0)
      .from(lemaSplit.words, { opacity: 0.08, stagger: 0.25, ease: "none" }, 0);

    // 4h. Victorias: parallax del fondo + título letra a letra
    gsap.fromTo(".victorias__bg", { yPercent: -12 }, {
      yPercent: 12, ease: "none",
      scrollTrigger: { trigger: "#victorias", start: "top bottom", end: "bottom top", scrub: true }
    });
    const vSplit = new SplitText(".victorias__title", { type: "chars" });
    gsap.from(vSplit.chars, {
      yPercent: 110, opacity: 0, stagger: 0.05, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: "#victorias", start: "top 60%", toggleActions: "play none none reverse" }
    });

    return () => { lemaSplit.revert(); vSplit.revert(); };
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
});
