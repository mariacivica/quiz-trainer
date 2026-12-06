// Acceso seguro a localStorage: el almacenamiento puede estar lleno (QuotaExceededError)
// o bloqueado (navegación privada, políticas del navegador). Nunca lanza excepciones.

let onWriteError = () => {};

/** Registra qué hacer cuando falla una escritura (la app muestra un aviso). */
export function setStorageErrorHandler(handler) {
  onWriteError = handler;
}

export function isStorageAvailable() {
  try {
    const probe = '__repasa_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Lee y parsea JSON. Si no existe, no se puede leer o está corrupto, devuelve el valor por defecto. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function readString(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Guarda un valor. Devuelve true si se ha guardado; si no, avisa al manejador registrado. */
export function writeValue(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    return true;
  } catch (error) {
    onWriteError(error, key);
    return false;
  }
}

export function removeValue(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    onWriteError(error, key);
    return false;
  }
}

/** ¿El error es porque el almacenamiento está lleno? */
export function isQuotaError(error) {
  return (
    !!error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22)
  );
}
