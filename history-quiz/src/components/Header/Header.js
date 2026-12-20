import "./Header.css";
import { navigate, navigateAdmin } from "../../router/index.js";
import { isAdminAuthenticated } from "../../services/adminAuthService.js";

export function renderHeader(container) {
  container.insertAdjacentHTML("afterbegin", `
    <header class="site-header">
      <button class="brand" type="button" aria-label="Về trang chủ">
        <img src="/images/logo.svg" alt="" />
        <span class="brand-name">HÀNH TRÌNH <span>LỊCH SỬ</span></span>
      </button>
      <button class="theme-toggle" type="button" aria-label="Chuyển giao diện">
        <span class="theme-icon" aria-hidden="true">🌙</span><span class="theme-text">Dark</span>
      </button>
      <button class="admin-link" type="button">Quản lý Câu hỏi</button>
    </header>`);
  container.querySelector(".brand").addEventListener("click", () => navigate("/"));
  container.querySelector(".admin-link").addEventListener("click", () => {
    navigateAdmin(isAdminAuthenticated() ? "/admin" : "/admin/login");
  });
  const saved = (() => { try { return localStorage.getItem("historyTheme") || "dark"; } catch { return "dark"; } })();
  applyTheme(saved);
  container.querySelector(".theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const icon = document.querySelector(".theme-icon");
  const text = document.querySelector(".theme-text");
  if (icon) icon.textContent = theme === "light" ? "☀️" : "🌙";
  if (text) text.textContent = theme === "light" ? "Light" : "Dark";
  try { localStorage.setItem("historyTheme", theme); } catch {}
}
