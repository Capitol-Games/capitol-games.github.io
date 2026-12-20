// menú: abrir/cerrar, se cierra con escape o clicando fuera
const menuBtn = document.getElementById("menuBtn");
const menuPanel = document.getElementById("menuPanel");
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lenis = null;

const toggleMenu = (open) => {
  if (!menuBtn || !menuPanel) return;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuPanel.classList.toggle("is-open", open);
  menuPanel.inert = !open;
};

const scrollToTarget = (href) => {
  if (!href || !href.startsWith("#")) return;
  const target = document.querySelector(href);
  if (!target) return;
  if (lenis) {
    lenis.scrollTo(target, { offset: -80 });
  } else {
    target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }
};

menuBtn?.addEventListener("click", () => toggleMenu(!menuPanel?.classList.contains("is-open")));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuPanel?.classList.contains("is-open")) {
    toggleMenu(false);
    menuBtn?.focus();
  }
});
document.addEventListener("click", (e) => {
  if (menuPanel?.classList.contains("is-open") && !e.target.closest("nav")) toggleMenu(false);
});

document.querySelectorAll("[data-lenis-link]").forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("#")) return;
    e.preventDefault();
    toggleMenu(false);
    scrollToTarget(href);
  });
});

// HERO + LENIS
document.addEventListener("DOMContentLoaded", () => {
  const isMobile = window.matchMedia("(max-width: 639.99px)").matches;

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  if (window.Lenis && !prefersReduced) {
    lenis = new Lenis({ smoothWheel: true });
    if (window.ScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
    }
    const tick = (time) => lenis.raf(time * 1000);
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

  if (!window.gsap || prefersReduced) return;

  const ctx = gsap.context(() => {
    const hero = document.querySelector("#hero-snow");
    if (!hero) return;

    const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.85 } });
    tl.from("#hero-snow .hs-pre", { y: 12, opacity: 0, duration: 0.55 }, 0.1);

    if (window.SplitText) {
      const splitTitle = new SplitText("#hs-titulo", { type: "chars" });
      tl.from(
        splitTitle.chars,
        { y: isMobile ? 16 : 28, opacity: 0, duration: 0.65, stagger: 0.045, clearProps: "transform,opacity" },
        0.22
      );
    } else {
      tl.from("#hs-titulo", { y: 20, opacity: 0, clearProps: "transform,opacity" }, 0.22);
    }

    tl.from("#hero-snow .hs-line", { scaleX: 0, transformOrigin: "left center", duration: 0.7, clearProps: "transform" }, 0.55)
      .from("#hero-snow .hs-sub", { y: 10, opacity: 0, duration: 0.55 }, 0.68);

    if (window.ScrollTrigger) {
      hero.querySelectorAll(".hs-layer[data-depth]").forEach((layer) => {
        const depth = Number(layer.dataset.depth) || 12;
        const factor = isMobile ? 0.35 : 1;
        const distance = depth * 1.4 * factor;

        gsap.fromTo(
          layer,
          { y: -distance * 0.4 },
          {
            y: distance,
            ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
          }
        );
      });
    }
  });

  window.addEventListener("beforeunload", () => ctx.revert(), { once: true });
});

