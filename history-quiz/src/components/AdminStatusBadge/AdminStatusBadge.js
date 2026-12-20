import "./AdminStatusBadge.css";

const labels = {
  empty: "Chưa có câu hỏi",
  drafting: "Đang biên soạn",
  verification: "Chờ xác minh",
  complete: "Đã hoàn chỉnh",
  verified: "Đã xác minh",
  unverified: "Chưa xác minh",
  error: "Cần xử lý",
  warning: "Cần bổ sung",
  success: "Đạt yêu cầu"
};

export function renderAdminStatusBadge(status, label = labels[status] || status) {
  const badge = document.createElement("span");
  badge.className = `admin-status-badge admin-status-badge--${status}`;
  badge.textContent = label;
  return badge;
}
