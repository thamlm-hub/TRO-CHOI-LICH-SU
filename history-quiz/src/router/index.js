export function navigate(path) {
  const normalized = path.startsWith("/") ? path : "/" + path;
  if (window.location.pathname === normalized) {
    window.dispatchEvent(new PopStateEvent("popstate"));
  } else {
    window.history.pushState({ path: normalized }, "", normalized);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
}

export function getPath() {
  return window.location.pathname === "/" ? "/" : window.location.pathname.replace(/\/+$/, "");
}
