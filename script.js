let indice = 0;
let datos = [];
let jugadores = 0;
let solucionMostrada = [];
let audioGlobal = new Audio();
let URL_REGLAS = "https://view.genially.com/6834d0143c53b6064031a058?idSlide=7099ad60-bc41-4a7a-83be-0fe6381c3869";
let modoJuego = "";
let fase = "carga";
let versionAudio = 0;

function mostrarPantalla(id, nuevaFase) {
  fase = nuevaFase;
  ["cargando", "seleccionModo", "bienvenida", "pantallaInicioJuego", "contenido"].forEach(pantalla => {
    document.getElementById(pantalla).classList.toggle("hidden", pantalla !== id);
  });
}

window.onload = () => {
  fetch("https://docs.google.com/spreadsheets/d/e/2PACX-1vQs4TXjmTrFMGNTqModfxjqReQFxqSm3Hi7dojisH2PvX6CWoB3Z_AU42VGaHvkjcEysdlYzLpwk9ny/pub?output=csv")
    .then(response => response.text())
    .then(csv => {
      const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });

      datos = parsed.data
        .slice(0, 40)
        .map(fila => ({
          año: fila["Año"],
          autor: fila["Autor"],
          obra: fila["Obra"],
          url: fila["URL"],
          color: fila["COLOR"],
          imagen: fila["IMAGEN"]
        }))
        .sort(() => Math.random() - 0.5);

      solucionMostrada = new Array(datos.length).fill(false);
      mostrarPantalla("seleccionModo", "modo");
    });

  window.focus();

  document.addEventListener("keydown", event => {
    const activo = document.activeElement;
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        activo?.matches("input, textarea, select") || activo?.isContentEditable) return;

    // Enter y espacio activan de forma nativa el botón que tenga el foco.
    if ((event.key === "Enter" || event.key === " ") && activo?.matches("button, a")) return;

    let accion;
    switch (event.key) {
      case "ArrowRight":
        if (fase === "anios" || (fase === "obra" && solucionMostrada[indice])) accion = siguiente;
        break;
      case "ArrowLeft":
        if ((fase === "obra" && solucionMostrada[indice]) || (fase === "anios" && indice > 0)) accion = anterior;
        else if (fase === "jugadores") accion = volverASeleccionModo;
        else if (fase === "inicio") accion = volverASeleccionModoDesdeInicio;
        break;
      case "Enter":
        if (fase === "inicio") accion = comenzarJuego;
        else if (fase === "obra" && !solucionMostrada[indice]) accion = mostrarSolucion;
        break;
      case " ":
        if (fase === "obra") accion = alternarAudio;
        break;
      case "2": case "3": case "4": case "5": case "6":
        if (fase === "jugadores") accion = () => empezar(Number(event.key));
        break;
    }
    if (accion) {
      event.preventDefault();
      if (!event.repeat) accion();
    }
  });
};

function abrirReglas() {
  if (URL_REGLAS) window.open(URL_REGLAS, "_blank");
}

function reiniciarPartida() {
  detenerAudio();
  indice = 0;
  jugadores = 0;
  solucionMostrada = new Array(datos.length).fill(false);
  document.getElementById("reinicio").classList.add("hidden");
  document.getElementById("audio-container").innerHTML = "";
  document.body.style.backgroundColor = "#dcdcdc";
}

function seleccionarModo(modo) {
  if (fase !== "modo") return;
  reiniciarPartida();
  modoJuego = modo;
  if (modo === "clasico") {
    mostrarPantalla("bienvenida", "jugadores");
  } else {
    mostrarInicioJuego();
  }
}

function empezar(num) {
  if (fase !== "jugadores" || !Number.isInteger(num) || num < 2 || num > 6) return;
  if (datos.length <= num) {
    alert("No hay suficientes obras para este número de jugadores.");
    return;
  }
  jugadores = num;
  indice = 0;
  mostrarPantalla("contenido", "anios");
  mostrar();
}

function mostrarInicioJuego() {
  mostrarPantalla("pantallaInicioJuego", "inicio");
  detenerAudio();
  document.getElementById("audio-container").innerHTML = "";
  document.body.style.backgroundColor = "#dcdcdc";
}

