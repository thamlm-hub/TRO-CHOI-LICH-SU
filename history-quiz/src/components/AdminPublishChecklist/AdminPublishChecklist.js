import "./AdminPublishChecklist.css";

const steps = [
  ["connect", "Kết nối thư mục học liệu", "Chọn đúng thư mục src/data và kiểm tra quyền truy cập."],
  ["validate", "Kiểm tra chất lượng dữ liệu", "Xem và xử lý lỗi trước khi xuất bản."],
  ["save", "Lưu JSON", "Các thay đổi trong Admin được ghi trực tiếp vào máy tính."],
  ["commit", "Commit và Push", "Thực hiện lệnh Git thủ công trong thư mục dự án."],
  ["actions", "Kiểm tra GitHub Actions", "Xác nhận quy trình triển khai hoàn tất."],
  ["student", "Kiểm tra Student Portal", "Mở website và kiểm tra nội dung sau khi triển khai."]
];

export function renderAdminPublishChecklist(container, { connected, hasErrors, onNavigate }) {
  container.innerHTML = `
    <section class="admin-card">
      <div class="admin-card-heading"><div><h2>Quy trình xuất bản học liệu</h2>
        <p>Hoàn tất từng bước để cập nhật dữ liệu an toàn. Git push luôn do giáo viên thực hiện.</p></div></div>
      <div class="admin-card-body">
        <ol class="admin-publish-steps">
          ${steps.map(([id, title, description], index) => {
            const done = (id === "connect" && connected) || (id === "validate" && !hasErrors);
            return `<li class="${done ? "is-done" : ""}">
              <span class="admin-publish-number">${done ? "✓" : index + 1}</span>
              <div><strong>${title}</strong><small>${description}</small></div>
              ${id === "connect" ? `<button class="admin-button admin-button--secondary admin-button--small" data-route="/admin/settings/data">Mở cài đặt</button>` : ""}
              ${id === "validate" ? `<button class="admin-button admin-button--secondary admin-button--small" data-route="/admin/validation">Kiểm tra dữ liệu</button>` : ""}
            </li>`;
          }).join("")}
        </ol>
      </div>
    </section>
    <section class="admin-card admin-section-gap">
      <div class="admin-card-heading"><div><h2>Hướng dẫn cập nhật website</h2>
        <p>Chạy lần lượt các lệnh sau trong thư mục gốc của dự án.</p></div></div>
      <div class="admin-card-body">
        <pre class="admin-publish-commands"><code>git status
git add src/data/
git commit -m "Update history quiz data"
git push origin main</code></pre>
        <div class="admin-inline-actions">
          <button type="button" class="admin-button" data-copy>Copy lệnh</button>
          <a class="admin-button admin-button--secondary" href="https://github.com/thamlm-hub/TRO-CHOI-LICH-SU" target="_blank" rel="noopener noreferrer">Mở GitHub repository</a>
          <a class="admin-button admin-button--secondary" href="https://thamlm-hub.github.io/TRO-CHOI-LICH-SU/" target="_blank" rel="noopener noreferrer">Mở Student Portal</a>
        </div>
        <p class="admin-publish-feedback" role="status" aria-live="polite"></p>
      </div>
    </section>`;
  container.querySelectorAll("[data-route]").forEach(button => {
    button.addEventListener("click", () => onNavigate(button.dataset.route));
  });
  container.querySelector("[data-copy]").addEventListener("click", async () => {
    const commands = container.querySelector("code").textContent;
    const feedback = container.querySelector(".admin-publish-feedback");
    try {
      await navigator.clipboard.writeText(commands);
      feedback.textContent = "Đã sao chép các lệnh vào clipboard.";
    } catch (error) {
      feedback.textContent = "Không thể sao chép tự động. Hãy chọn và sao chép các lệnh thủ công.";
    }
  });
}
