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

  // ===================== MAPA DE PANEM =====================
  // los datos de cada distrito (foto, titulo e industria) se leen de la lista de distritos de esta misma pagina
  const mapa = document.querySelector(".mapa-panem__mapa");
  if (mapa) {
    const seccionMapa = document.getElementById("mapa-panem");
    const ficha = document.getElementById("mapaFicha");
    const fichaSitio = ficha.parentElement;
    const fichaFoto = ficha.querySelector(".ficha__foto");
    const fichaEtiqueta = ficha.querySelector(".ficha__etiqueta");
    const fichaTitulo = ficha.querySelector(".ficha__titulo");
    const fichaIndustria = ficha.querySelector(".ficha__industria");
    const fichaVerMas = ficha.querySelector(".ficha__vermas");
    const fichaCerrar = ficha.querySelector(".ficha__cerrar");
    const conRaton = window.matchMedia("(hover: hover) and (pointer: fine)");
    const esOrdenador = window.matchMedia("(min-width: 64rem)");

    // mapa grande (movil): se copian dentro el mapa y los puntos del mapa pequeño
    const mapaGrande = document.getElementById("mapaGrande");
    const scrollGrande = mapaGrande.querySelector(".mapa-grande__scroll");
    const lienzo = mapaGrande.querySelector(".mapa-grande__lienzo");
    lienzo.append(mapa.querySelector("img").cloneNode(), mapa.querySelector(".mapa-panem__puntos").cloneNode(true));
    lienzo.querySelector("img").alt = "";
    lienzo.querySelectorAll("img").forEach((img) => img.removeAttribute("loading"));

    const botonesPequeno = [...mapa.querySelectorAll(".punto__btn")];
    const botonesGrande = [...lienzo.querySelectorAll(".punto__btn")];
    const botones = [...botonesPequeno, ...botonesGrande];

    const datosDe = (id) => {
      if (id === "capitolio") {
        return { foto: "img/distritos/mapa/logo-capitolio.webp", etiqueta: "Corazón de Panem", titulo: "El Capitolio",
                 industria: "Sede del Presidente Snow", enlace: "index.html#presidente" };
      }
      if (id === "13") {
        return { foto: "img/distritos/mapa/logo-13.webp", etiqueta: "Acceso denegado", titulo: "Distrito 13",
                 industria: "Zona no autorizada", enlace: null, censurado: true };
      }
      const distrito = document.getElementById("distrito-" + id);
      return {
        foto: distrito.querySelector(".distrito__foto img").getAttribute("src"),
        etiqueta: "Panem",
        titulo: distrito.querySelector(".distrito__titulo").textContent,
        industria: distrito.querySelector(".distrito__industria").textContent,
        enlace: "#distrito-" + id
      };
    };

    // glitch del 13: se quita la clase y se vuelve a poner para que la animacion empiece de nuevo
    const glitch = (destino) => {
      destino.classList.remove("is-glitch");
      void destino.offsetWidth;
      destino.classList.add("is-glitch");
      setTimeout(() => destino.classList.remove("is-glitch"), 700);
    };

    let activo = null;

    const mostrar = (btn) => {
      const id = btn.dataset.distrito;
      if (activo === id) return;
      activo = id;
      // se marca el distrito en los dos mapas a la vez
      botones.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.distrito === id)));

      const datos = datosDe(id);
      fichaFoto.src = datos.foto;
      fichaEtiqueta.textContent = datos.etiqueta;
      fichaTitulo.textContent = datos.titulo;
      fichaIndustria.textContent = datos.industria;
      fichaVerMas.hidden = !datos.enlace;
      if (datos.enlace) fichaVerMas.setAttribute("href", datos.enlace);
      ficha.classList.toggle("is-censurado", Boolean(datos.censurado));
      if (datos.censurado) glitch(btn.closest(".mapa-panem__mapa"));

      // pequeña entrada de la ficha cada vez que cambia
      if (!reduceMotion.matches) {
        gsap.fromTo(ficha.querySelectorAll(".ficha__contenido > *"), { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: "power2.out", overwrite: true });
      }
    };

    // en movil la ficha es una tarjeta que sube desde abajo
    const abrirFicha = () => ficha.setAttribute("data-abierta", "true");
    const cerrarFicha = () => ficha.setAttribute("data-abierta", "false");

    // abrir el mapa grande. Si se ha tocado un distrito, el mapa se abre centrado en el y con su ficha
    const abrirGrande = (btn) => {
      mapaGrande.append(ficha);              // la ficha se mete dentro de la ventana para que se vea encima del mapa
      mapaGrande.classList.remove("is-movido");
      mapaGrande.showModal();
      if (lenis) lenis.stop();
      document.documentElement.style.overflow = "hidden";

      const punto = btn ? lienzo.querySelector(`[data-distrito="${btn.dataset.distrito}"]`).parentElement : null;
      const x = punto ? parseFloat(punto.style.getPropertyValue("--x")) / 100 : 0.45;
      const y = punto ? parseFloat(punto.style.getPropertyValue("--y")) / 100 : 0.45;
      centrando = true;
      setTimeout(() => { centrando = false; }, 300);
      scrollGrande.scrollLeft = lienzo.offsetWidth * x - scrollGrande.clientWidth / 2;
      scrollGrande.scrollTop = lienzo.offsetHeight * y - scrollGrande.clientHeight / 2;

      if (btn) {
        activo = null;
        mostrar(lienzo.querySelector(`[data-distrito="${btn.dataset.distrito}"]`));
        abrirFicha();
      } else {
        cerrarFicha();
      }
      mapaGrande.querySelector(".mapa-grande__cerrar").focus();
    };

    // al cerrar (con la X, con Escape o con ver mas) todo vuelve a su sitio
    const alCerrarGrande = () => {
      if (ficha.parentElement !== fichaSitio) fichaSitio.append(ficha);
      cerrarFicha();
      document.documentElement.style.overflow = "";
      if (lenis) lenis.start();
    };
    mapaGrande.addEventListener("close", alCerrarGrande);
    mapaGrande.querySelector(".mapa-grande__cerrar").addEventListener("click", () => mapaGrande.close());

    // la pista de "arrastra" se va en cuanto se mueve el mapa
    // (el primer scroll lo hace el propio codigo al centrar el mapa, ese no cuenta)
    let centrando = false;
    scrollGrande.addEventListener("scroll", () => { if (!centrando) mapaGrande.classList.add("is-movido"); }, { passive: true });

    // mapa pequeño: en ordenador funciona con el raton; en movil cualquier toque abre el mapa grande
    botonesPequeno.forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("mouseenter", () => { if (conRaton.matches) mostrar(btn); });
      btn.addEventListener("focus", () => { if (esOrdenador.matches) mostrar(btn); });
      btn.addEventListener("click", (e) => {
        if (esOrdenador.matches) { mostrar(btn); return; }
        e.stopPropagation();
        abrirGrande(btn);
      });
    });
    mapa.addEventListener("click", (e) => {
      if (!esOrdenador.matches && !e.target.closest(".punto__btn")) abrirGrande(null);
    });

    // mapa grande: tocar un distrito muestra su ficha
    botonesGrande.forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => { mostrar(btn); abrirFicha(); });
    });

    fichaCerrar.addEventListener("click", cerrarFicha);

    // si se pasa a ordenador con el mapa grande abierto (girar la tablet, por ejemplo), se cierra
    esOrdenador.addEventListener("change", (e) => { if (e.matches && mapaGrande.open) mapaGrande.close(); });

    // ver mas: si es un distrito de esta pagina, scroll suave con lenis; si es el capitolio, va al index
    fichaVerMas.addEventListener("click", (e) => {
      const destino = fichaVerMas.getAttribute("href");
      if (destino.startsWith("#")) {
        e.preventDefault();
        if (mapaGrande.open) { mapaGrande.close(); alCerrarGrande(); }
        cerrarFicha();
        scrollToTarget(destino);
      }
    });
  }

  // animaciones con gsap, solo si no esta activado reducir movimiento
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {

    // mapa: el mapa sube y los puntos aparecen uno a uno al llegar a la seccion (timeline + toggleActions)
    // (solo el mapa pequeño: el del mapa grande no se anima con el scroll)
    const mapaPequeno = document.querySelector("#mapa-panem .mapa-panem__mapa:not(.mapa-grande__lienzo)");
    if (mapaPequeno) {
      gsap.timeline({
        scrollTrigger: { trigger: mapaPequeno, start: "top 75%", toggleActions: "play none none reverse" }
      })
        .from(mapaPequeno, { y: 50, opacity: 0, duration: 0.9, ease: "power3.out" })
        .from(mapaPequeno.querySelectorAll(".punto"), { opacity: 0, scale: 0.3, stagger: 0.05, duration: 0.4, ease: "back.out(2)" }, "-=0.4");
    }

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