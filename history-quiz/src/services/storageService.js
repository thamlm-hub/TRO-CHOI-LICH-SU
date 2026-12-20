export function loadResult(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); }
  catch { return null; }
}

export function saveResult(key, result) {
  try {
    const old = loadResult(key);
    if (!old || result.accuracy > old.accuracy || (result.accuracy === old.accuracy && result.score > old.score)) {
      localStorage.setItem(key, JSON.stringify(result));
    }
  } catch {
    // The app remains usable when storage is unavailable.
  }
}
