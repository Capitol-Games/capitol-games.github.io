document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  // el scroll suave (lenis) y el menu estan en comun.js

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