// Safe access to localStorage: storage can be full (QuotaExceededError)
// or blocked (private browsing, browser policies). These functions never throw.

let onWriteError = () => {};

/** Registers what to do when a write fails (the app shows a notification). */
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

/** Reads and parses JSON. Returns the fallback if the key is missing, unreadable or corrupt. */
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

/** Saves a value. Returns true on success; otherwise notifies the registered handler. */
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

/** Is the error caused by full storage? */
export function isQuotaError(error) {
  return (
    !!error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22)
  );
}
