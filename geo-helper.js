// geo-helper.js - Módulo reutilizable de geolocalización en Vanilla JS
// Encapsula navigator.geolocation (basada en callbacks) dentro de Promesas
// para que cualquier función de app.js la consuma con .then() / .catch().

//Fragmento A: Encapsulamiento Promisificado y Traducción de Errores
//Traduce los códigos numéricos nativos (1, 2, 3) a mensajes claros
function traducirErrorGeolocalizacion(error) {
  switch (error.code) {
    case 1: // error.PERMISSION_DENIED
      return "Permiso de ubicación denegado. Puedes ingresar tu zona manualmente.";
    case 2: // error.POSITION_UNAVAILABLE
      return "No fue posible determinar tu ubicación (señal GPS o Wi-Fi no disponible).";
    case 3: // error.TIMEOUT
      return "Se agotó el tiempo de espera intentando obtener las coordenadas.";
    default:
      return "Ocurrió un error inesperado al consultar la ubicación.";
  }
}

//Lectura única de la posición actual, normalizada a un objeto estándar
function obtenerUbicacionActual(opcionesPersonalizadas) {
  const opciones = Object.assign(
    {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 30000, // Acepta una lectura reciente de hasta 30 segundos
    },
    opcionesPersonalizadas,
  );

  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Este navegador no soporta la API de Geolocalización."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        resolve({
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          precisionMetros: Math.round(posicion.coords.accuracy),
          timestamp: posicion.timestamp,
        });
      },
      (error) => {
        reject(new Error(traducirErrorGeolocalizacion(error)));
      },
      opciones,
    );
  });
}

//Fragmento B: Inspección Previa del Estado del Permiso

function consultarEstadoPermisoGeo() {
  if (!("permissions" in navigator)) {
    return Promise.resolve("prompt");
  }

  return navigator.permissions
    .query({ name: "geolocation" })
    .then((resultado) => resultado.state) // 'granted', 'denied' o 'prompt'
    .catch(() => "prompt");
}
