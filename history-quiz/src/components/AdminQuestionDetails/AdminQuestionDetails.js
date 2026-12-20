import "./AdminQuestionDetails.css";
import { difficultyLabel, escapeHtml, subjectLabel } from "../../utils/adminUtils.js";
import { renderAdminQuestionPreview } from "../AdminQuestionPreview/AdminQuestionPreview.js";

export function renderAdminQuestionDetails(container, record, onClose) {
  const question = record.question || {};
  const previousFocus = document.activeElement;
  const overlay = document.createElement("div");
  let detailsObserver = null;
  overlay.className = "admin-detail-overlay";
  overlay.innerHTML = `
    <section class="admin-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-detail-title">
      <header><div><p class="admin-eyebrow">Chi tiết học liệu</p><h2 id="admin-detail-title">${escapeHtml(question.id || "Câu hỏi")}</h2></div>
        <button type="button" class="admin-editor-close" aria-label="Đóng chi tiết">×</button></header>
      <div class="admin-detail-meta">
        <span>Lớp ${escapeHtml(record.grade)}</span><span>${escapeHtml(subjectLabel(record.subject))}</span>
        <span>Bài ${escapeHtml(record.lessonNumber)}</span><span>${escapeHtml(difficultyLabel(question.difficulty))}</span>
      </div>
      <div class="admin-detail-preview"></div>
      <p class="admin-detail-source"><strong>Nguồn tham khảo:</strong> ${escapeHtml(question.source || "Chưa có nguồn tham khảo.")}</p>
      <p class="admin-detail-verified">${question.verified === true ? "Đã được xác minh" : "Chưa được xác minh"}</p>
    </section>`;
  container.appendChild(overlay);
  overlay.querySelector(".admin-detail-preview").appendChild(renderAdminQuestionPreview(question));
  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKey);
    if (detailsObserver) detailsObserver.disconnect();
    if (previousFocus?.isConnected) previousFocus.focus();
    if (typeof onClose === "function") onClose();
  };
  overlay.querySelector(".admin-editor-close").addEventListener("click", close);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });
  const onKey = event => {
    if (event.key === "Escape") {
      close();
    }
  };
  document.addEventListener("keydown", onKey);
  detailsObserver = new MutationObserver(() => {
    if (!overlay.isConnected) {
      document.removeEventListener("keydown", onKey);
      detailsObserver.disconnect();
    }
  });
  detailsObserver.observe(container, { childList: true, subtree: true });
  overlay.querySelector(".admin-editor-close").focus();
}
