// app.js - Lógica de UI, flujo de Pre-Permiso y consumo de geo-helper.js
// No toca navigator.geolocation directamente: todo pasa por el helper.

const btnAdjuntar = document.getElementById("btnAdjuntar");

const tarjetaPrePermiso = document.getElementById("tarjetaPrePermiso");
const btnConfirmarUbicacion = document.getElementById("btnConfirmarUbicacion");

const seccionEstado = document.getElementById("estado");
const textoEstado = document.getElementById("textoEstado");

const seccionResultado = document.getElementById("resultado");
const etiquetaPrecision = document.getElementById("etiquetaPrecision");
const valorPrecision = document.getElementById("valorPrecision");
const valorLatitud = document.getElementById("valorLatitud");
const valorLongitud = document.getElementById("valorLongitud");
const valorTimestamp = document.getElementById("valorTimestamp");

const selectorManual = document.getElementById("selectorManual");
const instruccionesPermiso = document.getElementById("instruccionesPermiso");
const zonaManual = document.getElementById("zonaManual");
const btnUsarZona = document.getElementById("btnUsarZona");
const zonaConfirmada = document.getElementById("zonaConfirmada");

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

  valorPrecision.textContent =
    ubicacion.precisionMetros.toLocaleString("es-MX");
  valorLatitud.textContent = ubicacion.latitud.toFixed(6);
  valorLongitud.textContent = ubicacion.longitud.toFixed(6);
  valorTimestamp.textContent = new Date(ubicacion.timestamp).toLocaleTimeString(
    "es-MX",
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

// Fragmento C: consumo del helper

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

// Flujo de Pre-Permiso

btnAdjuntar.addEventListener("click", () => {
  reiniciarVistas();

  consultarEstadoPermisoGeo().then((estado) => {
    if (estado === "granted") {
      // Ya hay permiso: lectura directa
      enviarReporteConUbicacion({});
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
  enviarReporteConUbicacion({});
});

btnUsarZona.addEventListener("click", () => {
  if (!zonaManual.value) {
    mostrarMensajeError("Selecciona una zona para continuar.");
    return;
  }

  console.log("Zona seleccionada manualmente:", zonaManual.value);
  ocultarEstado();
  zonaConfirmada.textContent = "Zona registrada: " + zonaManual.value;
  zonaConfirmada.hidden = false;
});

// Registro del Service Worker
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
