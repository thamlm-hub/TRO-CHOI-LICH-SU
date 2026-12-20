import "./AdminHeader.css";
import { navigateStudent } from "../../router/index.js";
import { subscribeAdminStatus } from "../../services/adminStatusService.js";

const routeTitles = [
  [path => path === "/admin", "Tổng quan"],
  [path => path === "/admin/curriculum", "Chương trình học"],
  [path => path.startsWith("/admin/lessons"), "Quản lý bài học"],
  [path => path.startsWith("/admin/questions"), "Ngân hàng câu hỏi"],
  [path => path === "/admin/validation", "Kiểm tra học liệu"],
  [path => path.startsWith("/admin/settings"), "Cấu hình thư mục"],
  [path => path === "/admin/publish", "Xuất bản dữ liệu"]
];

const connectionLabels = {
  disconnected: "Chưa kết nối dữ liệu",
  connected: "Đã kết nối dữ liệu",
  permission: "Cần cấp quyền dữ liệu",
  error: "Lỗi dữ liệu"
};
const saveLabels = {
  saved: "Đã lưu",
  "saved-machine": "Lưu thành công vào máy",
  dirty: "Có thay đổi chưa lưu",
  saving: "Đang lưu",
  error: "Lưu thất bại"
};

export function renderAdminHeader(container, route) {
  container.className = "admin-topbar";
  const title = routeTitles.find(([matches]) => matches(route.path))?.[1] || "Quản trị học liệu";
  container.innerHTML = `
    <div class="admin-topbar-leading">
      <button class="admin-menu-toggle" type="button" aria-label="Mở menu quản trị" aria-expanded="false">☰</button>
      <div>
        <p class="admin-breadcrumb">Quản trị học liệu <span aria-hidden="true">/</span> ${title}</p>
        <h1 class="admin-topbar-title">${title}</h1>
      </div>
    </div>
    <div class="admin-topbar-actions">
      <span class="admin-top-status admin-connection-status" aria-live="polite"></span>
      <span class="admin-top-status admin-save-status" aria-live="polite"></span>
      <button type="button" class="admin-button admin-button--secondary admin-student-link">Mở Student Portal</button>
    </div>`;
  container.querySelector(".admin-student-link").addEventListener("click", () => navigateStudent("/"));
  const menuButton = container.querySelector(".admin-menu-toggle");
  menuButton.addEventListener("click", () => {
    const sidebar = document.querySelector(".admin-sidebar");
    const backdrop = document.querySelector(".admin-sidebar-backdrop");
    const open = !sidebar.classList.contains("is-open");
    sidebar.classList.toggle("is-open", open);
    backdrop.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  });
  const unsubscribe = subscribeAdminStatus(status => {
    const connection = container.querySelector(".admin-connection-status");
    const save = container.querySelector(".admin-save-status");
    if (!connection || !save) return;
    connection.textContent = connectionLabels[status.connection] || connectionLabels.disconnected;
    connection.dataset.state = status.connection;
    save.textContent = saveLabels[status.save] || saveLabels.saved;
    save.dataset.state = status.save;
  });
  return unsubscribe;
}
