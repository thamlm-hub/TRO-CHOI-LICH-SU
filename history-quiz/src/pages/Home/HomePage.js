import "./HomePage.css";
import { getGrades } from "../../services/curriculumService.js";
import { GradeCard } from "../../components/GradeCard/GradeCard.js";

const icons = ["🏺","⚔️","🏰","🌍","📜","🎓","🕊️"];

export function renderHome(container) {
  const section = document.createElement("section");
  section.innerHTML = `
    <div class="hero">
      <div class="history-mark" aria-hidden="true">🏛️</div>
      <p class="eyebrow">Trò chơi trắc nghiệm</p>
      <h1>HÀNH TRÌNH LỊCH SỬ</h1>
      <p class="tagline">Khám phá quá khứ – Chinh phục tri thức</p>
      <p class="description">Lựa chọn cấp học và lớp để khám phá kiến thức Lịch sử, Địa lý.</p>
    </div>
    <div class="grade-groups" aria-label="Chọn cấp học"></div>`;
  const groups = [
    { title: "TRUNG HỌC CƠ SỞ", grades: [6, 7, 8, 9] },
    { title: "TRUNG HỌC PHỔ THÔNG", grades: [10, 11, 12] }
  ];
  const gradeByNumber = new Map(getGrades().map(grade => [grade.grade, grade]));
  const groupRoot = section.querySelector(".grade-groups");
  groups.forEach(group => {
    const wrapper = document.createElement("section");
    wrapper.className = "grade-group";
    wrapper.innerHTML = `<h2>${group.title}</h2><div class="grade-grid" aria-label="${group.title}"></div>`;
    const grid = wrapper.querySelector(".grade-grid");
    group.grades.forEach((gradeNumber, index) => {
      const grade = gradeByNumber.get(gradeNumber);
      if (grade) grid.appendChild(GradeCard(grade, icons[gradeNumber - 6], index));
    });
    groupRoot.appendChild(wrapper);
  });
  container.appendChild(section);
}
