import "./AdminPublishPage.css";
import { getAdminDataSnapshot } from "../../services/adminDataService.js";
import { validateQuestionInventory } from "../../services/validationService.js";
import { checkDataDirectoryConnection } from "../../services/dataFileService.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminPublishChecklist } from "../../components/AdminPublishChecklist/AdminPublishChecklist.js";
import { navigateAdmin } from "../../router/index.js";

export async function renderAdminPublishPage(container) {
  const routeMarker = container.dataset.route;
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Phát hành",
    title: "Xuất bản dữ liệu",
    description: "Theo dõi các bước kiểm tra và cập nhật học liệu lên Student Portal."
  }));
  const loading = document.createElement("p");
  loading.className = "admin-loading";
  loading.textContent = "Đang kiểm tra trạng thái xuất bản...";
  container.appendChild(loading);
  try {
    const [connection, snapshot] = await Promise.all([
      checkDataDirectoryConnection(),
      getAdminDataSnapshot()
    ]);
    if (container.dataset.route !== routeMarker) return;
    const validation = validateQuestionInventory(snapshot.inventory);
    loading.remove();
    const checklist = document.createElement("div");
    container.appendChild(checklist);
    renderAdminPublishChecklist(checklist, {
      connected: connection.status === "connected",
      hasErrors: validation.errors.length > 0,
      onNavigate: navigateAdmin
    });
  } catch (error) {
    loading.textContent = error.message || "Không thể kiểm tra trạng thái xuất bản.";
  }
}