// PARA EL 3D DE LA ROSA (fuera del DOMContentLoaded del hero)
document.addEventListener("DOMContentLoaded", () => {
  const visorRosa = document.getElementById("visorRosa");
  const rosaVisor = visorRosa?.closest(".rosa-visor");

  if (visorRosa && rosaVisor) {
    visorRosa.addEventListener("load", () => { rosaVisor.dataset.estado = "lista"; });
    visorRosa.addEventListener("error", () => { rosaVisor.dataset.estado = "error"; });
  }

  const seccion = document.getElementById("simbolo-poder");
  if (!seccion || !window.gsap || prefersReduced) return;

  const ctx = gsap.context(() => {
    const headerItems = seccion.querySelectorAll(".sp-header .sp-reveal");
    const rule = seccion.querySelector(".sp-rule");
    const bodyText = seccion.querySelectorAll(".lg\\:col-span-6 > .sp-mask .sp-reveal");
    const citaText = seccion.querySelector(".sp-cita .sp-reveal");
    const filasText = seccion.querySelectorAll(".sp-fila .sp-reveal");

    gsap.set(headerItems, { yPercent: 115, opacity: 0 });
    if (rule) gsap.set(rule, { scaleX: 0 });
    gsap.set(bodyText, { yPercent: 115, opacity: 0 });
    gsap.set(filasText, { yPercent: 120, opacity: 0 });
    gsap.set(".sp-cita", { clipPath: "inset(0 0 100% 0)" });
    if (citaText) gsap.set(citaText, { yPercent: 115, opacity: 0 });

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      scrollTrigger: { trigger: seccion, start: "top 76%", once: true },
    });

    tl.to(headerItems, { yPercent: 0, opacity: 1, duration: 0.75, stagger: 0.08 })
      .to(rule, { scaleX: 1, duration: 0.65, ease: "power2.inOut" }, "-=0.45")
      .to(bodyText, { yPercent: 0, opacity: 1, duration: 0.75, stagger: 0.1 }, "-=0.35")
      .to(".sp-cita", { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "power2.out" }, "-=0.45")
      .to(citaText, { yPercent: 0, opacity: 1, duration: 0.7 }, "<")
      .to(filasText, { yPercent: 0, opacity: 1, duration: 0.65, stagger: 0.07 }, "-=0.35");
  }, seccion);

  window.addEventListener("beforeunload", () => ctx.revert(), { once: true });
});

// PARA ANIMAR LEGADO
document.addEventListener("DOMContentLoaded", () => {
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const section = document.querySelector("#legado-snow");
    const items = gsap.utils.toArray(".legado-item");
    if (!section || !items.length) return;

    section.style.overflow = "clip";
    const splits = [];
    const triggers = [];

    items.forEach((item, idx) => {
      const num = item.querySelector(".legado-num");
      const targets = item.querySelectorAll(".legado-tag, .legado-titulo-item, .legado-copy, .legado-meta");
      const split = new SplitText(targets, { type: "words" });
      splits.push(split);

      const startPos = idx === 1 ? "top 62%" : "top 76%";
      const endPos = idx === 1 ? "top 24%" : "top 34%";

      const tlItem = gsap.timeline({
        scrollTrigger: { trigger: item, start: startPos, end: endPos, scrub: 0.65, invalidateOnRefresh: true },
      });

      if (num) tlItem.fromTo(num, { opacity: 0.25, y: 12 }, { opacity: 1, y: 0, duration: 0.25, ease: "none" }, 0);
      tlItem.fromTo(split.words, { opacity: 0.14, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: { each: 0.08, from: "start" }, ease: "none" }, 0.05);
      if (tlItem.scrollTrigger) triggers.push(tlItem.scrollTrigger);
    });

    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      triggers.forEach((st) => st.kill());
      splits.forEach((s) => s.revert());
      section.style.overflow = "";
    };
  });
});

// LEMA
document.addEventListener("DOMContentLoaded", () => {
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const lemaSplit = new SplitText(".lema__text", { type: "words" });
    const lemaTl = gsap.timeline({
      scrollTrigger: { trigger: "#lema", start: "top top", end: "+=120%", pin: true, scrub: 1, invalidateOnRefresh: true },
    });

    lemaTl
      .fromTo(".lema__text", { scale: 0.7, letterSpacing: "0.25em" }, { scale: 1, letterSpacing: "0em", ease: "none", duration: 1 }, 0)
      .fromTo(lemaSplit.words, { opacity: 0.08 }, { opacity: 1, stagger: 0.2, ease: "none", duration: 0.35 }, 0);

    return () => {
      lemaTl.scrollTrigger?.kill();
      lemaTl.kill();
      lemaSplit.revert();
    };
  });
});