import "./AdminQuestionPreview.css";
import { escapeHtml } from "../../utils/adminUtils.js";

export function renderAdminQuestionPreview(question = {}) {
  const preview = document.createElement("section");
  preview.className = "admin-question-preview";
  preview.setAttribute("aria-label", "Xem trước câu hỏi như học sinh");
  const options = Array.isArray(question.options) ? question.options : [];
  preview.innerHTML = `
    <div class="admin-preview-kicker">XEM TRƯỚC CHO HỌC SINH</div>
    <h3 class="admin-preview-question">${escapeHtml(question.question || "Nội dung câu hỏi sẽ hiển thị tại đây.")}</h3>
    <ol class="admin-preview-options">
      ${[0, 1, 2, 3].map(index => `
        <li class="${Number(question.correctAnswer) === index ? "is-correct" : ""}">
          <span>${String.fromCharCode(65 + index)}</span>${escapeHtml(options[index] || `Phương án ${String.fromCharCode(65 + index)}`)}
          ${Number(question.correctAnswer) === index ? '<b>Đáp án đúng</b>' : ""}
        </li>`).join("")}
    </ol>
    <p class="admin-preview-explanation"><strong>Giải thích:</strong> ${escapeHtml(question.explanation || "Phần giải thích sẽ hiển thị tại đây.")}</p>`;
  return preview;
}