function mostrar() {
  const item = datos[indice];
  if (!item || (fase !== "anios" && fase !== "obra")) return;
  const titulo = document.getElementById("titulo");
  const detalles = document.getElementById("detalles");
  const botones = document.getElementById("botones");
  const solucion = document.getElementById("botonSolucion");

  detenerAudio();
  document.getElementById("audio-container").innerHTML = "";
  detalles.classList.add("invisible");
  detalles.classList.remove("con-imagen");
  detalles.style.removeProperty("--banda-solucion");
  solucion.classList.add("hidden");
  botones.style.display = "none";
  document.getElementById("reinicio").classList.add("hidden");
  document.body.style.backgroundColor = "#dcdcdc";

  if (fase === "anios") {
    titulo.innerHTML = `<div class="inicio-label">Año de inicio del jugador/equipo ${indice + 1}</div><div class="inicio-anio">${item.año}</div>`;
    botones.style.display = "flex";
    document.getElementById("btnAnterior").style.display = indice === 0 ? "none" : "inline-block";
    return;
  }

  titulo.textContent = `Cuarteto de cuerda ${indice - jugadores + 1}`;
  document.getElementById("btnAnterior").style.display = "inline-block";

  const cont = document.createElement("div");
  cont.className = "custom-audio-controls";
  cont.innerHTML = `
    <button id="btnRew" class="audio-btn" aria-label="Retroceder cinco segundos" disabled><i data-lucide="rewind">⏪</i></button>
    <button id="btnPlayPause" class="audio-btn" aria-label="Reproducir"><i data-lucide="play">▶</i></button>
    <button id="btnFf" class="audio-btn" aria-label="Avanzar cinco segundos" disabled><i data-lucide="fast-forward">⏩</i></button>
  `;
  const estado = document.createElement("p");
  estado.id = "estadoAudio";
  estado.className = "hidden";
  estado.setAttribute("role", "status");
  document.getElementById("audio-container").append(cont, estado);

  document.getElementById("btnRew").onclick = () => desplazarAudio(-5);
  document.getElementById("btnFf").onclick = () => desplazarAudio(5);
  document.getElementById("btnPlayPause").onclick = alternarAudio;
  actualizarControlesAudio();

  if (solucionMostrada[indice]) {
    mostrarDetalles(item);
  } else {
    solucion.classList.remove("hidden");
  }

  if (item.url) {
    audioGlobal.src = item.url;
    reproducirAudio();
  } else {
    mostrarEstadoAudio("No hay un audio disponible para esta obra.");
    document.getElementById("btnPlayPause").disabled = true;
  }
}

function actualizarControlesAudio() {
  if (fase !== "obra") return;
  const boton = document.getElementById("btnPlayPause");
  if (!boton) return;

  const reproduciendo = !audioGlobal.paused && !audioGlobal.ended;
  const icono = reproduciendo ? "pause" : "play";

  if (boton.dataset.icono !== icono) {
    boton.dataset.icono = icono;
    boton.innerHTML = `<i data-lucide="${icono}">${reproduciendo ? "⏸" : "▶"}</i>`;
    boton.setAttribute("aria-label", reproduciendo ? "Pausar" : "Reproducir");
    if (typeof lucide !== "undefined") lucide.createIcons();
  }

  const puedeDesplazar = Number.isFinite(audioGlobal.duration);
  document.getElementById("btnRew").disabled = !puedeDesplazar;
  document.getElementById("btnFf").disabled = !puedeDesplazar;
}

function mostrarEstadoAudio(mensaje = "") {
  const estado = document.getElementById("estadoAudio");
  if (!estado) return;
  estado.textContent = mensaje;
  estado.classList.toggle("hidden", !mensaje);
}

async function reproducirAudio() {
  if (fase !== "obra" || !audioGlobal.hasAttribute("src")) return;
  const intento = ++versionAudio;
  mostrarEstadoAudio();

  try {
    if (audioGlobal.error) audioGlobal.load();
    await audioGlobal.play();
    if (intento === versionAudio) actualizarControlesAudio();
  } catch (error) {
    if (intento !== versionAudio || fase !== "obra" || error.name === "AbortError") return;
    actualizarControlesAudio();
    mostrarEstadoAudio("No se pudo iniciar el audio. Pulsa reproducir para volver a intentarlo.");
  }
}

