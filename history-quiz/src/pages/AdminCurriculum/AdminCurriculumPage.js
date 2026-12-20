import "./AdminCurriculumPage.css";
import { getAdminDataSnapshot, getOverviewMetrics } from "../../services/adminDataService.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminStatusBadge } from "../../components/AdminStatusBadge/AdminStatusBadge.js";
import { escapeHtml } from "../../utils/adminUtils.js";
import { navigateAdmin } from "../../router/index.js";

export async function renderAdminCurriculumPage(container) {
  const routeMarker = container.dataset.route;
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Chương trình giáo dục phổ thông 2018",
    title: "Chương trình học",
    description: "Chọn lớp để xem danh sách bài học và tình trạng câu hỏi theo từng bài."
  }));
  const loading = document.createElement("p");
  loading.className = "admin-loading";
  loading.textContent = "Đang tải chương trình học...";
  container.appendChild(loading);
  const snapshot = await getAdminDataSnapshot();
  if (container.dataset.route !== routeMarker) return;
  const metrics = getOverviewMetrics(snapshot.inventory, snapshot.grades);
  loading.remove();
  const grid = document.createElement("section");
  grid.className = "admin-curriculum-grid";
  snapshot.grades.forEach(grade => {
    const lessons = (grade.lessons || []).filter(lesson => lesson.verified);
    const progress = metrics.lessonProgress.filter(item => item.grade === Number(grade.grade));
    const completed = progress.filter(item => item.progress.complete).length;
    const questionCount = snapshot.inventory
      .filter(file => file.grade === Number(grade.grade))
      .reduce((sum, file) => sum + file.questions.length, 0);
    const percent = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
    const card = document.createElement("article");
    card.className = "admin-curriculum-card";
    card.innerHTML = `
      <div class="admin-curriculum-card-top"><span class="admin-grade-number">${grade.grade}</span>
        <div><h2>Lớp ${grade.grade}</h2><p>${escapeHtml(grade.textbook || "Chưa có thông tin bộ sách")}</p></div></div>
      <div class="admin-curriculum-metrics">
        <div><strong>${lessons.length}</strong><span>Bài học</span></div>
        <div><strong>${questionCount}</strong><span>Câu hỏi</span></div>
        <div><strong>${completed}/${lessons.length}</strong><span>Hoàn chỉnh</span></div>
      </div>
      <div class="admin-curriculum-progress"><div class="admin-progress-track" role="progressbar" aria-label="Tiến độ hoàn chỉnh lớp ${grade.grade}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>
        <small>${percent}% hoàn thành mục tiêu 20 câu/bài</small></div>
      <footer><span class="admin-curriculum-edition">${escapeHtml(grade.series || "Kết nối tri thức với cuộc sống")} · ${escapeHtml(grade.edition || "")}</span>
        <button type="button" class="admin-button admin-button--secondary admin-button--small" data-grade="${grade.grade}">Xem bài học</button></footer>`;
    if (!lessons.length) {
      card.querySelector(".admin-curriculum-progress small").textContent = "Chưa có danh mục bài học đã xác minh.";
      card.querySelector(".admin-curriculum-progress .admin-progress-track").setAttribute("aria-label", `Chưa có tiến độ lớp ${grade.grade}`);
    }
    const status = renderAdminStatusBadge(lessons.length ? (completed === lessons.length && lessons.length ? "complete" : "drafting") : "empty",
      lessons.length ? `${completed}/${lessons.length} bài hoàn chỉnh` : "Chưa có danh mục");
    card.querySelector(".admin-curriculum-card-top").appendChild(status);
    grid.appendChild(card);
  });
  container.appendChild(grid);
  grid.querySelectorAll("[data-grade]").forEach(button => {
    button.addEventListener("click", () => navigateAdmin(`/admin/lessons/${button.dataset.grade}`));
  });
}
