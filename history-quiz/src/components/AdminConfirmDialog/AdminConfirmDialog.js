import "./AdminConfirmDialog.css";
import { escapeHtml } from "../../utils/adminUtils.js";

export function showAdminConfirm({ title, message, confirmLabel = "Xác nhận", danger = false }) {
  return new Promise(resolve => {
    const overlay = document.createElement("div");
    overlay.className = "admin-confirm-overlay";
    overlay.innerHTML = `
      <section class="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-message">
        <h2 id="admin-confirm-title">${escapeHtml(title)}</h2>
        <p id="admin-confirm-message">${escapeHtml(message)}</p>
        <div class="admin-inline-actions">
          <button type="button" class="admin-button admin-button--secondary" data-answer="no">Hủy</button>
          <button type="button" class="admin-button ${danger ? "admin-button--danger" : ""}" data-answer="yes">${escapeHtml(confirmLabel)}</button>
        </div>
      </section>`;
    const finish = answer => {
      document.removeEventListener("keydown", onKeyDown);
      overlay.remove();
      resolve(answer);
    };
    const onKeyDown = event => {
      if (event.key === "Escape") finish(false);
    };
    overlay.addEventListener("click", event => {
      if (event.target === overlay) finish(false);
    });
    overlay.querySelectorAll("[data-answer]").forEach(button => {
      button.addEventListener("click", () => finish(button.dataset.answer === "yes"));
    });
    document.addEventListener("keydown", onKeyDown);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-answer="no"]').focus();
  });
}
