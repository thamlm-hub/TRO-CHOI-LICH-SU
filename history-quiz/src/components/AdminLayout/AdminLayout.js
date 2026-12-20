import "../../styles/admin.css";
import "./AdminLayout.css";
import { renderAdminSidebar } from "../AdminSidebar/AdminSidebar.js";
import { renderAdminHeader } from "../AdminHeader/AdminHeader.js";

export function renderAdminLayout(container, route) {
  let shell = container.querySelector(".admin-portal");
  if (!shell) {
    container.replaceChildren();
    shell = document.createElement("div");
    shell.className = "admin-portal";
    shell.innerHTML = `
      <div class="admin-shell">
        <button class="admin-sidebar-backdrop" type="button" aria-label="Đóng menu" hidden></button>
        <aside class="admin-sidebar-host"><div class="admin-sidebar"></div></aside>
        <div class="admin-main">
          <header class="admin-header-host"><div class="admin-topbar"></div></header>
          <main class="admin-workspace" id="admin-workspace" tabindex="-1"></main>
        </div>
      </div>`;
    container.appendChild(shell);
    shell.querySelector(".admin-sidebar-backdrop").addEventListener("click", () => {
      shell.querySelector(".admin-sidebar").classList.remove("is-open");
      shell.querySelector(".admin-sidebar-backdrop").hidden = true;
      shell.querySelector(".admin-menu-toggle").setAttribute("aria-expanded", "false");
    });
    shell.dataset.adminMounted = "true";
  }
  renderAdminSidebar(shell.querySelector(".admin-sidebar"), route.path);
  const previousUnsubscribe = shell._unsubscribeAdminStatus;
  if (previousUnsubscribe) previousUnsubscribe();
  shell._unsubscribeAdminStatus = renderAdminHeader(shell.querySelector(".admin-topbar"), route);
  return shell.querySelector("#admin-workspace");
}
