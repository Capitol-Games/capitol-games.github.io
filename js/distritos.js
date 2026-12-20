document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // lenis: scroll suave conectado con scrolltrigger (igual que en las otras paginas)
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

  // animaciones con gsap, solo si no esta activado reducir movimiento
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    gsap.utils.toArray(".distrito").forEach((distrito) => {
      const num = distrito.querySelector(".distrito__num");
      const foto = distrito.querySelector(".distrito__foto img");
      const info = distrito.querySelectorAll(".distrito__titulo, .distrito__industria, .distrito__texto");

      // el numero se coloca: llega desde la derecha, mas grande y transparente, y encaja en su sitio mientras el distrito sube (scrub)
      gsap.fromTo(num,
        { xPercent: 35, scale: 1.2, opacity: 0 },
        {
          xPercent: 0, scale: 1, opacity: 1, ease: "power2.out",
          scrollTrigger: { trigger: distrito, start: "top 85%", end: "top 15%", scrub: 1 }
        });

      // zoom pequeño: la foto empieza un poco mas grande y se ajusta mientras pasa el distrito (scrub)
      gsap.fromTo(foto, { scale: 1.06, transformOrigin: "50% 100%" }, {
        scale: 1, ease: "none",
        scrollTrigger: { trigger: distrito, start: "top bottom", end: "center center", scrub: true }
      });

      // entrada del texto: titulo, industria y descripcion de uno en uno (timeline + toggleActions)
      gsap.timeline({
        scrollTrigger: { trigger: distrito, start: "top 55%", toggleActions: "play none none reverse" }
      })
        .from(foto, { y: 60, opacity: 0, duration: 0.9, ease: "power3.out" })
        .from(info, { y: 30, opacity: 0, stagger: 0.12, duration: 0.7, ease: "power2.out" }, 0.15);
    });

    gsap.from("#despues .reveal > *", {
      y: 40, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: "#despues", start: "top 75%", toggleActions: "play none none reverse" }
    });
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
});