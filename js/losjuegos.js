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
    // todo lo que lleve la clase "entra" aparece subiendo cuando llega a la pantalla
    gsap.utils.toArray(".entra").forEach((el) => {
      gsap.from(el, {
        y: 40, opacity: 0, duration: 1, ease: "power2.out", clearProps: "transform,opacity",
        scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none none" }
      });
    });
  });
});

