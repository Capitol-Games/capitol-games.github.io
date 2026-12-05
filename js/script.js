document.addEventListener("DOMContentLoaded", () => {
  // 1. Menú móvil
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("open"));
  });

  // 2. Animación de contadores numéricos
  const counters = document.querySelectorAll(".stat-number");
  const animateCounters = () => {
    counters.forEach((counter) => {
      const target = +counter.getAttribute("data-target");
      const duration = 1400;
      const stepTime = 20;
      const increment = target / (duration / stepTime);
      let current = 0;

      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          counter.textContent = target;
          clearInterval(timer);
        } else {
          counter.textContent = Math.floor(current);
        }
      }, stepTime);
    });
  };
  animateCounters();

  // 3. Pestañas interactivas de espacios del Capitolio
  const spacesData = {
    rotonda: {
      title: "La Gran Rotonda",
      meta: "Ubicación: Centro axial • Altura interior: 55 metros",
      description:
        "Es el corazón simbólico y físico del Capitolio. Esta sala circular de piedra arenisca se sitúa directamente debajo de la gran cúpula. Sus muros albergan pinturas históricas de gran formato y el fresco 'La Apoteosis de Washington' en el óculo superior.",
      highlight: "Se utiliza para ceremonias de Estado y homenajes solemnes."
    },
    senado: {
      title: "Cámara del Senado",
      meta: "Ubicación: Ala Norte • Capacidad: 100 Senadores",
      description:
        "Inaugurada en 1859, esta cámara semicircular presenta escritorios individuales de caoba dispuestos en arcos concéntricos frente al estrado de la presidencia, rodeada de galerías superiores para prensa y público.",
      highlight: "Cada senador conserva un escritorio histórico asignado por antigüedad."
    },
    representantes: {
      title: "Cámara de Representantes",
      meta: "Ubicación: Ala Sur • Capacidad: 435 Representantes",
      description:
        "Es la cámara legislativa más grande del edificio. En ella se celebran las sesiones conjuntas del Congreso y el discurso anual sobre el Estado de la Unión.",
      highlight: "Flanqueada por retratos de George Washington y el Marqués de Lafayette."
    },
    cripta: {
      title: "La Cripta y Estrella de Brújula",
      meta: "Ubicación: Planta Baja • 40 columnas dóricas",
      description:
        "Construida para sostener el inmenso peso de la Rotonda superior. En el centro de su suelo de piedra se encuentra una estrella de mármol que marca el punto cero desde donde se dividen los cuatro cuadrantes de la ciudad.",
      highlight: "Exhibe estatuas representativas de los 13 estados fundadores."
    }
  };

  const tabDisplay = document.getElementById("tabDisplay");
  const tabButtons = document.querySelectorAll(".tab-btn");

  function renderTab(key) {
    const item = spacesData[key];
    tabDisplay.innerHTML = `
      <span class="tab-meta">${item.meta}</span>
      <h3>${item.title}</h3>
      <p style="margin-bottom: 1rem; color: #e5e7eb;">${item.description}</p>
      <p style="color: #f3d59b; font-size: 0.95rem;"><strong>Dato destacado:</strong> ${item.highlight}</p>
    `;
  }

  renderTab("rotonda");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderTab(btn.getAttribute("data-tab"));
    });
  });

  // 4. Simulador de pase de visita
  const visitForm = document.getElementById("visitForm");
  const formFeedback = document.getElementById("formFeedback");

  visitForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("visitorName").value.trim();
    const date = document.getElementById("visitDate").value;
    const count = document.getElementById("visitorCount").value;
    const code = "CAP-" + Math.floor(100000 + Math.random() * 900000);

    formFeedback.textContent = `¡Pase generado! Código ${code} para ${name} (${count} pers.) el día ${date}.`;
    visitForm.reset();
  });
});