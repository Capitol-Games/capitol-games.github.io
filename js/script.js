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
      tl.to(words, { y: () => -window.innerHeight * 0.7, opacity: 0, duration: 0.6, ease: "power2.in", stagger: 0.06 }, "+=0.3");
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
    reanudar = setTimeout(syncRotation, 500);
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

// momentos: scroll horizontal del index con 6 fotos que se van colocando

(() => {
  const section = document.querySelector("#momentos");
  if (!section || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const pin = section.querySelector(".momentos__pin");
  const track = section.querySelector(".momentos__track");
  const line = section.querySelector(".momentos__line");
  const link = section.querySelector(".momentos__final a");
  const fotos = gsap.utils.toArray(".momento", section);

  // de donde sale cada foto antes de colocarse (una linea por foto, si hay mas se repiten)
  const salidas = [
    { xPercent: 35, yPercent: 45, rotation: 14 },
    { xPercent: 20, yPercent: -60, rotation: -12 },
    { xPercent: 50, yPercent: 30, rotation: -16 },
    { xPercent: 25, yPercent: 55, rotation: 10 },
    { xPercent: 40, yPercent: -40, rotation: 15 },
    { xPercent: 20, yPercent: -55, rotation: -9 },
  ];

  const mm = gsap.matchMedia();

  // si el sistema pide menos movimiento no se ejecuta y se ve la cuadricula del css
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    section.classList.add("is-horizontal");

    const distancia = () => track.offsetWidth - pin.clientWidth;

    // 1. la tira entera se mueve hacia la izquierda mientras la seccion esta fija
    // ease "none" es obligatorio para que funcione containerAnimation
    const scrollTween = gsap.to(track, {
      x: () => -distancia(),
      ease: "none",
      scrollTrigger: {
        trigger: pin,
        pin: true,
        start: "top top",
        end: () => "+=" + distancia(),
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set(line, { scaleX: self.progress }),
      },
    });

    // 2. cada foto entra torcida y se endereza en su sitio segun pasa por la pantalla
    fotos.forEach((foto, i) => {
      // las que ya se ven al llegar se colocan mientras la seccion sube, el resto en horizontal
      const yaSeVe = foto.getBoundingClientRect().left < window.innerWidth * 0.92;

      gsap
        .timeline({
          defaults: { ease: "power2.out", duration: 1 },
          scrollTrigger: yaSeVe
            ? { trigger: section, start: "top 70%", end: "top top", scrub: true }
            : {
                trigger: foto,
                containerAnimation: scrollTween,
                start: "left 92%",
                end: () => `left ${Math.max(window.innerWidth * 0.4, foto.getBoundingClientRect().left - track.getBoundingClientRect().left - distancia() + window.innerWidth * 0.04)}px`,
                scrub: true,
              },
        })
        .from(foto.querySelector(".momento__photo"), { ...salidas[i % salidas.length], scale: 0.7 })
        .from(foto.querySelector("img"), { scale: 1.5 }, 0)
        .from(foto.querySelector(".momento__info"), { autoAlpha: 0, y: 24, duration: 0.4 }, 0.6);
    });

    // 3. si se llega al enlace final con el tabulador, se lleva el scroll hasta el
    const irAlFinal = () => {
      const st = scrollTween.scrollTrigger;
      if (link.matches(":focus-visible") && st.progress < 0.95) window.scrollTo(0, st.end - 1);
    };
    link?.addEventListener("focus", irAlFinal);

    // ordena los triggers por posicion, por si hay otras secciones fijas en la pagina
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      link?.removeEventListener("focus", irAlFinal);
      section.classList.remove("is-horizontal");
    };
  });
})();

// musica
(() => {
  const musica = document.querySelector("#musica");
  const boton = document.querySelector("#musicaBtn");
  const pregunta = document.querySelector("#musicaPregunta");
  if (!musica || !boton || !pregunta) return;

  musica.volume = 0.3; // volumen, de 0 a 1
  const sonar = () => musica.play().catch(() => {});

  // icono del boton
  const pintar = (suena) => {
    boton.classList.toggle("is-on", suena);
    boton.setAttribute("aria-label", suena ? "Quitar música" : "Activar música");
  };
  musica.addEventListener("play", () => pintar(true));
  musica.addEventListener("pause", () => pintar(false));
  boton.addEventListener("click", () => (musica.paused ? sonar() : musica.pause()));

  // respuestas
  document.querySelector("#musicaSi").addEventListener("click", () => { sonar(); pregunta.close(); });
  document.querySelector("#musicaNo").addEventListener("click", () => pregunta.close());

  // mientras esta abierta no se hace scroll por detras
  ["wheel", "touchmove"].forEach((ev) =>
    pregunta.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false })
  );

  // si sales de la web (otra pestaña, minimizar) se pausa, y al volver sigue si estaba sonando
  let pausadaAlSalir = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (!musica.paused) { pausadaAlSalir = true; musica.pause(); }
    } else if (pausadaAlSalir) {
      pausadaAlSalir = false;
      sonar();
    }
  });

  // abre la pregunta con el foco en el dialogo (no en el boton Si) para que no salga la raya hasta pasar el raton
  const preguntar = () => { pregunta.showModal(); pregunta.focus(); };

  // espera a que la intro desaparezca y entonces pregunta
  const intro = document.querySelector("#intro");
  if (!intro) return preguntar();
  new MutationObserver((cambios, observador) => {
    if (intro.isConnected) return;
    observador.disconnect();
    preguntar();
  }).observe(intro.parentElement, { childList: true });
})();

