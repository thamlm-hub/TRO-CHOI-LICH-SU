import "./AdminValidationPanel.css";
import { escapeHtml, subjectLabel } from "../../utils/adminUtils.js";

export function renderAdminValidationPanel(container, result, { errorsOnly = false, onOpenQuestion }) {
  const visibleIssues = errorsOnly ? result.errors : result.issues;
  container.innerHTML = `
    <div class="admin-validation-summary ${result.success ? "is-success" : result.errors.length ? "has-errors" : "has-warnings"}" role="status" aria-live="polite">
      <strong>${result.success ? "Học liệu đạt yêu cầu" : `Tìm thấy ${result.errors.length} lỗi và ${result.warnings.length} cảnh báo`}</strong>
      <span>${result.success ? "Không phát hiện vấn đề trong dữ liệu hiện có." : "Hãy xem từng mục và xử lý trực tiếp tại câu hỏi liên quan."}</span>
    </div>
    <div class="admin-validation-categories">
      ${result.categories.map(category => `
        <article class="admin-validation-category">
          <span>${escapeHtml(category.label)}</span>
          <strong>${category.errors + category.warnings}</strong>
          <small>${category.errors} lỗi · ${category.warnings} cảnh báo</small>
        </article>`).join("")}
    </div>
    <section class="admin-validation-issues" aria-label="Danh sách vấn đề">
      ${visibleIssues.length ? visibleIssues.map((issue, index) => `
        <article class="admin-validation-issue" data-severity="${issue.severity}">
          <span class="admin-validation-severity">${issue.severity === "error" ? "LỖI" : "CẢNH BÁO"}</span>
          <div><strong>${escapeHtml(issue.message)}</strong>
            <small>${issue.grade ? `Lớp ${issue.grade} · ${escapeHtml(subjectLabel(issue.subject))} · Bài ${issue.lessonNumber || "—"}` : escapeHtml(issue.filePath || "")}
              ${issue.questionId ? ` · ${escapeHtml(issue.questionId)}` : ""}</small></div>
          ${issue.questionId || issue.lessonNumber ? `<button type="button" class="admin-button admin-button--secondary admin-button--small" data-open="${index}">Đi đến câu hỏi</button>` : ""}
        </article>`).join("") : `<div class="admin-empty-state">Không có vấn đề trong nhóm đang xem.</div>`}
    </section>`;
  container.querySelectorAll("[data-open]").forEach(button => {
    const issue = visibleIssues[Number(button.dataset.open)];
    button.addEventListener("click", () => onOpenQuestion(issue));
  });
}
