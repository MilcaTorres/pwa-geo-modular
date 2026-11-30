// app.js - Lógica de UI, flujo de Pre-Permiso y consumo de geo-helper.js
// No toca navigator.geolocation directamente: todo pasa por el helper.

const campoDescripcion = document.getElementById("descripcion");
const btnAdjuntar = document.getElementById("btnAdjuntar");

const tarjetaPrePermiso = document.getElementById("tarjetaPrePermiso");
const btnConfirmarUbicacion = document.getElementById("btnConfirmarUbicacion");
const btnElegirManual = document.getElementById("btnElegirManual");

const seccionEstado = document.getElementById("estado");
const textoEstado = document.getElementById("textoEstado");

const seccionResultado = document.getElementById("resultado");
const halo = document.getElementById("halo");
const etiquetaPrecision = document.getElementById("etiquetaPrecision");
const valorLatitud = document.getElementById("valorLatitud");
const valorLongitud = document.getElementById("valorLongitud");
const valorPrecision = document.getElementById("valorPrecision");
const valorTimestamp = document.getElementById("valorTimestamp");

const selectorManual = document.getElementById("selectorManual");
const instruccionesPermiso = document.getElementById("instruccionesPermiso");
const zonaManual = document.getElementById("zonaManual");
const btnUsarZona = document.getElementById("btnUsarZona");
const zonaConfirmada = document.getElementById("zonaConfirmada");

const btnSucursales = document.getElementById("btnSucursales");

// Menos de 30 m se considera precisión GPS alta
const UMBRAL_PRECISION_ALTA = 30;

function mostrarCargando(mensaje) {
  seccionEstado.className = "estado estado--cargando";
  textoEstado.textContent = mensaje;
  seccionEstado.hidden = false;
}

function mostrarMensajeError(mensaje) {
  seccionEstado.className = "estado estado--error";
  textoEstado.textContent = mensaje;
  seccionEstado.hidden = false;
}

function ocultarEstado() {
  seccionEstado.hidden = true;
}

// Escala logarítmica para el halo: 1 m ocupa 12% de la lente, 10,000 m o más el 100%
function calcularTamanoHalo(metros) {
  const proporcion = Math.log10(Math.max(metros, 1)) / 4;
  return Math.min(12 + proporcion * 88, 100);
}

// Indicador de calidad de señal basado en precisionMetros (coords.accuracy)
function renderizarResultadoUbicacion(ubicacion) {
  ocultarEstado();

  const esPrecisionAlta = ubicacion.precisionMetros < UMBRAL_PRECISION_ALTA;

  etiquetaPrecision.textContent = esPrecisionAlta
    ? "Precisión GPS Alta"
    : "Ubicación Aproximada (Wi-Fi / IP)";
  etiquetaPrecision.className = esPrecisionAlta
    ? "insignia insignia--alta"
    : "insignia insignia--aproximada";

  seccionResultado.classList.toggle("es-alta", esPrecisionAlta);
  seccionResultado.classList.toggle("es-aproximada", !esPrecisionAlta);

  valorLatitud.textContent = ubicacion.latitud.toFixed(6);
  valorLongitud.textContent = ubicacion.longitud.toFixed(6);
  valorPrecision.textContent =
    ubicacion.precisionMetros.toLocaleString("es-MX");
  valorTimestamp.textContent = new Date(ubicacion.timestamp).toLocaleTimeString(
    "es-MX",
  );

  halo.style.setProperty(
    "--halo",
    calcularTamanoHalo(ubicacion.precisionMetros) + "%",
  );

  seccionResultado.hidden = false;
}

// Plan B: selector manual (con instrucciones solo si el permiso está bloqueado)
function habilitarSelectorManualZona(mostrarInstrucciones) {
  tarjetaPrePermiso.hidden = true;
  instruccionesPermiso.hidden = !mostrarInstrucciones;
  zonaConfirmada.hidden = true;
  selectorManual.hidden = false;
}

