import "./AdminDataSettingsPage.css";
import {
  connectDataDirectory,
  checkDataDirectoryConnection,
  createDataBackup,
  getDataDirectoryConnection
} from "../../services/dataFileService.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminDataFolderSettings } from "../../components/AdminDataFolderSettings/AdminDataFolderSettings.js";
import { showAdminConfirm } from "../../components/AdminConfirmDialog/AdminConfirmDialog.js";

function downloadBackup(backup) {
  const blob = new Blob([`${JSON.stringify(backup, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `history-quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function renderAdminDataSettingsPage(container) {
  const routeMarker = container.dataset.route;
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Nguồn dữ liệu",
    title: "Kết nối thư mục học liệu",
    description: "Kết nối trực tiếp với thư mục dữ liệu trong bản sao dự án trên máy tính."
  }));
  const panel = document.createElement("div");
  container.appendChild(panel);
  let busy = true;
  let status = { status: "disconnected", message: "Đang kiểm tra kết nối thư mục." };
  const draw = () => renderAdminDataFolderSettings(panel, {
    status,
    busy,
    onConnect: connect,
    onCheck: check,
    onReload: reload,
    onBackup: backup
  });
  const connect = async () => {
    busy = true;
    draw();
    try {
      await connectDataDirectory();
      status = { status: "connected", message: "Đã kết nối đúng thư mục src/data. Có thể chỉnh sửa học liệu." };
    } catch (error) {
      if (error.name === "AbortError") {
        status = { status: "disconnected", message: "Bạn đã hủy chọn thư mục." };
      } else {
        status = { status: "error", message: error.message || "Không thể kết nối thư mục dữ liệu." };
      }
    } finally {
      busy = false;
      draw();
    }
  };
  const check = async () => {
    busy = true;
    draw();
    const result = await checkDataDirectoryConnection({ requestPermission: true });
    if (container.dataset.route !== routeMarker) return;
    status = result;
    busy = false;
    draw();
  };
  const reload = async () => {
    const confirmed = await showAdminConfirm({
      title: "Tải lại ứng dụng?",
      message: "Ứng dụng sẽ tải lại từ dữ liệu của dự án. Sau khi tải lại, hãy kết nối lại thư mục để tiếp tục chỉnh sửa.",
      confirmLabel: "Tải lại"
    });
    if (confirmed) window.location.reload();
  };
  const backup = async () => {
    busy = true;
    draw();
    try {
      const data = await createDataBackup();
      downloadBackup(data);
      status = { status: "connected", message: "Đã tạo và tải xuống bản sao lưu JSON." };
    } catch (error) {
      status = { status: "error", message: error.message || "Không thể tạo bản sao lưu." };
    } finally {
      busy = false;
      draw();
    }
  };
  draw();
  status = await getDataDirectoryConnection();
  if (container.dataset.route !== routeMarker) return;
  busy = false;
  draw();
}
