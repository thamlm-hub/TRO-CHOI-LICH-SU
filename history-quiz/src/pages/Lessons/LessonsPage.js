import "./LessonsPage.css";
import { getGrade, getLessonsByGrade } from "../../services/curriculumService.js";
import { getQuestionsByLesson } from "../../services/questionService.js";
import { LessonCard } from "../../components/LessonCard/LessonCard.js";
import { openQuizModal, openRangeModal } from "../../components/QuizModal/QuizModal.js";
import { navigate } from "../../router/index.js";

export function renderLessons(container, gradeNumber) {
  const grade = getGrade(gradeNumber);
  if (!grade) {
    navigate("/404");
    return;
  }
  const lessons = getLessonsByGrade(gradeNumber);
  const section = document.createElement("section");
  section.innerHTML = `
    <div class="page-head">
      <div><div class="breadcrumb"><button type="button" data-home>Trang chủ</button> &gt; Lớp ${gradeNumber}</div><h1>LỊCH SỬ LỚP ${gradeNumber}</h1><p>${grade.series} • ${grade.textbook}</p></div>
      <div class="lesson-toolbar"><button class="btn btn-secondary" type="button" data-home>TRANG CHỦ</button>${lessons.length ? '<button class="btn btn-primary" type="button" data-range>ÔN TẬP NHIỀU BÀI</button>' : ""}</div>
    </div>`;
  if (!lessons.length) {
    section.insertAdjacentHTML("beforeend", `<div class="empty-state"><strong>Dữ liệu bài học chưa được xác minh</strong><p>Danh mục bài thuộc phân môn Lịch sử của <b>${grade.textbook}</b> chưa được đối chiếu hoàn tất. Trang này không tạo mục lục giả và chưa kích hoạt câu hỏi.</p></div>`);
  } else {
    const grid = document.createElement("div");
    grid.className = "lesson-grid";
    lessons.forEach(lesson => {
      const count = getQuestionsByLesson(gradeNumber, lesson.lessonNumber).length;
      grid.appendChild(LessonCard(lesson, gradeNumber, count, (grade, selected) => openQuizModal(grade, selected)));
    });
    section.appendChild(grid);
  }
  section.querySelectorAll("[data-home]").forEach(button => button.addEventListener("click", () => navigate("/")));
  section.querySelector("[data-range]")?.addEventListener("click", () => openRangeModal(gradeNumber, lessons));
  container.appendChild(section);
}
