import "./AdminPageHeading.css";
import { escapeHtml } from "../../utils/adminUtils.js";

export function renderAdminPageHeading({ eyebrow, title, description, actions = "" }) {
  const heading = document.createElement("section");
  heading.className = "admin-page-heading";
  heading.innerHTML = `
    <div><p class="admin-eyebrow">${escapeHtml(eyebrow || "Quản trị học liệu")}</p>
      <h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div>
    ${actions ? `<div class="admin-inline-actions">${actions}</div>` : ""}`;
  return heading;
}
