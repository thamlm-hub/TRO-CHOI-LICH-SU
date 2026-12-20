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
      <p class="description">Lựa chọn lớp học để bắt đầu hành trình khám phá những sự kiện lịch sử thú vị.</p>
    </div>
    <div class="grade-grid" aria-label="Chọn lớp"></div>`;
  const grid = section.querySelector(".grade-grid");
  getGrades().forEach((grade, index) => grid.appendChild(GradeCard(grade, icons[index], index)));
  container.appendChild(section);
}
