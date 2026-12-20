import "./AdminLoginPage.css";
import { loginAdmin } from "../../services/adminAuthService.js";
import { navigate } from "../../router/index.js";

export function renderAdminLogin(container) {
  const section = document.createElement("section");
  section.className = "panel admin-login";
  section.innerHTML = `
    <p class="eyebrow">Khu vực quản trị</p>
    <h1>Đăng nhập</h1>
    <p class="lead">Đăng nhập để quản lý ngân hàng câu hỏi theo lớp và bài học.</p>
    <p class="admin-warning">Tài khoản này chỉ khóa giao diện phía trình duyệt, không dùng làm cơ chế bảo mật cho website công khai.</p>
    <form class="admin-login-form">
      <label>Tên đăng nhập<input name="username" autocomplete="username" required /></label>
      <label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required /></label>
      <p class="admin-error" role="alert" aria-live="polite"></p>
      <button class="btn btn-primary" type="submit">ĐĂNG NHẬP</button>
    </form>`;
  const form = section.querySelector("form");
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    if (loginAdmin(data.get("username"), data.get("password"))) {
      navigate("/admin/questions");
    } else {
      section.querySelector(".admin-error").textContent = "Tên đăng nhập hoặc mật khẩu không đúng.";
    }
  });
  container.appendChild(section);
  form.querySelector('[name="username"]').focus();
}
