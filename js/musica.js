/* musica.js: el boton de la musica en las paginas que no son el inicio.
   Recuerda lo que se eligio en el inicio (sessionStorage): si dijo que si, sigue sonando por donde iba al cambiar de pagina.
   Si se sale de la web (otra pestaña, minimizar) se pausa y al volver sigue. Los estilos estan en css/musica.css */
(() => {
  if (document.getElementById("musica")) return; // el inicio ya lo tiene en su html y en script.js

  document.body.insertAdjacentHTML("beforeend", `
    <audio id="musica" src="audio/HIMNOPANEM.mp3" loop></audio>
    <button id="musicaBtn" type="button" class="musica-btn" aria-label="Activar música">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path class="altavoz" d="M3 9v6h4l5 4V5L7 9H3z" />
        <path class="ondas" d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" />
        <path class="cruz" d="M16 9.5l5 5M21 9.5l-5 5" />
      </svg>
    </button>
  `);

  const musica = document.getElementById("musica");
  const boton = document.getElementById("musicaBtn");
  musica.volume = 0.3; // volumen, de 0 a 1 (igual que en el inicio)

  const guardar = (clave, valor) => { try { sessionStorage.setItem(clave, valor); } catch (e) {} };
  const leer = (clave) => { try { return sessionStorage.getItem(clave); } catch (e) { return null; } };
  const sonar = () => musica.play().catch(() => {});

  // icono del boton
  const pintar = (suena) => {
    boton.classList.toggle("is-on", suena);
    boton.setAttribute("aria-label", suena ? "Quitar música" : "Activar música");
  };
  musica.addEventListener("play", () => pintar(true));
  musica.addEventListener("pause", () => pintar(false));

  boton.addEventListener("click", () => {
    if (musica.paused) { sonar(); guardar("capitolio-musica", "si"); }
    else { musica.pause(); guardar("capitolio-musica", "no"); }
  });

  // por donde va la cancion, para seguir en la siguiente pagina
  window.addEventListener("pagehide", () => guardar("capitolio-musica-tiempo", String(musica.currentTime)));

  // si se sale de la web se pausa, y al volver sigue si estaba sonando
  let pausadaAlSalir = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (!musica.paused) { pausadaAlSalir = true; musica.pause(); }
    } else if (pausadaAlSalir) {
      pausadaAlSalir = false;
      sonar();
    }
  });

  // si en el inicio dijo que si, sigue sonando (si el navegador no deja que suene sola, se activa con el boton)
  if (leer("capitolio-musica") === "si") {
    musica.currentTime = Number(leer("capitolio-musica-tiempo")) || 0;
    // si el navegador no deja que suene sola al cambiar de pagina, empieza en el primer toque, clic o tecla
    musica.play().catch(() => {
      const eventos = ["pointerdown", "keydown", "touchend"];
      const alTocar = (e) => {
        if (e.target.closest?.("#musicaBtn")) return;   // el boton de la musica ya se encarga el solo
        eventos.forEach((ev) => window.removeEventListener(ev, alTocar));
        if (leer("capitolio-musica") === "si" && musica.paused) sonar();
      };
      eventos.forEach((ev) => window.addEventListener(ev, alTocar));
    });
  }
})();
