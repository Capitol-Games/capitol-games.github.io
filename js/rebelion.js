/* rebelion.js: la interrupcion de la rebelion. Se carga en TODAS las paginas.
   - Cuenta el tiempo que el usuario lleva en la web (sumando todas las paginas) con sessionStorage.
   - Abajo a la izquierda se ve "Señal del Capitolio: estable". En los ultimos 15 s pasa a "inestable" y parpadea.
   - A los 2 minutos: glitch, "señal interrumpida", la pintada del sinsajo con una frase (unos 5 s),
     otro glitch y el aviso de "conexion restablecida". Solo pasa una vez por visita.
   - Para probarlo sin esperar: añadir ?rebelion al final de la url (salta a los 5 segundos). */
document.addEventListener("DOMContentLoaded", () => {
  const ESPERA = 120000;          // 2 minutos
  const AVISO = 15000;            // los ultimos 15 s la señal parpadea
  const CLAVE_TIEMPO = "rebelion-tiempo";
  const CLAVE_VISTA = "rebelion-vista";
  const FRASE = "Si nosotros ardemos, tú ardes con nosotros";

  const prueba = new URLSearchParams(location.search).has("rebelion");
  if (prueba) {
    sessionStorage.removeItem(CLAVE_VISTA);
    sessionStorage.setItem(CLAVE_TIEMPO, String(ESPERA - 5000));
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- html que se añade a la pagina ----------
  document.body.insertAdjacentHTML("beforeend", `
    <p class="senal" data-estado="estable" aria-live="polite">
      <span class="senal__punto" aria-hidden="true"></span>
      <span>Señal del Capitolio: <b class="senal__estado">estable</b></span>
    </p>

    <div class="rebelion" hidden>
      <picture class="rebelion__imagen">
        <source media="(orientation: portrait)" srcset="img/rebelion/sinsajo-vertical.webp" />
        <img src="img/rebelion/sinsajo.webp" alt="Pintada roja del sinsajo en un muro, el símbolo de la rebelión" width="1670" height="941" />
      </picture>
      <div class="rebelion__mensaje" role="alert">
        <p class="rebelion__frase" aria-label="${FRASE}"></p>
        <p class="rebelion__firma">— El Sinsajo</p>
      </div>
      <p class="rebelion__corte" aria-hidden="true">Señal interrumpida</p>
      <div class="rebelion__franjas" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="rebelion__ruido" aria-hidden="true"></div>
    </div>

    <p class="rebelion-aviso" role="status" hidden>
      <span class="rebelion-aviso__titulo">Conexión con el Capitolio restablecida</span>
      <span class="rebelion-aviso__texto">El Capitolio lamenta la interrupción. Que la suerte esté siempre de vuestra parte.</span>
    </p>
  `);

  const senal = document.querySelector(".senal");
  const senalEstado = senal.querySelector(".senal__estado");
  const rebelion = document.querySelector(".rebelion");
  const frase = rebelion.querySelector(".rebelion__frase");
  const aviso = document.querySelector(".rebelion-aviso");

  // la frase se escribe letra a letra: cada letra va en un <span>, y cada palabra en otro para que no se corte a la mitad
  frase.innerHTML = FRASE.split(" ")
    .map((palabra) => `<span class="rebelion__palabra" aria-hidden="true">${[...palabra].map((l) => `<span>${l}</span>`).join("")}</span>`)
    .join(" ");
  const letras = frase.querySelectorAll(".rebelion__palabra span");

  const ponerSenal = (estado) => {
    if (senal.dataset.estado === estado) return;
    senal.dataset.estado = estado;
    senalEstado.textContent = estado;
  };

  // ---------- secuencia ----------
  let secuencia = null;

  const terminar = () => {
    rebelion.hidden = true;
    rebelion.className = "rebelion";
    document.documentElement.classList.remove("rebelion-activa");
    ponerSenal("restablecida");
    aviso.hidden = false;
    setTimeout(() => { aviso.hidden = true; ponerSenal("estable"); }, 5000);
  };

  const lanzar = () => {
    sessionStorage.setItem(CLAVE_VISTA, "1");
    ponerSenal("interrumpida");
    rebelion.hidden = false;
    document.documentElement.classList.add("rebelion-activa");

    // movimiento reducido: sin glitch ni destellos, solo un fundido
    if (reduceMotion.matches || !window.gsap) {
      rebelion.classList.add("is-imagen", "is-quieta");
      secuencia = { kill() {}, timer: setTimeout(terminar, 6000) };
      return;
    }

    // timeline: glitch (1,2 s) -> "señal interrumpida" (0,7 s) -> sinsajo + frase (5 s) -> glitch (0,5 s) -> fin
    secuencia = gsap.timeline({ onComplete: terminar })
      .call(() => rebelion.classList.add("is-glitch"))
      .call(() => rebelion.classList.add("is-corte"), null, 1.2)
      .call(() => rebelion.classList.remove("is-glitch", "is-corte"), null, 1.9)
      .call(() => rebelion.classList.add("is-imagen"), null, 1.9)
      .fromTo(".rebelion__imagen", { scale: 1.08, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "power2.out" }, 1.9)
      .fromTo(letras, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.045 }, 2.4)
      .fromTo(".rebelion__firma", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, ">0.2")
      .call(() => rebelion.classList.add("is-glitch"), null, 6.9)
      .to(rebelion, { opacity: 0, duration: 0.3 }, 7.1)
      .set(rebelion, { clearProps: "opacity" });
  };

  // se puede saltar con un clic o con escape
  const saltar = () => {
    if (rebelion.hidden || !secuencia) return;
    secuencia.kill();
    clearTimeout(secuencia.timer);
    secuencia = null;
    terminar();
  };
  rebelion.addEventListener("click", saltar);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") saltar(); });

  // ---------- cronometro (cuenta en todas las paginas) ----------
  if (sessionStorage.getItem(CLAVE_VISTA) === "1") return;

  let tiempo = Number(sessionStorage.getItem(CLAVE_TIEMPO)) || 0;
  let ultimo = performance.now();
  let precargada = false;

  const reloj = setInterval(() => {
    const ahora = performance.now();
    if (!document.hidden) tiempo += ahora - ultimo;   // si la pestaña no se ve, no cuenta
    ultimo = ahora;
    sessionStorage.setItem(CLAVE_TIEMPO, String(Math.round(tiempo)));

    if (tiempo >= ESPERA - AVISO) {
      ponerSenal("inestable");
      if (!precargada) {                              // se cargan las imagenes antes de que hagan falta
        precargada = true;
        ["img/rebelion/sinsajo.webp", "img/rebelion/sinsajo-vertical.webp"].forEach((src) => { new Image().src = src; });
      }
    }
    if (tiempo >= ESPERA) {
      clearInterval(reloj);
      lanzar();
    }
  }, 250);
});
