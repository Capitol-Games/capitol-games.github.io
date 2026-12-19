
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