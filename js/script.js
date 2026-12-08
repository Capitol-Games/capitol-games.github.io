document.addEventListener("DOMContentLoaded", () => {
  let isRebelMode = false;
  let hackTriggered = false;

  // 1. Menú móvil
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("open"));
  });

  // 2. Síntesis de audio: Estática + 4 notas del silbido del Sinsajo
  function playMockingjaySound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Ruido blanco corto (interferencia)
      const bufferSize = ctx.sampleRate * 0.45;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      whiteNoise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      whiteNoise.start(now);

      // Las 4 notas del Sinsajo: G4 (392Hz), Bb4 (466.16Hz), A4 (440Hz), D4 (293.66Hz)
      const notes = [
        { freq: 392.0, start: 0.5, dur: 0.25 },
        { freq: 466.16, start: 0.78, dur: 0.25 },
        { freq: 440.0, start: 1.06, dur: 0.28 },
        { freq: 293.66, start: 1.38, dur: 0.65 }
      ];

      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);

        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.18, now + n.start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.05);
      });
    } catch (e) {
      // El navegador bloquea audio si aún no hubo interacción directa
    }
  }

  // 3. Base de datos territorial (Capitolio vs Rebelión)
  const panemData = {
    capitolio: {
      badge: "SEDE CENTRAL • MONTAÑAS ROCOSAS",
      rebelBadge: "OBJETIVO PRINCIPAL • CERCADO",
      title: "El Capitolio",
      industry: "Gobierno, Finanzas y Espectáculo",
      desc: "Capital de Panem y residencia del Presidente Snow. Concentra todo el poder político, militar y mediático.",
      rebelDesc: "El régimen de Snow está aislado. Los suministros eléctricos y ferroviarios desde los distritos han sido cortados.",
      wealth: "Opulencia extrema",
      loyalty: "Centro de poder absoluto",
      rebelStatus: "Sitio rebelde en curso"
    },
    d1: {
      badge: "DISTRITO 1",
      rebelBadge: "DISTRITO 1 • EN DISPUTA",
      title: "Distrito 1 — Artículos de Lujo",
      industry: "Joyería, perfumes y objetos exclusivos",
      desc: "Fabrica los bienes suntuarios que consumen los ciudadanos de la capital.",
      rebelDesc: "Fuerzas rebeldes avanzan sobre los centros logísticos para bloquear envíos a la capital.",
      wealth: "Alta",
      loyalty: "Aliado del Capitolio",
      rebelStatus: "Frente de combate activo"
    },
    d2: {
      badge: "DISTRITO 2",
      rebelBadge: "DISTRITO 2 • BASTIÓN 'EL HUESO'",
      title: "Distrito 2 — Albañilería y Defensa",
      industry: "Canteras de piedra y academia de Agentes de la Paz",
      desc: "Suministra piedra para los monumentos y entrena a las fuerzas militares de Panem.",
      rebelDesc: "Último bastión militar del Capitolio en las Montañas Rocosas bajo asedio aéreo.",
      wealth: "Alta",
      loyalty: "Muy alta",
      rebelStatus: "Asedio a la montaña"
    },
    d3: {
      badge: "DISTRITO 3",
      rebelBadge: "DISTRITO 3 • RED HACKEADA",
      title: "Distrito 3 — Tecnología y Electrónica",
      industry: "Computadoras, sistemas de control y explosivos",
      desc: "Desarrolla la infraestructura digital y las trampas de la Arena.",
      rebelDesc: "Beetee y los ingenieros del Distrito 3 controlan las comunicaciones y el armamento rebelde.",
      wealth: "Media",
      loyalty: "Bajo vigilancia",
      rebelStatus: "Aliado clave de la Resistencia"
    },
    d4: {
      badge: "DISTRITO 4",
      rebelBadge: "DISTRITO 4 • COSTA LIBERADA",
      title: "Distrito 4 — Pesca",
      industry: "Mariscos y abastecimiento oceánico",
      desc: "Sus habitantes dominan el nado y las redes, abasteciendo los banquetes de la capital.",
      rebelDesc: "Los puertos occidentales han expulsado a los Agentes de la Paz y cortado el suministro.",
      wealth: "Media-Alta",
      loyalty: "Variable",
      rebelStatus: "Liberado por la Rebelión"
    },
    d5: {
      badge: "DISTRITO 5",
      rebelBadge: "DISTRITO 5 • PRESA SABOTEADA",
      title: "Distrito 5 — Energía",
      industry: "Centrales hidroeléctricas y suministro eléctrico",
      desc: "Genera la energía que mantiene iluminado el Capitolio día y noche.",
      rebelDesc: "¡SABOTAJE COMPLETADO! La presa hidroeléctrica ha sido destruida, dejando al Capitolio sin energía.",
      wealth: "Media",
      loyalty: "Media",
      rebelStatus: "Apagón provocado en la capital",
      uprising: true
    },
    d6: {
      badge: "DISTRITO 6",
      rebelBadge: "DISTRITO 6 • VÍAS BLOQUEADAS",
      title: "Distrito 6 — Transporte",
      industry: "Trenes de alta velocidad y aerodeslizadores",
      desc: "Opera las redes ferroviarias que conectan todos los distritos con la capital.",
      rebelDesc: "Red ferroviaria tomada para transportar tropas rebeldes hacia el Capitolio.",
      wealth: "Baja-Media",
      loyalty: "Baja",
      rebelStatus: "Control ferroviario rebelde"
    },
    d7: {
      badge: "DISTRITO 7",
      rebelBadge: "DISTRITO 7 • LEVANTAMIENTO",
      title: "Distrito 7 — Madera y Papel",
      industry: "Tala forestal y producción de papel",
      desc: "Extensos bosques del noroeste cuyos trabajadores dominan el hacha.",
      rebelDesc: "Los leñadores han emboscado a los batallones del Capitolio en los bosques del norte.",
      wealth: "Baja-Media",
      loyalty: "Baja",
      rebelStatus: "Territorio liberado",
      uprising: true
    },
    d8: {
      badge: "DISTRITO 8",
      rebelBadge: "DISTRITO 8 • FOCO REBELDE",
      title: "Distrito 8 — Textiles",
      industry: "Fábricas de tela y uniformes",
      desc: "Produce los uniformes de los Agentes de la Paz y tejidos para la capital.",
      rebelDesc: "Uno de los primeros distritos en alzarse. Sus fábricas ahora confeccionan uniformes para la Resistencia.",
      wealth: "Baja",
      loyalty: "Foco de disturbios",
      rebelStatus: "En llamas • Resistencia activa",
      uprising: true
    },
    d9: {
      badge: "DISTRITO 9",
      rebelBadge: "DISTRITO 9 • SUMINISTRO CORTADO",
      title: "Distrito 9 — Cereales",
      industry: "Cultivo de trigo y harina",
      desc: "Abastece de grano y pan a toda la población de Panem.",
      rebelDesc: "Los envíos de grano hacia el Capitolio han sido detenidos.",
      wealth: "Baja",
      loyalty: "Media-Baja",
      rebelStatus: "Bloqueo alimentario"
    },
    d10: {
      badge: "DISTRITO 10",
      rebelBadge: "DISTRITO 10 • LIBERADO",
      title: "Distrito 10 — Ganadería",
      industry: "Cría de ganado y carne",
      desc: "Praderas dedicadas a la producción cárnica para los mercados del Capitolio.",
      rebelDesc: "Ganaderos sublevados controlan las rutas del sur.",
      wealth: "Baja",
      loyalty: "Media-Baja",
      rebelStatus: "Control rebelde"
    },
    d11: {
      badge: "DISTRITO 11",
      rebelBadge: "DISTRITO 11 • INSURRECCIÓN",
      title: "Distrito 11 — Agricultura",
      industry: "Huertos frutales, algodón y cosechas",
      desc: "Sometido a vigilancia extrema por los Agentes de la Paz para evitar levantamientos.",
      rebelDesc: "Inspirados por Rue y Katniss, los trabajadores agrícolas han tomado el control de las cosechas.",
      wealth: "Muy baja",
      loyalty: "Crítica",
      rebelStatus: "Alzamiento masivo",
      uprising: true
    },
    d12: {
      badge: "DISTRITO 12 • APALACHES",
      rebelBadge: "DISTRITO 12 • EL SINSAJO",
      title: "Distrito 12 — Minería de Carbón",
      industry: "Extracción subterránea de carbón",
      desc: "El distrito más alejado y empobrecido de Panem. Hogar de Katniss Everdeen.",
      rebelDesc: "Bombardeado por orden de Snow, pero su espíritu encendió la revolución en todo Panem.",
      wealth: "Extrema pobreza",
      loyalty: "Bajo vigilancia especial",
      rebelStatus: "Símbolo de la Revolución",
      uprising: true
    },
    d13: {
      badge: "ZONA RESTRINGIDA • DESTRUIDO",
      rebelBadge: "DISTRITO 13 • CUARTEL GENERAL",
      title: "Distrito 13 — Energía Nuclear y Grafito",
      industry: "Acceso prohibido • Territorio radiactivo (Versión Oficial)",
      desc: "Destruido durante los Días Oscuros como ejemplo de lo que ocurre al desafiar al Capitolio.",
      rebelDesc: "BÚNKER SUBTERRÁNEO ACTIVO: Centro de mando militar, flota de aerodeslizadores y base de emisión del Sinsajo.",
      wealth: "Inhabitable (Oficial)",
      loyalty: "Aniquilado",
      rebelStatus: "Centro de Mando de la Rebelión"
    }
  };

  // 4. Renderizado de tarjetas de Vencedores / Archivos secretos
  const victorsGrid = document.getElementById("victorsGrid");
  const victorsOfficial = [
    {
      tag: "DISTRITO 4 • 65.º JUEGOS",
      name: "Finnick Odair",
      text: "El vencedor más joven y carismático de la historia. Favorito de la alta sociedad del Capitolio."
    },
    {
      tag: "DISTRITO 7 • 71.º JUEGOS",
      name: "Johanna Mason",
      text: "Conocida por su astucia implacable con el hacha y su presencia habitual en las galas de la capital."
    },
    {
      tag: "DISTRITO 3 • 34.º JUEGOS",
      name: "Beetee Latier",
      text: "Brillante inventor que colabora en la mejora de las redes de comunicación de todo Panem."
    }
  ];

  const victorsRebel = [
    {
      tag: "EXPEDIENTE FILTRADO • AGENTE D-13",
      name: "Finnick Odair (Testimonio)",
      text: "Reveló públicamente los crímenes y envenenamientos del Presidente Snow para distracción durante el rescate."
    },
    {
      tag: "EXPEDIENTE FILTRADO • RESISTENCIA",
      name: "Johanna Mason (Rescatada)",
      text: "Sobrevivió a los interrogatorios del Capitolio sin delatar el plan del Vasallaje de los Veinticinco."
    },
    {
      tag: "EXPEDIENTE FILTRADO • HACKER JEFE",
      name: "Beetee Latier (Ingeniero D-13)",
      text: "Diseñador del virus que acaba de penetrar los servidores de Capitol TV y del armamento del Sinsajo."
    }
  ];

  function renderVictors(rebel) {
    const list = rebel ? victorsRebel : victorsOfficial;
    victorsGrid.innerHTML = list
      .map(
        (v) => `
        <article class="info-card">
          <span class="card-tag">${v.tag}</span>
          <h3>${v.name}</h3>
          <p>${v.text}</p>
        </article>
      `
      )
      .join("");
  }

  renderVictors(false);

  // 5. Interacción del mapa
  const mapWrapper = document.querySelector(".map-wrapper");
  const tooltip = document.getElementById("mapTooltip");
  const regions = document.querySelectorAll(".region");

  const detailBadge = document.getElementById("detailBadge");
  const detailTitle = document.getElementById("detailTitle");
  const detailIndustry = document.getElementById("detailIndustry");
  const detailDesc = document.getElementById("detailDesc");
  const detailWealth = document.getElementById("detailWealth");
  const detailLoyalty = document.getElementById("detailLoyalty");

  function updateDetailPanel(regionId) {
    const info = panemData[regionId];
    if (!info) return;

    regions.forEach((r) => r.classList.remove("active"));
    const currentEl = document.querySelector(`.region[data-id="${regionId}"]`);
    if (currentEl) currentEl.classList.add("active");

    detailBadge.textContent = isRebelMode ? info.rebelBadge : info.badge;
    detailTitle.textContent = info.title;
    detailIndustry.textContent = `Industria: ${info.industry}`;
    detailDesc.textContent = isRebelMode ? info.rebelDesc : info.desc;
    detailWealth.textContent = info.wealth;
    detailLoyalty.textContent = isRebelMode ? info.rebelStatus : info.loyalty;
  }

  updateDetailPanel("capitolio");

  regions.forEach((region) => {
    const id = region.getAttribute("data-id");

    region.addEventListener("mouseenter", () => {
      const info = panemData[id];
      if (!info) return;
      tooltip.innerHTML = `<strong>${info.title}</strong><span>${info.industry}</span>`;
      tooltip.classList.add("visible");
      updateDetailPanel(id);

      // Si el usuario explora el Distrito 12 o 13 por primera vez, se dispara el hackeo
      if ((id === "d12" || id === "d13") && !hackTriggered) {
        triggerRebellionHack();
      }
    });

    region.addEventListener("mousemove", (e) => {
      const rect = mapWrapper.getBoundingClientRect();
      let x = e.clientX - rect.left + 14;
      let y = e.clientY - rect.top + 14;
      if (x + 235 > rect.width) x -= 250;
      if (y + 80 > rect.height) y -= 90;
      tooltip.style.left = `${x}px`;
      tooltip.style.top = `${y}px`;
    });

    region.addEventListener("mouseleave", () => {
      tooltip.classList.remove("visible");
    });

    region.addEventListener("click", () => {
      updateDetailPanel(id);
      if ((id === "d12" || id === "d13") && !hackTriggered) {
        triggerRebellionHack();
      }
    });
  });

  // 6. Secuencia de hackeo del Distrito 13
  const hackOverlay = document.getElementById("hackOverlay");
  const hackTypedText = document.getElementById("hackTypedText");
  const triggerHackBtn = document.getElementById("triggerHackBtn");
  const stayRebelBtn = document.getElementById("stayRebelBtn");
  const restoreCapitolBtn = document.getElementById("restoreCapitolBtn");

  const rebelMessage =
    "Ciudadanos de Panem: hemos intervenido la señal de Capitol TV desde el Distrito 13. El lujo del Capitolio se construye con el hambre de nuestros distritos. Si nosotros ardemos, vosotros arderéis con nosotros.";

  function typeRebelMessage(text) {
    hackTypedText.textContent = "";
    let i = 0;
    const interval = setInterval(() => {
      hackTypedText.textContent += text.charAt(i);
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 25);
  }

  function triggerRebellionHack() {
    hackTriggered = true;
    playMockingjaySound();
    document.body.classList.add("screen-glitch");
    triggerHackBtn.textContent = "Señal: INTERCEPTADA";

    setTimeout(() => {
      document.body.classList.remove("screen-glitch");
      hackOverlay.classList.add("active");
      typeRebelMessage(rebelMessage);
    }, 1050);
  }

  // Disparo automático a los 10 segundos si aún no ha ocurrido
  setTimeout(() => {
    if (!hackTriggered) {
      triggerRebellionHack();
    }
  }, 10000);

  // Disparo manual con botón o escribiendo "SINSAJO" en el teclado
  triggerHackBtn.addEventListener("click", triggerRebellionHack);

  let keyBuffer = "";
  document.addEventListener("keydown", (e) => {
    keyBuffer = (keyBuffer + e.key.toUpperCase()).slice(-7);
    if (keyBuffer === "SINSAJO" || keyBuffer === "MOCKING") {
      triggerRebellionHack();
    }
  });

  // Mantener señal rebelde
  stayRebelBtn.addEventListener("click", () => {
    isRebelMode = true;
    hackOverlay.classList.remove("active");
    document.body.classList.add("rebel-mode");

    document.getElementById("livePill").textContent = "▲ SEÑAL LIBRE";
    document.getElementById("bannerText").textContent =
      "FRECUENCIA CONTROLADA POR EL DISTRITO 13 • EL SINSAJO VIVE";
    document.getElementById("brandLogo").innerHTML = "DISTRITO <span>13</span>";
    document.getElementById("navVictorsLink").textContent = "Archivos Filtrados";
    document.getElementById("navDecreeLink").textContent = "Mensaje del Sinsajo";

    document.getElementById("heroBadge").textContent = "TRANSMISIÓN CLANDESTINA • REBELIÓN ACTIVA";
    document.getElementById("heroTitle").textContent = "Si Nosotros Ardemos, Vosotros Arderéis Con Nosotros";
    document.getElementById("heroDesc").textContent =
      "Los distritos se han levantado contra la tiranía del Presidente Snow. El Distrito 13 ha emergido de las sombras para coordinar la liberación de Panem.";
    document.getElementById("heroSecondaryBtn").textContent = "Ver Archivos Filtrados";

    document.getElementById("stationName").textContent = "Red Clandestina D-13";
    document.getElementById("hqLocation").textContent = "Búnker Subterráneo Noreste";
    document.getElementById("districtStatus").textContent = "EN INSURRECCIÓN ABIERTA";
    document.getElementById("d13Status").textContent = "ACTIVO Y OPERATIVO";
    document.getElementById("mottoText").textContent = "El fuego se está propagando";

    document.getElementById("mapTag").textContent = "Radar de la Resistencia";
    document.getElementById("mapHeading").textContent = "Mapa de Levantamientos en Tiempo Real";
    document.getElementById("mapSub").textContent =
      "Los distritos en naranja están en rebelión activa y el Distrito 13 ha sido desbloqueado en el noreste.";
    document.getElementById("d13MapLabel").textContent = "D-13 ★";

    // Iluminar distritos sublevados en el mapa
    Object.keys(panemData).forEach((key) => {
      if (panemData[key].uprising) {
        const el = document.querySelector(`.region[data-id="${key}"]`);
        if (el) el.classList.add("rebel-uprising");
      }
    });

    document.getElementById("victorsTag").textContent = "Desclasificado por Beetee";
    document.getElementById("victorsHeading").textContent = "Archivos Secretos de los Vencedores";
    document.getElementById("victorsSub").textContent =
      "La verdad oculta tras las cámaras de Capitol TV.";
    renderVictors(true);

    document.getElementById("decreeTag").textContent = "Mensaje de Katniss Everdeen";
    document.getElementById("decreeTitle").textContent = "Proclama desde el Distrito 8";
    document.getElementById("decreeText").textContent =
      "\"El Presidente Snow dice que nos envía un mensaje. Bueno, yo tengo uno para él: podéis torturarnos, bombardearnos y quemar nuestros distritos hasta los cimientos, pero el fuego se está propagando.\"";

    document.getElementById("footerText").innerHTML =
      "<strong>RED DE LA RESISTENCIA • DISTRITO 13</strong> • Señal liberada en Panem";
    updateDetailPanel("d13");
  });

  // Restaurar transmisión del Capitolio
  restoreCapitolBtn.addEventListener("click", () => {
    hackOverlay.classList.remove("active");
    triggerHackBtn.textContent = "Señal: 99.8%";
  });
});