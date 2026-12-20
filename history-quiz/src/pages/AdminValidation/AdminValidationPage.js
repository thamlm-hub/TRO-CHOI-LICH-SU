import "./AdminValidationPage.css";
import { getAdminDataSnapshot } from "../../services/adminDataService.js";
import { validateQuestionInventory } from "../../services/validationService.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminValidationPanel } from "../../components/AdminValidationPanel/AdminValidationPanel.js";
import { navigateAdmin } from "../../router/index.js";

export async function renderAdminValidationPage(container) {
  const routeMarker = container.dataset.route;
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Kiểm soát chất lượng",
    title: "Kiểm tra chất lượng học liệu",
    description: "Rà soát cấu trúc câu hỏi, mức độ xác minh và tiến độ hoàn thiện trước khi xuất bản."
  }));
  const controls = document.createElement("section");
  controls.className = "admin-validation-controls";
  controls.innerHTML = `
    <button type="button" class="admin-button" data-run>Kiểm tra toàn bộ</button>
    <button type="button" class="admin-button admin-button--secondary" data-errors>Xem lỗi</button>
    <span class="admin-validation-run-status" role="status" aria-live="polite"></span>`;
  const panel = document.createElement("div");
  panel.className = "admin-validation-panel";
  panel.innerHTML = `<p class="admin-loading">Đang kiểm tra dữ liệu...</p>`;
  container.append(controls, panel);
  let errorsOnly = false;
  let result = null;

  const draw = () => {
    if (!result) return;
    renderAdminValidationPanel(panel, result, {
      errorsOnly,
      onOpenQuestion: issue => {
        if (!issue.grade || !issue.lessonNumber || !issue.subject) return;
        const query = new URLSearchParams({
          grade: String(issue.grade),
          subject: issue.subject,
          lesson: String(issue.lessonNumber)
        });
        navigateAdmin(`/admin/questions?${query.toString()}`);
      }
    });
    controls.querySelector("[data-errors]").textContent = errorsOnly ? "Xem tất cả kết quả" : "Xem lỗi";
  };

  const runValidation = async () => {
    controls.querySelector("[data-run]").disabled = true;
    controls.querySelector(".admin-validation-run-status").textContent = "Đang kiểm tra...";
    try {
      const snapshot = await getAdminDataSnapshot();
      if (container.dataset.route !== routeMarker) return;
      result = validateQuestionInventory(snapshot.inventory);
      errorsOnly = false;
      draw();
      controls.querySelector(".admin-validation-run-status").textContent =
        `Đã kiểm tra ${snapshot.inventory.length} tệp dữ liệu.`;
    } catch (error) {
      controls.querySelector(".admin-validation-run-status").textContent =
        error.message || "Không thể hoàn tất kiểm tra dữ liệu.";
    } finally {
      controls.querySelector("[data-run]").disabled = false;
    }
  };
  controls.querySelector("[data-run]").addEventListener("click", runValidation);
  controls.querySelector("[data-errors]").addEventListener("click", () => {
    errorsOnly = !errorsOnly;
    draw();
  });
  await runValidation();
}
