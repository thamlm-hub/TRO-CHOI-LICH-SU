import "./AdminDashboardPage.css";
import { getAdminDataSnapshot, getOverviewMetrics } from "../../services/adminDataService.js";
import { validateQuestionInventory } from "../../services/validationService.js";
import { renderAdminStatsCard } from "../../components/AdminStatsCard/AdminStatsCard.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { escapeHtml } from "../../utils/adminUtils.js";
import { navigateAdmin } from "../../router/index.js";
import { getAdminStatus } from "../../services/adminStatusService.js";

export async function renderAdminDashboardPage(container) {
  const routeMarker = container.dataset.route;
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Bàn làm việc giáo viên",
    title: "Tổng quan ngân hàng câu hỏi",
    description: "Quản lý và kiểm tra học liệu Lịch sử theo Chương trình GDPT 2018."
  }));
  const loading = document.createElement("p");
  loading.className = "admin-loading";
  loading.textContent = "Đang tổng hợp học liệu từ dữ liệu hiện có...";
  container.appendChild(loading);

  const snapshot = await getAdminDataSnapshot();
  if (container.dataset.route !== routeMarker) return;
  const metrics = getOverviewMetrics(snapshot.inventory, snapshot.grades);
  const validation = validateQuestionInventory(snapshot.inventory);
  loading.remove();
  const stats = document.createElement("section");
  stats.className = "admin-stats-grid";
  [
    { label: "Tổng số lớp", value: metrics.totalGrades, note: "Lớp 6 đến lớp 12", icon: "▦" },
    { label: "Tổng bài học", value: metrics.totalLessons, note: "Theo danh mục đã xác minh", icon: "▤" },
    { label: "Tổng câu hỏi", value: metrics.totalQuestions, note: "Đọc từ ngân hàng JSON", icon: "☷" },
    { label: "Đã xác minh", value: metrics.verifiedQuestions, note: "Câu hỏi được đánh dấu xác minh", icon: "✓", tone: "green" },
    { label: "Chưa xác minh", value: metrics.unverifiedQuestions, note: "Cần giáo viên kiểm tra", icon: "!", tone: "amber" },
    { label: "Bài chưa hoàn chỉnh", value: metrics.incompleteLessons, note: "Mục tiêu 20 câu, phân bổ 10/6/4", icon: "△", tone: "red" }
  ].forEach(item => stats.appendChild(renderAdminStatsCard(item)));
  container.appendChild(stats);

  const grid = document.createElement("div");
  grid.className = "admin-dashboard-grid admin-section-gap";
  const progressCard = document.createElement("section");
  progressCard.className = "admin-card";
  progressCard.innerHTML = `<div class="admin-card-heading"><div><h2>Tình trạng học liệu</h2><p>Tiến độ hoàn chỉnh của từng lớp theo dữ liệu đang có.</p></div>
    <button class="admin-button admin-button--secondary admin-button--small" type="button" data-route="/admin/curriculum">Xem chương trình</button></div>
    <div class="admin-card-body admin-grade-progress"></div>`;
  const progressList = progressCard.querySelector(".admin-grade-progress");
  snapshot.grades.forEach(grade => {
    const lessons = (grade.lessons || []).filter(lesson => lesson.verified);
    const completed = metrics.lessonProgress.filter(item =>
      item.grade === Number(grade.grade) && item.progress.complete
    ).length;
    const percent = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
    const row = document.createElement("div");
    row.className = "admin-grade-progress-row";
    row.innerHTML = `<div class="admin-grade-progress-label"><strong>Lớp ${grade.grade}</strong><span>${lessons.length ? `${completed}/${lessons.length} bài hoàn chỉnh` : "Chưa có danh mục bài học"}</span></div>
      <div class="admin-progress-track" role="progressbar" aria-label="Tiến độ lớp ${grade.grade}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>
      <button type="button" class="admin-button admin-button--ghost admin-button--small" data-grade="${grade.grade}">Chi tiết</button>`;
    progressList.appendChild(row);
  });
  const actionCard = document.createElement("section");
  actionCard.className = "admin-card";
  const saveStatus = getAdminStatus().save;
  const tasks = [
    ["Bài thiếu câu hỏi", validation.categories.find(item => item.id === "questionCount")?.warnings || 0, "Cần bổ sung để đạt mục tiêu 20 câu."],
    ["Câu hỏi thiếu nguồn", validation.categories.find(item => item.id === "source")?.warnings || 0, "Nguồn tham khảo được khuyến nghị."],
    ["Câu hỏi chưa xác minh", metrics.unverifiedQuestions, "Cần giáo viên kiểm tra nội dung."],
    ["Lỗi cấu trúc dữ liệu", validation.errors.length, "Sửa lỗi trước khi xuất bản."],
    ["Thay đổi chưa lưu", saveStatus === "dirty" ? 1 : 0, saveStatus === "dirty" ? "Có biểu mẫu đang thay đổi." : "Không có thay đổi đang chờ lưu."]
  ];
  actionCard.innerHTML = `<div class="admin-card-heading"><div><h2>Cần xử lý</h2><p>Những mục cần xem xét trước khi xuất bản.</p></div></div>
    <div class="admin-card-body admin-action-items">${tasks.map(([label, count, note]) => `
      <article class="admin-action-item"><div><strong>${escapeHtml(label)}</strong><small>${escapeHtml(note)}</small></div>
        <span>${count}</span><button type="button" class="admin-button admin-button--secondary admin-button--small" data-route="${label === "Thay đổi chưa lưu" ? "/admin/questions" : "/admin/validation"}">Xem chi tiết</button></article>`).join("")}</div>`;
  grid.append(progressCard, actionCard);
  container.appendChild(grid);
  progressCard.querySelectorAll("[data-grade]").forEach(button => {
    button.addEventListener("click", () => navigateAdmin(`/admin/lessons/${button.dataset.grade}`));
  });
  container.querySelectorAll("[data-route]").forEach(button => {
    button.addEventListener("click", () => navigateAdmin(button.dataset.route));
  });
}
