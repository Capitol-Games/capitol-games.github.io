
// <!-- PARA EL 3D DE LA ROSA -->
document.addEventListener('DOMContentLoaded', () => {
  const visorRosa = document.getElementById('visorRosa');
  const resetRosa = document.getElementById('resetRosa');
  const toggleRotacionRosa = document.getElementById('toggleRotacionRosa');
  const rosaVisor = visorRosa?.closest('.rosa-visor');

  if (visorRosa && rosaVisor) {
    visorRosa.addEventListener('load', () => {
      rosaVisor.dataset.estado = 'lista';
    });

    visorRosa.addEventListener('error', () => {
      rosaVisor.dataset.estado = 'error';
    });
  }

  if (resetRosa && visorRosa) {
    resetRosa.addEventListener('click', () => {
      visorRosa.cameraOrbit = '0deg 75deg 105%';
      visorRosa.fieldOfView = 'auto';
    });
  }

  if (toggleRotacionRosa && visorRosa) {
    toggleRotacionRosa.addEventListener('click', () => {
      const estaGirando = visorRosa.hasAttribute('auto-rotate');
      if (estaGirando) {
        visorRosa.removeAttribute('auto-rotate');
        toggleRotacionRosa.textContent = 'Reanudar giro';
        toggleRotacionRosa.setAttribute('aria-pressed', 'false');
      } else {
        visorRosa.setAttribute('auto-rotate', '');
        toggleRotacionRosa.textContent = 'Pausar giro';
        toggleRotacionRosa.setAttribute('aria-pressed', 'true');
      }
    });
  }
});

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

document.addEventListener('DOMContentLoaded', () => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 639.99px)').matches;

  // Lenis conectado a ScrollTrigger para que el parallax no vaya a tirones
  let lenis = null;
  if (window.Lenis && !prefersReduced) {
    lenis = new Lenis({ smoothWheel: true });
    if (window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
    }
    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    if (window.gsap) {
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        tick(t / 1000);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }
  document.querySelectorAll('a[data-lenis-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { offset: -80 });
      } else {
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    });
  });

  if (!window.gsap || prefersReduced) return;

  const ctx = gsap.context(() => {
    const hero = document.querySelector('#hero-snow');
    if (!hero) return;

    // 1) Entrada editorial al cargar (sin rebotes)
    const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.85 } });

    tl.from('#hero-snow .hs-pre', { y: 12, opacity: 0, duration: 0.55 }, 0.1);

    if (window.SplitText) {
      const splitTitle = new SplitText('#hs-titulo', { type: 'chars' });
      tl.from(
        splitTitle.chars,
        {
          y: isMobile ? 16 : 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.045,
          clearProps: 'transform,opacity'
        },
        0.22
      );
    } else {
      tl.from('#hs-titulo', { y: 20, opacity: 0, clearProps: 'transform,opacity' }, 0.22);
    }

    tl.from(
      '#hero-snow .hs-line',
      { scaleX: 0, transformOrigin: 'left center', duration: 0.7, clearProps: 'transform' },
      0.55
    ).from('#hero-snow .hs-sub', { y: 10, opacity: 0, duration: 0.55 }, 0.68);

    // 2) Parallax por capas al hacer scroll (suave en móvil para no despegar el fondo)
    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);

      hero.querySelectorAll('.hs-layer[data-depth]').forEach((layer) => {
        const depth = Number(layer.dataset.depth) || 12;
        const factor = isMobile ? 0.35 : 1;
        const distance = depth * 1.4 * factor;

        gsap.fromTo(
          layer,
          { y: -distance * 0.4 },
          {
            y: distance,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      });
    }

    const band = document.querySelector('.hs-band');
    if (band && window.ScrollTrigger) {
      const emblemaImg = band.querySelector('.hs-band__emblema');
      const textoBand = band.querySelector('.hs-band__texto');

      if (emblemaImg) {
        gsap.from(emblemaImg, {
          scale: 0.94,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: band,
            start: 'top 90%',
            once: true
          }
        });
      }

      if (textoBand) {
        textoBand.classList.add('is-typing');

        const terminarEscritura = () => {
          textoBand.classList.remove('is-typing');
          textoBand.classList.add('is-typed');
        };

        if (window.SplitText) {
          gsap.registerPlugin(SplitText);
          const splitLema = new SplitText(textoBand, { type: 'chars' });

          gsap.set(splitLema.chars, { opacity: 0 });
          gsap.to(splitLema.chars, {
            opacity: 1,
            duration: 0.04,
            stagger: { each: 0.038, from: 'start' },
            ease: 'none',
            onComplete: terminarEscritura,
            scrollTrigger: {
              trigger: band,
              start: 'top 88%',
              once: true
            }
          });
        } else {
          gsap.fromTo(
            textoBand,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: 1.8,
              ease: 'steps(42)',
              onComplete: terminarEscritura,
              scrollTrigger: {
                trigger: band,
                start: 'top 88%',
                once: true
              }
            }
          );
        }
      }
    }
  });
  

  window.addEventListener('beforeunload', () => ctx.revert(), { once: true });
});


// <!-- PARA ANIMAR LAS TARJETAS DE LEGADO -->
if (window.gsap && window.ScrollTrigger && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('#legado-snow .legado-card', {
    y: 24,
    opacity: 0,
    duration: 0.7,
    stagger: 0.14,
    ease: 'power2.out',
    clearProps: 'transform,opacity',
    scrollTrigger: {
      trigger: '#legado-snow',
      start: 'top 82%',
      once: true
    }
  });
}


