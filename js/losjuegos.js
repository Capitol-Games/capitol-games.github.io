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

// origen: la pantalla se queda fija y al bajar cada imagen se funde con la siguiente y cambia el texto
document.addEventListener("DOMContentLoaded", () => {
  const origen = document.querySelector("#origen");
  if (!origen) return;

  const lista = origen.querySelector(".origen__lista");
  const capitulos = gsap.utils.toArray(".capitulo", origen);

  // con movimiento reducido no se ejecuta y los capitulos salen uno debajo de otro
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    origen.classList.add("is-fija");

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: lista,
        pin: true,
        start: "top top",
        end: () => "+=" + window.innerHeight * capitulos.length * 1.5, 
        scrub: 0.6,
        invalidateOnRefresh: true
      }
    });

    capitulos.forEach((cap, i) => {
      const foto = cap.querySelector(".capitulo__foto");
      const textos = cap.querySelector(".capitulo__info").children;
      const inicio = i * 2;

      // zoom lento de la imagen mientras se ve
      tl.fromTo(foto, { scale: 1.15 }, { scale: 1, duration: 2.6 }, inicio);

      if (i > 0) {
        const anterior = capitulos[i - 1].querySelector(".capitulo__info");
        tl.to(anterior, { opacity: 0, y: -40, duration: 0.4 }, inicio - 0.3)
          .from(cap, { opacity: 0, duration: 0.7 }, inicio)
          .from(textos, { opacity: 0, y: 40, stagger: 0.12, duration: 0.4 }, inicio + 0.5);
      }
    });

    return () => origen.classList.remove("is-fija");
  });
});