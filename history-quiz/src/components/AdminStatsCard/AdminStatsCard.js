import "./AdminStatsCard.css";

export function renderAdminStatsCard({ label, value, note, icon, tone = "blue" }) {
  const card = document.createElement("article");
  card.className = `admin-stat-card admin-stat-card--${tone}`;
  card.innerHTML = `
    <span class="admin-stat-icon" aria-hidden="true">${icon}</span>
    <div><p>${label}</p><strong>${value}</strong><small>${note || ""}</small></div>`;
  return card;
}
