import "./AdminLessonsPage.css";
import { getGrade, getLessonsByGrade, getSubjectsByGrade } from "../../services/curriculumService.js";
import { getAdminDataSnapshot, getLessonProgress, LESSON_QUESTION_TARGET } from "../../services/adminDataService.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminStatusBadge } from "../../components/AdminStatusBadge/AdminStatusBadge.js";
import { escapeHtml } from "../../utils/adminUtils.js";
import { navigateAdmin } from "../../router/index.js";

export async function renderAdminLessonsPage(container, route) {
  const match = route.path.match(/^\/admin\/lessons\/(\d+)$/);
  const gradeNumber = Number(match?.[1]);
  const grade = getGrade(gradeNumber);
  if (!grade) {
    container.innerHTML = `<section class="admin-card admin-empty-state">Không tìm thấy lớp học trong chương trình.</section>`;
    return;
  }
  const routeMarker = container.dataset.route;
  const subjects = getSubjectsByGrade(gradeNumber);
  const selectedSubject = route.query.get("subject") || "all";
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Chương trình học",
    title: `Quản lý bài học · Lớp ${gradeNumber}`,
    description: `${grade.textbook || "Danh sách bài học"} · Theo dõi số câu hỏi, xác minh và mức độ hoàn chỉnh.`
  }));
  const filterCard = document.createElement("section");
  filterCard.className = "admin-card admin-lesson-filter";
  filterCard.innerHTML = `<div class="admin-card-body">
    <label class="admin-form-field">Phân môn
      <select class="admin-select" aria-label="Lọc bài học theo phân môn">
        <option value="all">Tất cả phân môn</option>
        ${subjects.map(subject => `<option value="${subject.slug}">${escapeHtml(subject.label)}</option>`).join("")}
      </select>
    </label>
    <button type="button" class="admin-button admin-button--secondary" data-route="/admin/curriculum">Quay lại chương trình</button>
  </div>`;
  const subjectSelect = filterCard.querySelector("select");
  subjectSelect.value = subjects.some(item => item.slug === selectedSubject) ? selectedSubject : "all";
  container.appendChild(filterCard);
  const loading = document.createElement("p");
  loading.className = "admin-loading";
  loading.textContent = "Đang tải danh sách bài học...";
  container.appendChild(loading);
  const snapshot = await getAdminDataSnapshot();
  if (container.dataset.route !== routeMarker) return;
  loading.remove();
  const list = document.createElement("section");
  list.className = "admin-lesson-grid";
  container.appendChild(list);

  function drawLessons(subjectFilter) {
    const lessons = getLessonsByGrade(gradeNumber, subjectFilter === "all" ? undefined : subjectFilter);
    list.replaceChildren();
    if (!lessons.length) {
      list.innerHTML = `<div class="admin-card admin-empty-state">Chưa có danh sách bài học đã xác minh cho lớp này.</div>`;
      return;
    }
    lessons.forEach(lesson => {
      const progress = getLessonProgress(snapshot.inventory, gradeNumber, lesson);
      const status = renderAdminStatusBadge(progress.status);
      const percent = Math.min(100, Math.round((progress.total / LESSON_QUESTION_TARGET) * 100));
      const card = document.createElement("article");
      card.className = "admin-lesson-card";
      card.innerHTML = `
        <header><span class="admin-lesson-number">Bài ${lesson.lessonNumber}</span><span class="admin-lesson-subject">${escapeHtml(subjects.find(item => item.slug === lesson.subject)?.label || lesson.subject)}</span></header>
        <h2>${escapeHtml(lesson.title)}</h2>
        <div class="admin-lesson-counts"><div><strong>${progress.total}</strong><span>Câu hỏi hiện có</span></div>
          <div><strong>${progress.verified}</strong><span>Đã xác minh</span></div></div>
        <div class="admin-lesson-target"><div class="admin-progress-track" role="progressbar" aria-label="Số câu trong bài ${lesson.lessonNumber}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>
          <small>${progress.total}/${LESSON_QUESTION_TARGET} câu mục tiêu</small></div>
        <footer><span class="admin-lesson-status"></span><button type="button" class="admin-button admin-button--secondary admin-button--small" data-subject="${lesson.subject}" data-lesson="${lesson.lessonNumber}">Quản lý câu hỏi</button></footer>`;
      card.querySelector(".admin-lesson-status").replaceWith(status);
      list.appendChild(card);
    });
    list.querySelectorAll("[data-lesson]").forEach(button => {
      button.addEventListener("click", () => {
        const query = new URLSearchParams({
          grade: String(gradeNumber),
          subject: button.dataset.subject,
          lesson: button.dataset.lesson
        });
        navigateAdmin(`/admin/questions?${query.toString()}`);
      });
    });
  }

  drawLessons(subjectSelect.value);
  subjectSelect.addEventListener("change", () => drawLessons(subjectSelect.value));
  filterCard.querySelector("[data-route]").addEventListener("click", () => navigateAdmin("/admin/curriculum"));
}
