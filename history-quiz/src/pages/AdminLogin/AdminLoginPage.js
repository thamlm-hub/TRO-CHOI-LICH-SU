import "./AdminLoginPage.css";
import { loginAdmin } from "../../services/adminAuthService.js";
import { navigateAdmin } from "../../router/index.js";

export function renderAdminLogin(container) {
  const section = document.createElement("section");
  section.className = "admin-login";
  section.innerHTML = `
    <img class="admin-login-logo" src="/images/logo.svg" alt="" />
    <p class="admin-eyebrow">Trang quản trị học liệu</p>
    <h1>Đăng nhập</h1>
    <p class="lead">Đăng nhập để quản lý chương trình học và ngân hàng câu hỏi.</p>
    <p class="admin-warning">Tài khoản này chỉ khóa giao diện phía trình duyệt, không dùng làm cơ chế bảo mật cho website công khai.</p>
    <form class="admin-login-form">
      <label for="admin-username">Tên đăng nhập<input id="admin-username" name="username" autocomplete="username" required /></label>
      <label for="admin-password">Mật khẩu<input id="admin-password" name="password" type="password" autocomplete="current-password" required /></label>
      <p class="admin-error" role="alert" aria-live="polite"></p>
      <button class="admin-button" type="submit">Đăng nhập</button>
    </form>`;
  const form = section.querySelector("form");
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    if (loginAdmin(data.get("username"), data.get("password"))) {
      navigateAdmin("/admin");
    } else {
      section.querySelector(".admin-error").textContent = "Tên đăng nhập hoặc mật khẩu không đúng.";
    }
  });
  container.appendChild(section);
  form.querySelector('[name="username"]').focus();
}
