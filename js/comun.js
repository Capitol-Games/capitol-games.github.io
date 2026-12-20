/* comun.js: lo que comparten todas las paginas. Se carga despues de gsap/lenis y antes del js de cada pagina.
   - scroll suave con lenis, conectado con scrolltrigger. Queda en window.lenis (null si esta activado reducir movimiento)
   - window.irA("#seccion"): baja con scroll suave a una seccion de la pagina
   - menu: abrir/cerrar, se cierra con escape o clicando fuera; los enlaces con data-lenis-link bajan con scroll suave */
(() => {
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // lenis: scroll suave, conectado con scrolltrigger
  let lenis = null;
  if (!reduceMotion.matches && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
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

  // bloquearScroll(true/false): la pagina no se mueve mientras sale la bienvenida o la rebelion
  const teclasScroll = [" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"];
  let posBloqueo = null;
  const frenar = (e) => { if (e.cancelable) e.preventDefault(); };
  const frenarTecla = (e) => { if (teclasScroll.includes(e.key) && !e.target.closest?.("input, textarea, select, button, dialog")) e.preventDefault(); };
  const quieta = () => { if (posBloqueo !== null && window.scrollY !== posBloqueo) window.scrollTo(0, posBloqueo); };
  window.bloquearScroll = (bloquear) => {
    if (bloquear && posBloqueo === null) {
      posBloqueo = window.scrollY;
      lenis?.stop();
      window.addEventListener("wheel", frenar, { passive: false });
      window.addEventListener("touchmove", frenar, { passive: false });
      window.addEventListener("keydown", frenarTecla);
      window.addEventListener("scroll", quieta);
    } else if (!bloquear && posBloqueo !== null) {
      posBloqueo = null;
      window.removeEventListener("wheel", frenar);
      window.removeEventListener("touchmove", frenar);
      window.removeEventListener("keydown", frenarTecla);
      window.removeEventListener("scroll", quieta);
      lenis?.start();
    }
  };

  // movil: al tocar un boton se ve un momento el efecto del hover
  const tocables = "button, a, [role='button'], .punto";
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    const el = e.target.closest?.(tocables);
    if (!el) return;
    el.classList.remove("is-tocado");
    el.classList.add("is-tocado");
    clearTimeout(el._destello);
    el._destello = setTimeout(() => el.classList.remove("is-tocado"), 450);
  }, { passive: true });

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
