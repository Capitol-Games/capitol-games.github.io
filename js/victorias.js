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
    else {
      const y = typeof target === "number" ? target : document.querySelector(target).offsetTop;
      window.scrollTo({ top: y, behavior: "auto" });
    }
  };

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

  // animaciones con gsap, solo si no esta activado reducir movimiento
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    const split = new SplitText(".hero__title", { type: "chars" });
    const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    heroTl
      .from(".hero__bg", { scale: 1.15, duration: 2, ease: "power2.out" })
      .from(split.chars, { yPercent: 110, opacity: 0, stagger: 0.06, duration: 0.9 }, 0.3)
      .from(".hero__sub", { y: 20, opacity: 0, duration: 0.8 }, "-=0.4")
      .from(".hero__cta", { y: 20, opacity: 0, duration: 0.8 }, "-=0.5")
      .from(".menu-btn", { opacity: 0, duration: 0.8 }, "<");

    gsap.to(".hero__bg", {
      yPercent: 18,
      ease: "none",
      scrollTrigger: { trigger: "#victorias", start: "top top", end: "bottom top", scrub: true }
    });

    gsap.from("#despues .reveal > *", {
      y: 40, opacity: 0, stagger: 0.15, duration: 0.8,
      scrollTrigger: { trigger: "#despues", start: "top 75%", toggleActions: "play none none reverse" }
    });

    return () => split.revert();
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

  window.addEventListener("load", () => ScrollTrigger.refresh());
});
