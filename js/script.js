document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // lenis: scroll suave conectado con scrolltrigger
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

  // intro: las 3 palabras entran a la vez (cada una por su lado), se juntan en el centro, se quedan un momento y suben. Cuando acaba Y ha cargado la web, aparece el 3d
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
    resolveIntro();
    const finish = () => { intro.remove(); ScrollTrigger.refresh(); };
    if (reduceMotion.matches) return finish();
    gsap.to(intro, { opacity: 0, duration: 1.6, ease: "power1.inOut", onComplete: finish });
  };

  {
    if (lenis) lenis.stop();
    const words = gsap.utils.toArray(".intro__word");

    if (reduceMotion.matches) {
      pageLoaded.then(() => setTimeout(closeIntro, 900));
    } else {
      const tl = gsap.timeline({ paused: true, delay: 0.3 });
      words.forEach((w) => {
        const lado = w.dataset.desde === "derecha" ? 1 : -1;
        tl.fromTo(w,
          { x: () => lado * window.innerWidth, opacity: 1 },
          { x: 0, duration: 2.4, ease: "power3.out" },
          0);
      });
      tl.to(words, { y: () => -window.innerHeight * 0.7, opacity: 0, duration: 0.9, ease: "power2.in", stagger: 0.08 }, "+=0.3");
      tl.play();

      Promise.all([new Promise((r) => tl.eventCallback("onComplete", r)), pageLoaded])
        .then(closeIntro);
    }
  }

  // menu: abrir/cerrar, se cierra con escape o clicando fuera
  const menuBtn = document.getElementById("menuBtn");
  const menuPanel = document.getElementById("menuPanel");

  const toggleMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuPanel.classList.toggle("is-open", open);
    menuPanel.inert = !open;
  };
  menuBtn.addEventListener("click", () => toggleMenu(!menuPanel.classList.contains("is-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuPanel.classList.contains("is-open")) { toggleMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (menuPanel.classList.contains("is-open") && !e.target.closest("nav")) toggleMenu(false);
  });

  document.querySelectorAll("[data-lenis-link]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      toggleMenu(false);
      scrollToTarget(link.getAttribute("href"));
    });
  });

  // cuenta atras hasta el 4 de julio a las 12:00 (si ya ha pasado, cuenta al del año siguiente)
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

  // emblema 3d: actualiza la carga con el evento progress y lo muestra al terminar la intro
  const emblema = document.getElementById("emblema3d");
  const loader = document.getElementById("emblemaLoader");
  const loaderBar = document.getElementById("emblemaLoaderBar");
  const loaderPct = document.getElementById("emblemaLoaderPct");
  const RING = 327;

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

  const syncRotation = () => {
    if (reduceMotion.matches) emblema.removeAttribute("auto-rotate");
    else emblema.setAttribute("auto-rotate", "");
  };
  syncRotation();
  reduceMotion.addEventListener("change", syncRotation);

  // al cogerlo se para en el momento, y al soltarlo vuelve a girar solo
  let reanudar;
  let cogido = false;
  emblema.addEventListener("pointerdown", () => {
    cogido = true;
    clearTimeout(reanudar);
    emblema.removeAttribute("auto-rotate");
  });
  const soltar = () => {
    if (!cogido) return;
    cogido = false;
    clearTimeout(reanudar);
    reanudar = setTimeout(syncRotation, 1200);
  };
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);


  // animaciones con gsap, solo si no esta activado reducir movimiento
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    const heroTl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } })
      .from(".menu-btn", { opacity: 0, duration: 0.8 }, 0.4);
    introDone.then(() => heroTl.play());

    gsap.timeline({
      scrollTrigger: { trigger: "#inicio", start: "top top", end: "bottom top", scrub: true }
    })
      .to(".hero__city", { yPercent: 20, scale: 1.08, ease: "none" }, 0)
      .to(".hero__emblem", { yPercent: -35, scale: 0.85, opacity: 0, ease: "none" }, 0);

    gsap.utils.toArray(".reveal").forEach((el) => {
      gsap.from(el.children, {
        y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 80%", toggleActions: "play none none reverse" }
      });
    });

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

    gsap.fromTo(".presidente__figure img",
      { clipPath: "inset(18% 22% 18% 22%)", scale: 1.15 },
      {
        clipPath: "inset(0% 0% 0% 0%)", scale: 1, ease: "none",
        scrollTrigger: { trigger: "#presidente", start: "top 85%", end: "center 55%", scrub: true }
      });

    gsap.fromTo(".mapa__img", { scale: 1.25 }, {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: "#mapa", start: "top bottom", end: "bottom bottom", scrub: true }
    });

    const lemaSplit = new SplitText(".lema__text", { type: "words" });
    gsap.timeline({
      scrollTrigger: { trigger: "#lema", start: "top top", end: "+=120%", pin: true, scrub: 1 }
    })
      .from(".lema__text", { scale: 0.7, letterSpacing: "0.25em", ease: "none" }, 0)
      .from(lemaSplit.words, { opacity: 0.08, stagger: 0.25, ease: "none" }, 0);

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
