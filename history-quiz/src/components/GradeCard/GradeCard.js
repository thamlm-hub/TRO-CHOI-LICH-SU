import "./GradeCard.css";
import { navigate } from "../../router/index.js";
import { getLessonsByGrade } from "../../services/curriculumService.js";

export function GradeCard(grade, icon, index) {
  const count = grade.questionCount || 0;
  const lessons = getLessonsByGrade(grade.grade).length;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "grade-card";
  button.style.animation = `slideUp .48s ease ${index * .05}s both`;
  button.setAttribute("aria-label", `Chọn lớp ${grade.grade}`);
  button.innerHTML = `
    <span class="grade-icon" aria-hidden="true">${icon}</span>
    <h2>LỚP ${grade.grade}</h2>
    <p class="textbook">${grade.textbook}</p>
    <div class="grade-stats"><span><strong>${lessons}</strong> bài</span><span><strong>${count}</strong> câu</span></div>
    <span class="btn btn-primary grade-action">KHÁM PHÁ</span>`;
  button.addEventListener("click", () => navigate(`/grade/${grade.grade}`));
  return button;
}