// titulo de los juegos
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap.utils.toArray("#juegosTitle .linea").forEach((linea, i) => {
    gsap.from(linea, {
      xPercent: -70, opacity: 0, ease: "power2.out",
      scrollTrigger: { trigger: "#juegosTitle", start: `top ${90 - i * 12}%`, end: `top ${45 - i * 10}%`, scrub: 0.8 }
    });
  });
});


// victorias: tributos. En ordenador la seccion se queda fija y pasan en horizontal, en movil carrusel con el dedo
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("tributos")) return;

  // tributos: actualiza el contador y las rayitas segun el tributo que se ve
  const section = document.getElementById("tributos");
  const track = document.getElementById("tribTrack");
  const cards = gsap.utils.toArray(".tributo");
  const total = cards.length;
  const countEl = document.getElementById("tribCount");
  const segs = gsap.utils.toArray(".progress li");
  document.getElementById("tribTotal").textContent = String(total).padStart(2, "0");

  let current = -1;

  const setActive = (i) => {
    if (i === current) return;
    current = i;
    countEl.textContent = String(i + 1).padStart(2, "0");
    segs.forEach((s, k) => s.classList.toggle("is-done", k <= i));
  };
  setActive(0);

  // entrada de cada tributo (la usan la version de ordenador y la de movil)
  // fromTo con el valor final puesto a mano: asi la foto siempre acaba a scale 1 y se ve el marco dorado
  const revealCard = (card) => gsap.timeline()
    .fromTo(card.querySelector(".tributo__photo"), { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: "power3.out" })
    .fromTo(card.querySelector(".tributo__photo img"), { scale: 1.25 }, { scale: 1, duration: 1.2, ease: "power3.out" }, 0)
    .fromTo(card.querySelectorAll(".tributo__info > *"), { x: 40, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: "power2.out" }, "-=0.5");

  const mm = gsap.matchMedia();

  // portada: el subtitulo y "desliza para descubrir" entran despues del titulo
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from([".victorias__sub", ".victorias__cta"], {
      y: 20, opacity: 0, stagger: 0.2, duration: 0.8, ease: "power3.out", delay: 0.4,
      scrollTrigger: { trigger: "#victorias", start: "top 60%", toggleActions: "play none none reverse" }
    });
  });

  // ordenador: la seccion se queda fija y el carril se mueve en horizontal con el scroll (pin + scrub)
  mm.add("(prefers-reduced-motion: no-preference) and (min-width: 48rem)", () => {
    // scroll horizontal: pin + scrub, la distancia es lo que mide el carril menos la pantalla, y snap para que pare en cada tributo
    // distancia = donde empieza el ultimo tributo (no el scrollWidth, que en movil crece con las animaciones de entrada y descentraba las tarjetas)
    const getDistance = () => cards[cards.length - 1].getBoundingClientRect().left - track.getBoundingClientRect().left;

    const horizontal = gsap.to(track, {
      x: () => -getDistance(),
      ease: "none",
      scrollTrigger: {
        id: "tributos",
        trigger: section,
        pin: true,
        scrub: 1,
        start: "top top",
        end: () => "+=" + getDistance(),
        invalidateOnRefresh: true,
        anticipatePin: 1,
        snap: {
          snapTo: 1 / (total - 1),
          duration: { min: 0.2, max: 0.6 },
          delay: 0.05,
          ease: "power1.inOut"
        },
        onUpdate: (self) => setActive(Math.round(self.progress * (total - 1)))
      }
    });

    cards.forEach((card, i) => {
      const tl = revealCard(card).pause();
      ScrollTrigger.create(i === 0
        ? { trigger: section, start: "top 65%", animation: tl, toggleActions: "play none none reverse" }
        : { trigger: card, containerAnimation: horizontal, start: "left 70%", animation: tl, toggleActions: "play none none reverse" });
    });
  });

  // movil: carrusel que se desliza con el dedo (scroll-snap en el CSS), sin pin
  mm.add("(prefers-reduced-motion: no-preference) and (max-width: 47.99rem)", () => {
    const viewport = document.querySelector(".tributos__viewport");
    viewport.setAttribute("data-lenis-prevent", "");
    // cada tarjeta empieza escondida y se anima la primera vez que llega al centro
    const entradas = cards.map((card) => revealCard(card).pause());
    const mostrar = (i) => entradas[i].play();
    const alDeslizar = () => {
      const i = gsap.utils.clamp(0, total - 1, Math.round(viewport.scrollLeft / viewport.clientWidth));
      setActive(i);
      mostrar(i);
    };
    viewport.addEventListener("scroll", alDeslizar, { passive: true });
    ScrollTrigger.create({ trigger: section, start: "top 65%", once: true, onEnter: () => mostrar(0) });

    return () => {
      viewport.removeEventListener("scroll", alDeslizar);
      viewport.removeAttribute("data-lenis-prevent");
      viewport.scrollLeft = 0;
      entradas.forEach((tl) => tl.revert());
    };
  });

  mm.add("(prefers-reduced-motion: reduce)", () => {
    setActive(total - 1);
    gsap.set(track, { x: 0 });
  });

  // ordena los triggers por posicion (momentos y lema tambien tienen pin)
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
});
