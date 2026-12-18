// Lectura y escritura JSON segura
export function readJSON(key, fallback, store = localStorage) {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value, store = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key, store = localStorage) {
  try {
    store.removeItem(key);
  } catch {
    /* almacenamiento no disponible */
  }
}
