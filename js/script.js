document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // lenis: scroll suave conectado con scrolltrigger
  let lenis = null;
  if (!reduceMotion.matches) {
    // virtualScroll: deja que los pasos de victorias/tributos (mas abajo) decidan que hace la rueda en su zona
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, virtualScroll: (datos) => (window.pasoRueda ? window.pasoRueda(datos) : true) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.lenis = lenis; // lo usa tambien el mapa de panem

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
    try { sessionStorage.setItem("capitolio-bienvenida", "1"); } catch (e) {}
    document.body.classList.remove("is-intro");
    if (lenis) lenis.start();
    resolveIntro();
    const finish = () => { intro.remove(); ScrollTrigger.refresh(); };
    if (reduceMotion.matches) return finish();
    gsap.to(intro, { opacity: 0, duration: 1.6, ease: "power1.inOut", onComplete: finish });
  };

  if (document.documentElement.classList.contains("ya-visto")) {
    // ya se vio en esta visita: fuera la intro sin animacion
    intro.remove();
    document.body.classList.remove("is-intro");
    resolveIntro();
  } else {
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
    reanudar = setTimeout(syncRotation, 200);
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

  window.addEventListener("load", () => {
    ScrollTrigger.refresh();
    // si se llega desde el menu de otra pagina (index.html#mapa, por ejemplo), se baja a esa seccion
    // una vez montadas las secciones fijas, que cambian el alto de la pagina
    const destino = location.hash && document.querySelector(location.hash);
    if (destino) {
      if (lenis) lenis.scrollTo(destino, { immediate: true, force: true });
      else destino.scrollIntoView();
    }
  });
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
  // se recuerda en esta visita si quiere musica y por donde iba, para no volver a preguntar al volver al inicio
  const guardar = (clave, valor) => { try { sessionStorage.setItem(clave, valor); } catch (e) {} };
  const leer = (clave) => { try { return sessionStorage.getItem(clave); } catch (e) { return null; } };
  window.addEventListener("pagehide", () => guardar("capitolio-musica-tiempo", String(musica.currentTime)));

  boton.addEventListener("click", () => {
    if (musica.paused) { sonar(); guardar("capitolio-musica", "si"); }
    else { musica.pause(); guardar("capitolio-musica", "no"); }
  });

  // respuestas
  document.querySelector("#musicaSi").addEventListener("click", () => { sonar(); guardar("capitolio-musica", "si"); pregunta.close(); });
  document.querySelector("#musicaNo").addEventListener("click", () => { guardar("capitolio-musica", "no"); pregunta.close(); });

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

  // si ya respondio en esta visita no se pregunta otra vez: si dijo que si, sigue sonando por donde iba
  // (si el navegador no deja que suene sola, se queda en pausa y se activa con el boton)
  const respuesta = leer("capitolio-musica");
  if (respuesta) {
    if (respuesta === "si") {
      musica.currentTime = Number(leer("capitolio-musica-tiempo")) || 0;
      sonar();
    }
    return;
  }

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
    // scroll horizontal: pin + scrub, la distancia es lo que mide el carril menos la pantalla, (los pasos de uno en uno estan al final)
    // distancia = donde empieza el ultimo tributo (no el scrollWidth, que en movil crece con las animaciones de entrada y descentraba las tarjetas)
    const getDistance = () => cards[cards.length - 1].getBoundingClientRect().left - track.getBoundingClientRect().left;

    const horizontal = gsap.to(track, {
      x: () => -getDistance(),
      ease: "none",
      scrollTrigger: {
        id: "tributos",
        trigger: section,
        pin: true,
        scrub: 0.2,
        start: "top top",
        end: () => "+=" + getDistance(),
        invalidateOnRefresh: true,
        anticipatePin: 1,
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

  // pasos: la portada de victorias hace de tope y los tributos van de uno en uno, sin quedarse a medias.
  // Puntos donde se para: portada entrando, portada entera (tope), y cada tributo (en movil, los tributos).
  // Con la rueda o el trackpad, dentro de esta zona el scroll no se mueve a mano: cada gesto desliza entero al punto
  // siguiente (o al anterior si se sube). Con el dedo, el teclado o la barra, al parar se coloca en el punto siguiente.
  // Solo con lenis (si esta activado reducir movimiento no hay pasos)
  const lenisPasos = window.lenis;
  if (lenisPasos) {
    const portada = document.getElementById("victorias");
    const stPortada = ScrollTrigger.create({ trigger: portada, start: "top bottom", end: "top top" });
    const stTributos = ScrollTrigger.create({ trigger: section, start: "top top" });
    let saltando = false;
    let esperarGestoNuevo = false;
    let ultimoEvento = 0;
    let espera;

    const puntos = () => {
      const lista = [stPortada.start, stPortada.end];
      const horizontal = ScrollTrigger.getById("tributos");
      if (horizontal) {
        for (let i = 0; i < total; i++) lista.push(horizontal.start + (horizontal.end - horizontal.start) * i / (total - 1));
      } else {
        lista.push(stTributos.start);
      }
      return lista;
    };

    // el punto al que hay que ir desde y en esa direccion, o null si y queda fuera de la zona
    const destinoDesde = (y, dir) => {
      const p = puntos();
      const ultimo = p[p.length - 1];
      if (dir > 0) return y >= p[0] - 2 && y < ultimo - 2 ? p.find((q) => q > y + 2) : null;
      return y > p[0] + 2 && y <= ultimo + 2 ? [...p].reverse().find((q) => q < y - 2) : null;
    };

    const saltar = (destino) => {
      saltando = true;
      esperarGestoNuevo = true;
      lenisPasos.scrollTo(destino, { duration: 0.75, force: true, onComplete: () => { saltando = false; } });
    };

    // rueda / trackpad. Un gesto = un paso: lo que siga llegando del mismo gesto (inercia del trackpad) se ignora
    window.pasoRueda = ({ deltaY, event }) => {
      if (!event.type.includes("wheel") || event.ctrlKey) return true;
      const ahora = performance.now();
      const gestoNuevo = ahora - ultimoEvento > 200;
      ultimoEvento = ahora;
      const bloquear = () => { event.preventDefault(); return false; };

      if (saltando) return bloquear();
      if (esperarGestoNuevo && !gestoNuevo) return bloquear();
      esperarGestoNuevo = false;
      if (Math.abs(deltaY) < 1) return true;

      const destino = destinoDesde(lenisPasos.scroll, Math.sign(deltaY));
      if (destino === null || destino === undefined) return true;   // fuera de la zona: scroll normal
      saltar(destino);
      return bloquear();
    };

    // dedo, teclado o barra de scroll: al parar dentro de la zona se coloca en el punto siguiente
    const colocar = () => {
      if (saltando) return;
      const y = lenisPasos.scroll;
      const p = puntos();
      if (p.some((q) => Math.abs(q - y) < 3)) return;
      const destino = destinoDesde(y, lenisPasos.direction < 0 ? -1 : 1);
      if (destino !== null && destino !== undefined) saltar(destino);
    };
    lenisPasos.on("scroll", () => {
      clearTimeout(espera);
      espera = setTimeout(colocar, 120);
    });
  }

  // ordena los triggers por posicion (momentos y lema tambien tienen pin)
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
});


// mapa de panem (el mismo que en distritos). En ordenador al pasar el raton sale el logo y la ficha a la derecha,
// en movil se toca y se abre el mapa grande. "Ver mas" lleva a la ficha del distrito en distritos.html
document.addEventListener("DOMContentLoaded", () => {
  const mapa = document.querySelector("#mapa .mapa-panem__mapa");
  if (!mapa) return;

  // datos de cada distrito (los mismos que en la lista de distritos.html)
  const DISTRITOS = {
    "01": {"foto": "img/distritos/distrito-1.webp", "titulo": "Distrito 01", "industria": "Joyas y lujo"},
    "02": {"foto": "img/distritos/distrito-2.webp", "titulo": "Distrito 02", "industria": "Cantería y defensa"},
    "03": {"foto": "img/distritos/distrito-3.webp", "titulo": "Distrito 03", "industria": "Tecnología"},
    "04": {"foto": "img/distritos/distrito-4.webp", "titulo": "Distrito 04", "industria": "Pesca"},
    "05": {"foto": "img/distritos/distrito-5.webp", "titulo": "Distrito 05", "industria": "Energía"},
    "06": {"foto": "img/distritos/distrito-6.webp", "titulo": "Distrito 06", "industria": "Transporte"},
    "07": {"foto": "img/distritos/distrito-7.webp", "titulo": "Distrito 07", "industria": "Madera"},
    "08": {"foto": "img/distritos/distrito-8.webp", "titulo": "Distrito 08", "industria": "Textil"},
    "09": {"foto": "img/distritos/distrito-9.webp", "titulo": "Distrito 09", "industria": "Cereales"},
    "10": {"foto": "img/distritos/distrito-10.webp", "titulo": "Distrito 10", "industria": "Ganadería"},
    "11": {"foto": "img/distritos/distrito-11.webp", "titulo": "Distrito 11", "industria": "Agricultura"},
    "12": {"foto": "img/distritos/distrito-12.webp", "titulo": "Distrito 12", "industria": "Minería"},
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const lenis = window.lenis;
  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else document.querySelector(target).scrollIntoView();
  };

  const ficha = document.getElementById("mapaFicha");
  const fichaSitio = ficha.parentElement;
  const fichaFoto = ficha.querySelector(".ficha__foto");
  const fichaEtiqueta = ficha.querySelector(".ficha__etiqueta");
  const fichaTitulo = ficha.querySelector(".ficha__titulo");
  const fichaIndustria = ficha.querySelector(".ficha__industria");
  const fichaVerMas = ficha.querySelector(".ficha__vermas");
  const fichaCerrar = ficha.querySelector(".ficha__cerrar");
  const conRaton = window.matchMedia("(hover: hover) and (pointer: fine)");
  const esOrdenador = window.matchMedia("(min-width: 64rem)");

  // mapa grande (movil): se copian dentro el mapa y los puntos del mapa pequeño
  const mapaGrande = document.getElementById("mapaGrande");
  const scrollGrande = mapaGrande.querySelector(".mapa-grande__scroll");
  const lienzo = mapaGrande.querySelector(".mapa-grande__lienzo");
  lienzo.append(mapa.querySelector("img").cloneNode(), mapa.querySelector(".mapa-panem__puntos").cloneNode(true));
  lienzo.querySelector("img").alt = "";
  lienzo.querySelectorAll("img").forEach((img) => img.removeAttribute("loading"));

  const botonesPequeno = [...mapa.querySelectorAll(".punto__btn")];
  const botonesGrande = [...lienzo.querySelectorAll(".punto__btn")];
  const botones = [...botonesPequeno, ...botonesGrande];

  const datosDe = (id) => {
    if (id === "capitolio") {
      return { foto: "img/distritos/mapa/logo-capitolio.webp", etiqueta: "Corazón de Panem", titulo: "El Capitolio",
               industria: "Sede del Presidente Snow", enlace: "#presidente" };
    }
    if (id === "13") {
      return { foto: "img/distritos/mapa/logo-13.webp", etiqueta: "Acceso denegado", titulo: "Distrito 13",
               industria: "Zona no autorizada", enlace: null, censurado: true };
    }
    return { ...DISTRITOS[id], etiqueta: "Panem", enlace: "distritos.html#distrito-" + id };
  };

  // glitch del 13: se quita la clase y se vuelve a poner para que la animacion empiece de nuevo
  const glitch = (destino) => {
    destino.classList.remove("is-glitch");
    void destino.offsetWidth;
    destino.classList.add("is-glitch");
    setTimeout(() => destino.classList.remove("is-glitch"), 700);
  };

  let activo = null;

  const mostrar = (btn) => {
    const id = btn.dataset.distrito;
    if (activo === id) return;
    activo = id;
    // se marca el distrito en los dos mapas a la vez
    botones.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.distrito === id)));

    const datos = datosDe(id);
    fichaFoto.src = datos.foto;
    fichaEtiqueta.textContent = datos.etiqueta;
    fichaTitulo.textContent = datos.titulo;
    fichaIndustria.textContent = datos.industria;
    fichaVerMas.hidden = !datos.enlace;
    if (datos.enlace) fichaVerMas.setAttribute("href", datos.enlace);
    ficha.classList.toggle("is-censurado", Boolean(datos.censurado));
    if (datos.censurado) glitch(btn.closest(".mapa-panem__mapa"));

    // pequeña entrada de la ficha cada vez que cambia
    if (!reduceMotion.matches) {
      gsap.fromTo(ficha.querySelectorAll(".ficha__contenido > *"), { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: "power2.out", overwrite: true });
    }
  };

  // en movil la ficha es una tarjeta que sube desde abajo
  const abrirFicha = () => ficha.setAttribute("data-abierta", "true");
  const cerrarFicha = () => ficha.setAttribute("data-abierta", "false");

  // abrir el mapa grande. Si se ha tocado un distrito, el mapa se abre centrado en el y con su ficha
  const abrirGrande = (btn) => {
    mapaGrande.append(ficha);              // la ficha se mete dentro de la ventana para que se vea encima del mapa
    mapaGrande.classList.remove("is-movido");
    mapaGrande.showModal();
    if (lenis) lenis.stop();
    document.documentElement.style.overflow = "hidden";

    const punto = btn ? lienzo.querySelector(`[data-distrito="${btn.dataset.distrito}"]`).parentElement : null;
    const x = punto ? parseFloat(punto.style.getPropertyValue("--x")) / 100 : 0.45;
    const y = punto ? parseFloat(punto.style.getPropertyValue("--y")) / 100 : 0.45;
    centrando = true;
    setTimeout(() => { centrando = false; }, 300);
    scrollGrande.scrollLeft = lienzo.offsetWidth * x - scrollGrande.clientWidth / 2;
    scrollGrande.scrollTop = lienzo.offsetHeight * y - scrollGrande.clientHeight / 2;

    if (btn) {
      activo = null;
      mostrar(lienzo.querySelector(`[data-distrito="${btn.dataset.distrito}"]`));
      abrirFicha();
    } else {
      cerrarFicha();
    }
    mapaGrande.querySelector(".mapa-grande__cerrar").focus();
  };

  // al cerrar (con la X, con Escape o con ver mas) todo vuelve a su sitio
  const alCerrarGrande = () => {
    if (ficha.parentElement !== fichaSitio) fichaSitio.append(ficha);
    cerrarFicha();
    document.documentElement.style.overflow = "";
    if (lenis) lenis.start();
  };
  mapaGrande.addEventListener("close", alCerrarGrande);
  mapaGrande.querySelector(".mapa-grande__cerrar").addEventListener("click", () => mapaGrande.close());

  // la pista de "arrastra" se va en cuanto se mueve el mapa
  // (el primer scroll lo hace el propio codigo al centrar el mapa, ese no cuenta)
  let centrando = false;
  scrollGrande.addEventListener("scroll", () => { if (!centrando) mapaGrande.classList.add("is-movido"); }, { passive: true });

  // mapa pequeño: en ordenador funciona con el raton; en movil cualquier toque abre el mapa grande
  botonesPequeno.forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("mouseenter", () => { if (conRaton.matches) mostrar(btn); });
    btn.addEventListener("focus", () => { if (esOrdenador.matches) mostrar(btn); });
    btn.addEventListener("click", (e) => {
      if (esOrdenador.matches) { mostrar(btn); return; }
      e.stopPropagation();
      abrirGrande(btn);
    });
  });
  mapa.addEventListener("click", (e) => {
    if (!esOrdenador.matches && !e.target.closest(".punto__btn")) abrirGrande(null);
  });

  // mapa grande: tocar un distrito muestra su ficha
  botonesGrande.forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => { mostrar(btn); abrirFicha(); });
  });

  fichaCerrar.addEventListener("click", cerrarFicha);

  // si se pasa a ordenador con el mapa grande abierto (girar la tablet, por ejemplo), se cierra
  esOrdenador.addEventListener("change", (e) => { if (e.matches && mapaGrande.open) mapaGrande.close(); });

  // ver mas: el capitolio baja al presidente con scroll suave; los distritos van a distritos.html
  fichaVerMas.addEventListener("click", (e) => {
    const destino = fichaVerMas.getAttribute("href");
    if (destino.startsWith("#")) {
      e.preventDefault();
      if (mapaGrande.open) { mapaGrande.close(); alCerrarGrande(); }
      cerrarFicha();
      scrollToTarget(destino);
    }
  });

  // al llegar a la seccion el mapa sube y los puntos aparecen uno a uno
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.timeline({
      scrollTrigger: { trigger: mapa, start: "top 75%", toggleActions: "play none none reverse" }
    })
      .from(mapa, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out" })
      .from(mapa.querySelectorAll(".punto"), { opacity: 0, scale: 0.3, stagger: 0.05, duration: 0.4, ease: "back.out(2)" }, "-=0.4");
  });
});