function alternarAudio() {
  if (fase !== "obra" || !audioGlobal.hasAttribute("src")) return;

  if (audioGlobal.paused || audioGlobal.ended) {
    reproducirAudio();
  } else {
    versionAudio++;
    audioGlobal.pause();
    actualizarControlesAudio();
  }
}

function desplazarAudio(segundos) {
  if (fase !== "obra" || !Number.isFinite(audioGlobal.duration)) return;

  audioGlobal.currentTime = Math.max(
    0,
    Math.min(audioGlobal.duration, audioGlobal.currentTime + segundos)
  );
}

function detenerAudio() {
  versionAudio++;
  audioGlobal.pause();

  if (audioGlobal.hasAttribute("src")) {
    audioGlobal.removeAttribute("src");
    audioGlobal.load();
  }
}

["play", "playing", "pause", "ended", "loadedmetadata", "durationchange", "emptied"].forEach(evento => {
  audioGlobal.addEventListener(evento, actualizarControlesAudio);
});

audioGlobal.addEventListener("error", () => {
  if (fase !== "obra" || !audioGlobal.hasAttribute("src") || !audioGlobal.error) return;
  actualizarControlesAudio();
  mostrarEstadoAudio("No se ha podido cargar el audio de esta obra.");
});

function mostrarDetalles(item) {
  const detalles = document.getElementById("detalles");

  document.getElementById("anio").textContent = item.año;
  document.getElementById("descripcion").innerHTML =
    `${item.autor}<br>${item.obra}`;

  const imagen = (item.imagen || "").trim();

  if (imagen) {
    detalles.style.setProperty(
      "--banda-solucion",
      `url("${imagen}")`
    );
    detalles.classList.add("con-imagen");
  } else {
    detalles.style.removeProperty("--banda-solucion");
    detalles.classList.remove("con-imagen");
  }

  detalles.classList.remove("hidden", "invisible");

  if (item.color) {
    document.body.style.backgroundColor =
    `color-mix(in srgb, ${item.color} 25%, white)`;
  }

  document.getElementById("botonSolucion").classList.add("hidden");
  document.getElementById("botones").style.display = "flex";
}

function mostrarSolucion() {
  if (fase !== "obra" || !datos[indice]) return;
  solucionMostrada[indice] = true;
  mostrarDetalles(datos[indice]);
}

function comenzarJuego() {
  if (fase !== "inicio") return;

  if (datos.length <= jugadores) {
    alert("No hay obras disponibles para comenzar el juego.");
    return;
  }

  // La confirmación no consume una obra.
  indice = jugadores;
  mostrarPantalla("contenido", "obra");
  mostrar();
}

function siguiente() {
  if (fase === "anios") {
    if (indice + 1 < jugadores) {
      indice++;
      mostrar();
    } else {
      mostrarInicioJuego();
    }
  } else if (fase === "obra" && solucionMostrada[indice]) {
    if (indice + 1 < datos.length) {
      indice++;
      mostrar();
    } else {
      fase = "fin";
      detenerAudio();
      document.getElementById("audio-container").innerHTML = "";
      document.getElementById("botones").style.display = "none";
      document.getElementById("reinicio").classList.remove("hidden");
    }
  }
}

function anterior() {
  if (fase === "anios" && indice > 0) {
    indice--;
    mostrar();
  } else if (fase === "obra" && solucionMostrada[indice]) {
    if (indice > jugadores) {
      indice--;
      mostrar();
    } else {
      mostrarInicioJuego();
    }
  }
}

function volverASeleccionModo() {
  if (fase !== "jugadores") return;
  reiniciarPartida();
  modoJuego = "";
  mostrarPantalla("seleccionModo", "modo");
}

function volverASeleccionModoDesdeInicio() {
  if (fase !== "inicio") return;
  reiniciarPartida();
  modoJuego = "";
  mostrarPantalla("seleccionModo", "modo");
}