function reiniciarVistas() {
  tarjetaPrePermiso.hidden = true;
  seccionResultado.hidden = true;
  selectorManual.hidden = true;
  ocultarEstado();
}

function leerDatosFormulario() {
  return {
    descripcion: campoDescripcion.value.trim(),
    fechaReporte: new Date().toISOString(),
  };
}

//Fragmento C: Reutilización del helper desde múltiples funciones

// Ejemplo de uso 1: Adjuntar coordenadas al enviar un reporte técnico
function enviarReporteConUbicacion(datosFormulario) {
  mostrarCargando("Obteniendo coordenadas...");

  return obtenerUbicacionActual({ enableHighAccuracy: true, timeout: 7000 })
    .then((ubicacion) => {
      const paqueteCompleto = Object.assign({}, datosFormulario, {
        coordenadas: ubicacion,
      });
      console.log(
        "Paquete listo para enviar o encolar en IndexedDB:",
        paqueteCompleto,
      );
      renderizarResultadoUbicacion(ubicacion);
    })
    .catch((error) => {
      console.warn("[Geo] Fallback activado:", error.message);
      mostrarMensajeError(error.message);
      habilitarSelectorManualZona(); // Plan B sin bloquear al usuario
    });
}

// Ejemplo de uso 2: Lectura rápida de baja precisión para filtrar sucursales cercanas
function buscarSucursalesCercanas() {
  return obtenerUbicacionActual({
    enableHighAccuracy: false,
    maximumAge: 60000,
  })
    .then((ubicacion) => {
      console.log(
        `Filtrando sucursales cerca de ${ubicacion.latitud}, ${ubicacion.longitud}`,
      );
      renderizarResultadoUbicacion(ubicacion);
    })
    .catch((error) => {
      mostrarMensajeError(error.message);
      habilitarSelectorManualZona();
    });
}

// Flujo de Pre-Permiso

btnAdjuntar.addEventListener("click", () => {
  reiniciarVistas();

  consultarEstadoPermisoGeo().then((estado) => {
    if (estado === "granted") {
      // Ya hay permiso: lectura directa
      enviarReporteConUbicacion(leerDatosFormulario());
    } else if (estado === "prompt") {
      // Aún no decide: primero la tarjeta explicativa
      tarjetaPrePermiso.hidden = false;
    } else {
      // 'denied': JS ya no puede reabrir el diálogo, vamos directo al Plan B
      mostrarMensajeError(
        "El permiso de ubicación está bloqueado en este navegador.",
      );
      habilitarSelectorManualZona(true);
    }
  });
});

// Confirmación explícita: este clic dispara el diálogo nativo
btnConfirmarUbicacion.addEventListener("click", () => {
  tarjetaPrePermiso.hidden = true;
  enviarReporteConUbicacion(leerDatosFormulario());
});

btnElegirManual.addEventListener("click", () => {
  habilitarSelectorManualZona(false);
});

btnUsarZona.addEventListener("click", () => {
  if (!zonaManual.value) {
    mostrarMensajeError("Selecciona una zona para continuar.");
    return;
  }

  const paqueteManual = Object.assign({}, leerDatosFormulario(), {
    zonaManual: zonaManual.value,
  });
  console.log("Paquete con zona manual:", paqueteManual);

  ocultarEstado();
  zonaConfirmada.textContent =
    "Zona registrada en el reporte: " + zonaManual.value;
  zonaConfirmada.hidden = false;
});

btnSucursales.addEventListener("click", () => {
  reiniciarVistas();
  mostrarCargando("Buscando sucursales cercanas...");
  buscarSucursalesCercanas();
});

// ---------------------------------------------------------------------------
// Registro del Service Worker
// ---------------------------------------------------------------------------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((registro) =>
        console.log("[SW] Registrado con alcance:", registro.scope),
      )
      .catch((error) => console.error("[SW] Error al registrar:", error));
  });
}
