document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  // el scroll suave (lenis) y el menu estan en comun.js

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