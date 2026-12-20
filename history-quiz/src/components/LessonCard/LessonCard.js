import "./LessonCard.css";

export function LessonCard(lesson, grade, questionCount, onOpen) {
  const article = document.createElement("article");
  const canPlay = questionCount > 0;
  article.className = "lesson-card";
  article.innerHTML = `
    <span class="lesson-number">Bài ${lesson.lessonNumber}</span>
    <h3>${lesson.title}</h3>
    <div class="lesson-status">${questionCount} câu hỏi đã xác minh</div>
    <button class="btn ${canPlay ? "btn-primary" : "btn-secondary"}" type="button" ${canPlay ? "" : "disabled"}>
      ${canPlay ? "LUYỆN TẬP" : "CHƯA CÓ CÂU HỎI"}
    </button>`;
  if (canPlay) article.querySelector("button").addEventListener("click", event => onOpen(grade, lesson, event.currentTarget));
  return article;
}
