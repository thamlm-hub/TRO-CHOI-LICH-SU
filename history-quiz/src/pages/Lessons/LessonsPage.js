import "./LessonsPage.css";
import { getGrade, getLessonsByGrade, getSubjectsByGrade, getSubjectLabel } from "../../services/curriculumService.js";
import { LessonCard } from "../../components/LessonCard/LessonCard.js";
import { openQuizModal, openRangeModal } from "../../components/QuizModal/QuizModal.js";
import { navigate } from "../../router/index.js";
import { getSubjectPath } from "../../router/routes.js";

export function renderLessons(container, gradeNumber, subject = null) {
  const grade = getGrade(gradeNumber);
  if (!grade) return;
  const subjects = getSubjectsByGrade(gradeNumber);
  if (!subject && subjects.length === 1) subject = subjects[0].slug;
  const section = document.createElement("section");
  if (!subject) {
    section.innerHTML = `
      <div class="page-head">
        <div><div class="breadcrumb"><button type="button" data-home>Trang chủ</button> &gt; Lớp ${gradeNumber}</div><h1>CHỌN PHÂN MÔN · LỚP ${gradeNumber}</h1><p>${grade.series} • ${grade.textbook}</p></div>
        <div class="lesson-toolbar"><button class="btn btn-secondary" type="button" data-home>TRANG CHỦ</button></div>
      </div>
      <div class="subject-grid"></div>`;
    const subjectGrid = section.querySelector(".subject-grid");
    subjects.forEach(item => {
      const lessons = getLessonsByGrade(gradeNumber, item.slug);
      const questionCount = grade.questionCounts?.[item.slug] || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "subject-card";
      card.innerHTML = `<span class="subject-icon" aria-hidden="true">${item.slug === "lich-su" ? "🏛️" : "🌍"}</span><strong>${item.label.toLocaleUpperCase("vi-VN")}</strong><span>${lessons.length} bài · ${questionCount} câu hỏi</span><em>KHÁM PHÁ</em>`;
      card.addEventListener("click", () => navigate(getSubjectPath(gradeNumber, item.slug)));
      subjectGrid.appendChild(card);
    });
    section.querySelector("[data-home]").addEventListener("click", () => navigate("/"));
    container.appendChild(section);
    return;
  }

  const subjectLabel = getSubjectLabel(subject);
  const lessons = getLessonsByGrade(gradeNumber, subject);
  section.innerHTML = `
    <div class="page-head">
      <div><div class="breadcrumb"><button type="button" data-home>Trang chủ</button> &gt; <button type="button" data-grade>Lớp ${gradeNumber}</button> &gt; ${subjectLabel}</div><h1>${subjectLabel.toLocaleUpperCase("vi-VN")} LỚP ${gradeNumber}</h1><p>${grade.series} • ${grade.textbook}</p></div>
      <div class="lesson-toolbar"><button class="btn btn-secondary" type="button" data-home>TRANG CHỦ</button>${lessons.length ? '<button class="btn btn-primary" type="button" data-range>ÔN TẬP NHIỀU BÀI</button>' : ""}</div>
    </div>`;
  if (!lessons.length) {
    section.insertAdjacentHTML("beforeend", `<div class="empty-state"><strong>Chưa có dữ liệu bài học ${subjectLabel}</strong><p>Danh mục bài thuộc phân môn ${subjectLabel} của <b>${grade.textbook}</b> chưa được đối chiếu hoàn tất. Trang này không tạo mục lục giả và chưa kích hoạt câu hỏi.</p></div>`);
  }
  section.querySelectorAll("[data-home]").forEach(button => button.addEventListener("click", () => navigate("/")));
  section.querySelector("[data-grade]")?.addEventListener("click", () => navigate(`/grade/${gradeNumber}`));
  section.querySelector("[data-range]")?.addEventListener("click", () => openRangeModal(gradeNumber, subject, lessons));
  container.appendChild(section);

  if (!lessons.length) return;
  const grid = document.createElement("div");
  grid.className = "lesson-grid";
  lessons.forEach(lesson => {
    const count = lesson.questionCount || 0;
    grid.appendChild(LessonCard(lesson, gradeNumber, count, (gradeValue, selected) =>
      openQuizModal(gradeValue, subject, selected).catch(error => {
        console.error("Failed to open lesson quiz:", error);
      })
    ));
  });
  section.appendChild(grid);
}
