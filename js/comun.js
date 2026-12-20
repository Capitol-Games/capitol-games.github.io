/* comun.js: lo que comparten todas las paginas. Se carga despues de gsap/lenis y antes del js de cada pagina.
   - scroll suave con lenis, conectado con scrolltrigger. Queda en window.lenis (null si esta activado reducir movimiento)
   - window.irA("#seccion"): baja con scroll suave a una seccion de la pagina
   - menu: abrir/cerrar, se cierra con escape o clicando fuera; los enlaces con data-lenis-link bajan con scroll suave */
(() => {
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // lenis. virtualScroll: deja que los pasos de victorias/tributos del inicio (script.js) decidan que hace la rueda en su zona
  let lenis = null;
  if (!reduceMotion.matches && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, virtualScroll: (datos) => (window.pasoRueda ? window.pasoRueda(datos) : true) });
    if (window.ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.lenis = lenis;

  window.irA = (destino) => {
    const el = document.querySelector(destino);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.4 });
    else el.scrollIntoView();
  };

  // menu
  const menuBtn = document.getElementById("menuBtn");
  const menuPanel = document.getElementById("menuPanel");
  if (!menuBtn || !menuPanel) return;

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
      window.irA(link.getAttribute("href"));
    });
  });
})();
