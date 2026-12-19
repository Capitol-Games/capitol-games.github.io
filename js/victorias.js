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

    const revealCard = (card) => gsap.timeline()
      .from(card.querySelector(".tributo__photo"), { x: -60, opacity: 0, duration: 0.8, ease: "power3.out" })
      .from(card.querySelector(".tributo__photo img"), { scale: 1.25, duration: 1.2, ease: "power3.out" }, 0)
      .from(card.querySelectorAll(".tributo__info > *"), { x: 40, opacity: 0, stagger: 0.08, duration: 0.6, ease: "power2.out" }, "-=0.5");

    cards.forEach((card, i) => {
      const tl = revealCard(card).pause();
      ScrollTrigger.create(i === 0
        ? { trigger: section, start: "top 65%", animation: tl, toggleActions: "play none none reverse" }
        : { trigger: card, containerAnimation: horizontal, start: "left 70%", animation: tl, toggleActions: "play none none reverse" });
    });

    gsap.from("#despues .reveal > *", {
      y: 40, opacity: 0, stagger: 0.15, duration: 0.8,
      scrollTrigger: { trigger: "#despues", start: "top 75%", toggleActions: "play none none reverse" }
    });

    return () => split.revert();
  });

  mm.add("(prefers-reduced-motion: reduce)", () => {
    setActive(total - 1);
    gsap.set(track, { x: 0 });
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
});
