/* rebelion.js: la interrupcion de la rebelion. Se carga en TODAS las paginas.
   - Cuenta el tiempo que el usuario lleva dentro de la web (sumando todas las paginas) con sessionStorage.
   - Abajo a la izquierda se ve "Señal del Capitolio: estable". Antes de cada interrupcion pasa a "inestable" y parpadea.
   - La primera interrupcion salta al 1:15 (inestable desde el minuto 1) y despues una cada 2 minutos
     (inestable los ultimos 15 s): glitch, "señal interrumpida", la pintada del sinsajo con una frase (unos 9 s),
     otro glitch y el aviso de "conexion restablecida". Mientras se ve no cuenta el tiempo.
   - Para probarlo sin esperar: añadir ?rebelion al final de la url (salta a los 5 segundos). */
document.addEventListener("DOMContentLoaded", () => {
  const PRIMERA = 75000;           // la primera interrupcion, al 1:15 de entrar
  const AVISO_PRIMERA = 15000;     // antes de la primera, la señal parpadea 15 s (desde el minuto 1)
  const CADA = 120000;             // las siguientes, cada 2 minutos
  const AVISO = 15000;             // antes de las siguientes, la señal parpadea 15 s
  const CLAVE_TIEMPO = "rebelion-tiempo";     // ms que lleva dentro de la web
  const CLAVE_PROXIMA = "rebelion-proxima";   // ms (de ese tiempo) en los que salta la siguiente
  const CLAVE_VECES = "rebelion-veces";       // cuantas han salido ya
  const FRASE = "Si nosotros ardemos, tú ardes con nosotros";

  // si se entra de nuevo a la web (desde fuera, o recargando) el contador empieza de cero.
  // Sin esto, el movil guarda el tiempo de la visita anterior y la interrupcion salta a los pocos segundos.
  const nav = performance.getEntriesByType("navigation")[0];
  let vieneDeLaWeb = false;
  try { vieneDeLaWeb = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  const entradaNueva = nav ? (nav.type === "reload" || (nav.type === "navigate" && !vieneDeLaWeb)) : !vieneDeLaWeb;
  if (entradaNueva) [CLAVE_TIEMPO, CLAVE_PROXIMA, CLAVE_VECES].forEach((c) => sessionStorage.removeItem(c));

  const leer = (clave) => Number(sessionStorage.getItem(clave)) || 0;
  let tiempo = leer(CLAVE_TIEMPO);
  let proxima = leer(CLAVE_PROXIMA) || Math.max(PRIMERA, tiempo + 5000);
  let veces = leer(CLAVE_VECES);
  sessionStorage.setItem(CLAVE_PROXIMA, String(Math.round(proxima)));   // se guarda ya, para que no se mueva al cambiar de pagina

  // prueba: la siguiente salta a los 5 s
  if (new URLSearchParams(location.search).has("rebelion")) tiempo = proxima - 5000;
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
        <p class="rebelion__firma">— Distrito 13</p>
      </div>
      <p class="rebelion__corte" aria-hidden="true">Señal interrumpida</p>
      <div class="rebelion__franjas" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="rebelion__ruido" aria-hidden="true"></div>
    </div>

    <p class="rebelion-aviso" role="status" hidden>
      <span class="rebelion-aviso__titulo">Conexión con el Capitolio restablecida</span>
      <span class="rebelion-aviso__texto">El Capitolio lamenta la interrupción.</span>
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

  // ---------- sonido de la interrupcion ----------
  // audio/rallarsee.mp3 mientras la señal se raya (glitch), audio/silbido.mp3 cuando aparece el sinsajo, y otra vez rallarse en el glitch final.
  // Si el himno estaba sonando se pausa, y al acabar sigue por donde iba.
  // (si el usuario aun no ha tocado la pagina, el navegador no deja que suene nada)
  const crearAudio = (src, volumen) => { const a = new Audio(src); a.preload = "auto"; a.volume = volumen; return a; };
  const rallarAudio = crearAudio("audio/rallarsee.mp3", 0.7);
  const silbidoAudio = crearAudio("audio/silbido.mp3", 0.8);
  const sonar = (audio) => { audio.currentTime = 0; audio.play().catch(() => {}); };
  let himnoPausado = false;

  const empezarSonido = () => {
    const musica = document.getElementById("musica");
    himnoPausado = !!(musica && !musica.paused);
    if (himnoPausado) musica.pause();
    sonar(rallarAudio);
  };
  const sonarSinsajo = () => { rallarAudio.pause(); sonar(silbidoAudio); };
  const sonarGlitchFinal = () => sonar(rallarAudio);
  const acabarSonido = () => {
    rallarAudio.pause();
    silbidoAudio.pause();
    const musica = document.getElementById("musica");
    // vuelve el himno si estaba sonando, o si eligio musica aunque el navegador aun no la hubiera dejado sonar en esta pagina.
    // Si no quiso musica, sigue en silencio.
    let quiereMusica = false;
    try { quiereMusica = sessionStorage.getItem("capitolio-musica") === "si"; } catch (e) {}
    if (musica && (himnoPausado || quiereMusica)) musica.play().catch(() => {});
    himnoPausado = false;
  };

  // ---------- secuencia ----------
  let enCurso = false;

  const terminar = () => {
    enCurso = false;
    acabarSonido();
    window.bloquearScroll ? window.bloquearScroll(false) : window.lenis?.start();
    rebelion.hidden = true;
    rebelion.className = "rebelion";
    document.documentElement.classList.remove("rebelion-activa");
    ponerSenal("restablecida");
    aviso.hidden = false;
    setTimeout(() => { aviso.hidden = true; ponerSenal("estable"); }, 5000);
  };

  const lanzar = () => {
    enCurso = true;
    window.bloquearScroll ? window.bloquearScroll(true) : window.lenis?.stop();   // mientras dura no se puede hacer scroll
    ponerSenal("interrumpida");
    empezarSonido();
    rebelion.hidden = false;
    document.documentElement.classList.add("rebelion-activa");

    // movimiento reducido: sin glitch ni destellos, solo un fundido
    if (reduceMotion.matches || !window.gsap) {
      rebelion.classList.add("is-imagen", "is-quieta");
      sonarSinsajo();
      setTimeout(terminar, 9000);
      return;
    }

    // timeline (unos 11 s): glitch (1,2 s) -> "señal interrumpida" (1,2 s) -> sinsajo y la frase escribiendose (unos 3 s)
    // -> la frase entera con la firma se queda LECTURA segundos para que se lea bien -> glitch -> fin
    const LECTURA = 4.5;
    gsap.timeline({ onComplete: terminar })
      .call(() => rebelion.classList.add("is-glitch"))
      .call(() => rebelion.classList.add("is-corte"), null, 1.2)
      .call(() => rebelion.classList.remove("is-glitch", "is-corte"), null, 2.4)
      .call(() => { rebelion.classList.add("is-imagen"); sonarSinsajo(); }, null, 2.4)
      .fromTo(".rebelion__imagen", { scale: 1.08, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "power2.out" }, 2.4)
      .fromTo(letras, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.06 }, 2.9)
      .fromTo(".rebelion__firma", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, ">0.2")
      .call(() => { rebelion.classList.add("is-glitch"); sonarGlitchFinal(); }, null, `+=${LECTURA}`)
      .to(rebelion, { opacity: 0, duration: 0.3 }, "+=0.2")
      .set(rebelion, { clearProps: "opacity" });
  };

  // no se puede quitar: ni con clic ni con escape, hay que verla entera
  // ---------- cronometro (cuenta en todas las paginas) ----------
  let ultimo = performance.now();
  let precargada = false;

  setInterval(() => {
    const ahora = performance.now();
    if (!document.hidden && !enCurso) tiempo += ahora - ultimo;   // si la pestaña no se ve o se esta viendo el sinsajo, no cuenta
    ultimo = ahora;
    sessionStorage.setItem(CLAVE_TIEMPO, String(Math.round(tiempo)));
    if (enCurso) return;

    const avisoMs = veces === 0 ? AVISO_PRIMERA : AVISO;
    if (tiempo >= proxima - avisoMs) {
      ponerSenal("inestable");
      if (!precargada) {                              // se cargan las imagenes antes de que hagan falta
        precargada = true;
        ["img/rebelion/sinsajo.webp", "img/rebelion/sinsajo-vertical.webp"].forEach((src) => { new Image().src = src; });
      }
    }
    if (tiempo >= proxima) {
      veces += 1;
      proxima = tiempo + CADA;
      sessionStorage.setItem(CLAVE_VECES, String(veces));
      sessionStorage.setItem(CLAVE_PROXIMA, String(Math.round(proxima)));
      lanzar();
    }
  }, 250);
});
