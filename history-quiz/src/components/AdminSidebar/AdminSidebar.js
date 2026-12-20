import "./AdminSidebar.css";
import { navigateAdmin } from "../../router/index.js";
import { logoutAdmin } from "../../services/adminAuthService.js";

const menuItems = [
  { label: "Tổng quan", route: "/admin", icon: "⌂", match: path => path === "/admin" },
  { label: "Chương trình học", route: "/admin/curriculum", icon: "▦", match: path => path === "/admin/curriculum" },
  { label: "Quản lý bài học", route: "/admin/lessons/6", icon: "▤", match: path => path.startsWith("/admin/lessons") },
  { label: "Ngân hàng câu hỏi", route: "/admin/questions", icon: "☷", match: path => path.startsWith("/admin/questions") },
  { label: "Kiểm tra học liệu", route: "/admin/validation", icon: "✓", match: path => path === "/admin/validation" },
  { label: "Cấu hình thư mục", route: "/admin/settings/data", icon: "▣", match: path => path.startsWith("/admin/settings") },
  { label: "Xuất bản dữ liệu", route: "/admin/publish", icon: "↗", match: path => path === "/admin/publish" }
];

export function renderAdminSidebar(container, activePath) {
  container.className = "admin-sidebar";
  container.innerHTML = `
    <a class="admin-brand" href="#/admin" aria-label="Hành trình lịch sử, trang tổng quan">
      <img src="/images/logo.svg" alt="" />
      <span><strong>HÀNH TRÌNH<br />LỊCH SỬ</strong><small>TRANG QUẢN TRỊ HỌC LIỆU</small></span>
    </a>
    <button class="admin-sidebar-close" type="button" aria-label="Đóng menu quản trị">Đóng menu</button>
    <nav class="admin-nav" aria-label="Điều hướng quản trị">
      ${menuItems.map(item => `
        <button class="admin-nav-item ${item.match(activePath) ? "is-active" : ""}"
          type="button" data-route="${item.route}" ${item.match(activePath) ? 'aria-current="page"' : ""}>
          <span class="admin-nav-icon" aria-hidden="true">${item.icon}</span>
          <span>${item.label}</span>
        </button>`).join("")}
    </nav>
    <div class="admin-sidebar-foot"><span>Học liệu Lịch sử · GDPT 2018</span>
      <button type="button" class="admin-signout">Đăng xuất</button></div>`;
  container.querySelectorAll("[data-route]").forEach(button => {
    button.addEventListener("click", () => {
      closeMobileMenu(container);
      navigateAdmin(button.dataset.route);
    });
  });
  container.querySelector(".admin-sidebar-close").addEventListener("click", () => closeMobileMenu(container));
  container.querySelector(".admin-signout").addEventListener("click", () => {
    logoutAdmin();
    navigateAdmin("/admin/login");
  });
}

function closeMobileMenu(container) {
  container.classList.remove("is-open");
  const backdrop = document.querySelector(".admin-sidebar-backdrop");
  const menuToggle = document.querySelector(".admin-menu-toggle");
  if (backdrop) backdrop.hidden = true;
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
}
