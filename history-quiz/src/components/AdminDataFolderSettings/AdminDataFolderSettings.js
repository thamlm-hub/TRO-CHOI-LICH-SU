import "./AdminDataFolderSettings.css";
import { escapeHtml } from "../../utils/adminUtils.js";
import { renderAdminStatusBadge } from "../AdminStatusBadge/AdminStatusBadge.js";

const stateLabels = {
  disconnected: "Chưa kết nối",
  connected: "Đã kết nối",
  permission: "Cần cấp quyền",
  error: "Lỗi dữ liệu"
};

export function renderAdminDataFolderSettings(container, { status, busy, onConnect, onCheck, onReload, onBackup }) {
  container.className = "admin-data-settings";
  container.innerHTML = `
    <section class="admin-card">
      <div class="admin-card-heading"><div><h2>Kết nối thư mục học liệu</h2>
        <p>Chọn thư mục src/data trong bản sao dự án trên máy tính để quản lý câu hỏi.</p></div>
        <span class="admin-data-state"></span></div>
      <div class="admin-card-body">
        <p class="admin-data-message" role="status" aria-live="polite">${escapeHtml(status.message)}</p>
        <div class="admin-inline-actions">
          <button type="button" class="admin-button" data-action="connect" ${busy ? "disabled" : ""}>Chọn thư mục</button>
          <button type="button" class="admin-button admin-button--secondary" data-action="check" ${busy ? "disabled" : ""}>Kiểm tra kết nối</button>
          <button type="button" class="admin-button admin-button--secondary" data-action="reload" ${busy ? "disabled" : ""}>Tải lại dữ liệu</button>
          <button type="button" class="admin-button admin-button--secondary" data-action="backup" ${busy || status.status !== "connected" ? "disabled" : ""}>Sao lưu JSON</button>
        </div>
        <ol class="admin-data-steps">
          <li><span>1</span><div><strong>Chọn thư mục</strong><small>Chọn đúng history-quiz/src/data trên máy tính.</small></div></li>
          <li><span>2</span><div><strong>Kiểm tra dữ liệu</strong><small>Đảm bảo curriculum.json, questions và dataVersion.json hợp lệ.</small></div></li>
          <li><span>3</span><div><strong>Bắt đầu quản lý câu hỏi</strong><small>Thêm, sửa hoặc xóa sẽ ghi trực tiếp vào tệp JSON đã chọn.</small></div></li>
        </ol>
        <div class="admin-data-notice"><strong>Lưu ý:</strong> Cần dùng Chrome hoặc Edge trên localhost và cấp quyền đọc, ghi thư mục. Khi chưa kết nối, dữ liệu chỉ được xem; thao tác chỉnh sửa sẽ bị khóa.</div>
      </div>
    </section>`;
  const badge = renderAdminStatusBadge(status.status, stateLabels[status.status] || "Chưa kết nối");
  container.querySelector(".admin-data-state").replaceWith(badge);
  container.querySelector('[data-action="connect"]').addEventListener("click", onConnect);
  container.querySelector('[data-action="check"]').addEventListener("click", onCheck);
  container.querySelector('[data-action="reload"]').addEventListener("click", onReload);
  container.querySelector('[data-action="backup"]').addEventListener("click", onBackup);
}
