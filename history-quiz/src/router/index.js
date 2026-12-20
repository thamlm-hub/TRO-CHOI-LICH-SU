import { getAdminStatus, setSaveStatus } from "../services/adminStatusService.js";

export function navigate(path) {
  const normalized = path.startsWith("/") ? path : "/" + path;
  if (window.location.pathname === normalized) {
    window.dispatchEvent(new PopStateEvent("popstate"));
  } else {
    window.history.pushState({ path: normalized }, "", normalized);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
}

export function navigateAdmin(path) {
  if (getAdminStatus().save === "dirty") {
    const confirmed = window.confirm("Bạn có thay đổi chưa lưu. Rời trang sẽ làm mất các nội dung đang nhập. Tiếp tục?");
    if (!confirmed) return;
    setSaveStatus("saved");
  }
  const normalized = path.startsWith("/admin") ? path : `/admin/${path.replace(/^\/+/, "")}`;
  const nextHash = `#${normalized}`;
  if (window.location.hash === nextHash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = normalized;
  }
}

export function navigateStudent(path = "/") {
  if (getAdminStatus().save === "dirty") {
    const confirmed = window.confirm("Bạn có thay đổi chưa lưu. Rời trang sẽ làm mất các nội dung đang nhập. Tiếp tục?");
    if (!confirmed) return;
    setSaveStatus("saved");
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  window.history.pushState({ path: normalized }, "", normalized);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function getAdminLocation() {
  const hash = window.location.hash;
  if (!hash.startsWith("#/admin")) return null;
  const route = hash.slice(1);
  const queryIndex = route.indexOf("?");
  return {
    path: (queryIndex === -1 ? route : route.slice(0, queryIndex)).replace(/\/+$/, "") || "/admin",
    query: new URLSearchParams(queryIndex === -1 ? "" : route.slice(queryIndex + 1))
  };
}

export function getPath() {
  return window.location.pathname === "/" ? "/" : window.location.pathname.replace(/\/+$/, "");
}
