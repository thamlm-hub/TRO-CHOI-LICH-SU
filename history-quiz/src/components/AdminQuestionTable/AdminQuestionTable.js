import "./AdminQuestionTable.css";
import { difficultyLabel, escapeHtml, subjectLabel } from "../../utils/adminUtils.js";
import { renderAdminStatusBadge } from "../AdminStatusBadge/AdminStatusBadge.js";

export function renderAdminQuestionTable(container, rows, { onView, onEdit, onDelete, editable }) {
  container.className = "admin-question-table-wrap";
  container.innerHTML = rows.length ? `
    <table class="admin-question-table">
      <thead><tr>
        <th scope="col">Câu hỏi</th><th scope="col">Lớp và bài học</th>
        <th scope="col">Mức độ</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th>
      </tr></thead>
      <tbody>
        ${rows.map((record, rowIndex) => {
          const question = record.question || {};
          const id = String(question.id || `record-${rowIndex}`);
          const status = question.verified === true ? "verified" : "unverified";
          return `<tr>
            <td data-label="Câu hỏi"><div class="admin-question-row-id">${escapeHtml(question.id || "Chưa có mã")}</div>
              <div class="admin-question-row-text">${escapeHtml(question.question || "Chưa có nội dung câu hỏi")}</div></td>
            <td data-label="Lớp và bài học"><strong>Lớp ${escapeHtml(record.grade ?? "—")}</strong>
              <span>${escapeHtml(subjectLabel(record.subject))} · Bài ${escapeHtml(record.lessonNumber ?? "—")}</span></td>
            <td data-label="Mức độ">${escapeHtml(difficultyLabel(question.difficulty))}</td>
            <td data-label="Trạng thái"><span class="admin-question-status" data-status="${status}">${status === "verified" ? "Đã xác minh" : "Chưa xác minh"}</span></td>
            <td data-label="Thao tác"><div class="admin-question-actions">
              <button type="button" class="admin-button admin-button--secondary admin-button--small" data-action="view" data-index="${rowIndex}">Xem</button>
              <button type="button" class="admin-button admin-button--secondary admin-button--small" data-action="edit" data-index="${rowIndex}" ${editable ? "" : "disabled"}>Sửa</button>
              <button type="button" class="admin-button admin-button--ghost admin-button--small" data-action="delete" data-index="${rowIndex}" ${editable ? "" : "disabled"}>Xóa</button>
            </div></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>` : `<div class="admin-empty-state">Không tìm thấy câu hỏi phù hợp. Hãy thử thay đổi bộ lọc hoặc tạo câu hỏi mới.</div>`;
  container.querySelectorAll("[data-action]").forEach(button => {
    const record = rows[Number(button.dataset.index)];
    const callbacks = { view: onView, edit: onEdit, delete: onDelete };
    button.addEventListener("click", () => callbacks[button.dataset.action]?.(record));
  });
  const badgeTargets = container.querySelectorAll(".admin-question-status");
  badgeTargets.forEach(target => {
    const badge = renderAdminStatusBadge(
      target.dataset.status,
      target.textContent
    );
    target.replaceWith(badge);
  });
}
