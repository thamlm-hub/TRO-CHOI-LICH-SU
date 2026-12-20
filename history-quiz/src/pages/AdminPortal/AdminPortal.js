import "./AdminPortal.css";
import { renderAdminLayout } from "../../components/AdminLayout/AdminLayout.js";
import { renderAdminDashboardPage } from "../AdminDashboard/AdminDashboardPage.js";
import { renderAdminCurriculumPage } from "../AdminCurriculum/AdminCurriculumPage.js";
import { renderAdminLessonsPage } from "../AdminLessons/AdminLessonsPage.js";
import { renderAdminQuestionsPage } from "../AdminQuestions/AdminQuestionsPage.js";
import { renderAdminValidationPage } from "../AdminValidation/AdminValidationPage.js";
import { renderAdminDataSettingsPage } from "../AdminDataSettings/AdminDataSettingsPage.js";
import { renderAdminPublishPage } from "../AdminPublish/AdminPublishPage.js";

export function renderAdminPortal(container, route) {
  const workspace = renderAdminLayout(container, route);
  const routeMarker = `${route.path}?${route.query.toString()}`;
  if (workspace.dataset.route === routeMarker &&
      (workspace.dataset.rendering === routeMarker || workspace.dataset.rendered === routeMarker)) {
    return;
  }
  workspace.dataset.route = routeMarker;
  workspace.dataset.rendering = routeMarker;
  workspace.replaceChildren();
  const page = getPageRenderer(route.path);
  if (!page) {
    workspace.innerHTML = `
      <section class="admin-card admin-admin-not-found">
        <p class="admin-eyebrow">Trang không tồn tại</p>
        <h1>Không tìm thấy khu vực quản trị</h1>
        <p>Đường dẫn này không nằm trong các trang quản lý học liệu.</p>
        <a class="admin-button" href="#/admin">Về tổng quan</a>
      </section>`;
    workspace.dataset.rendering = "";
    workspace.dataset.rendered = routeMarker;
    return;
  }
  Promise.resolve().then(() => page(workspace, route)).then(() => {
    if (workspace.dataset.route === routeMarker) {
      workspace.dataset.rendering = "";
      workspace.dataset.rendered = routeMarker;
    }
  }).catch(error => {
    if (workspace.dataset.route !== routeMarker) return;
    workspace.dataset.rendering = "";
    workspace.dataset.rendered = routeMarker;
    workspace.innerHTML = `
      <section class="admin-card admin-page-error" role="alert">
        <h1>Không thể tải nội dung</h1>
        <p>${escapeText(error?.message || "Đã xảy ra lỗi khi tải học liệu.")}</p>
        <button type="button" class="admin-button admin-button--secondary">Thử lại</button>
      </section>`;
    workspace.querySelector("button").addEventListener("click", () => {
      workspace.dataset.rendered = "";
      renderAdminPortal(container, route);
    });
  });
  workspace.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getPageRenderer(path) {
  if (path === "/admin") return renderAdminDashboardPage;
  if (path === "/admin/curriculum") return renderAdminCurriculumPage;
  if (/^\/admin\/lessons\/\d+$/.test(path)) return renderAdminLessonsPage;
  if (path === "/admin/questions") return renderAdminQuestionsPage;
  if (path === "/admin/validation") return renderAdminValidationPage;
  if (path === "/admin/settings/data") return renderAdminDataSettingsPage;
  if (path === "/admin/publish") return renderAdminPublishPage;
  return null;
}

function escapeText(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}
