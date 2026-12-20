import "./QuizModal.css";
import { navigate } from "../../router/index.js";
import { getQuestionsByLesson, getQuestionsByRange } from "../../services/questionService.js";
import { shuffleItems, uniqueById } from "../../utils/shuffle.js";
import { resetQuiz } from "../../store/quizStore.js";

let trigger = null;

function mount(html) {
  trigger = document.activeElement;
  document.getElementById("modal-root").innerHTML = html;
  document.body.style.overflow = "hidden";
  const overlay = document.querySelector(".overlay");
  overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closeModal));
  overlay.addEventListener("mousedown", event => { if (event.target === overlay) closeModal(); });
  document.addEventListener("keydown", escapeHandler);
  overlay.querySelector("[data-close]")?.focus();
}

function escapeHandler(event) {
  if (event.key === "Escape") closeModal();
}

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = "";
  document.body.style.overflow = "";
  document.removeEventListener("keydown", escapeHandler);
  if (trigger) trigger.focus();
  trigger = null;
}

export function openQuizModal(grade, lesson) {
  const pool = uniqueById(getQuestionsByLesson(grade, lesson.lessonNumber));
  if (!pool.length) return;
  const choices = [5,10,"all"];
  mount(`
    <div class="overlay" role="presentation">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title">
        <div class="modal-head"><div><h2 id="lesson-modal-title">THIẾT LẬP BÀI LUYỆN TẬP</h2><p class="modal-meta">Lớp ${grade}<br>Bài ${lesson.lessonNumber}: ${lesson.title}<br>Tổng số câu: ${pool.length}</p></div><button class="icon-button" type="button" data-close aria-label="Đóng">×</button></div>
        <div class="choice-grid" role="radiogroup">
          ${choices.map(choice => {
            const count = choice === "all" ? pool.length : Number(choice);
            return `<button class="choice ${count === pool.length && choice !== 5 ? "active" : ""}" type="button" data-count="${choice}" ${count > pool.length ? "disabled" : ""}>${choice === "all" ? "TẤT CẢ" : `${count} CÂU`}</button>`;
          }).join("")}
        </div>
        <div class="modal-actions"><button class="btn btn-secondary" type="button" data-close>HỦY</button><button class="btn btn-primary" type="button" data-start>BẮT ĐẦU CHƠI</button></div>
      </section>
    </div>`);
  const root = document.getElementById("modal-root");
  let selected = pool.length;
  root.querySelectorAll("[data-count]").forEach(button => button.addEventListener("click", () => {
    root.querySelectorAll("[data-count]").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    selected = button.dataset.count === "all" ? pool.length : Number(button.dataset.count);
  }));
  root.querySelector("[data-start]").addEventListener("click", () => {
    const questions = shuffleItems(pool).slice(0, selected);
    resetQuiz(questions, { grade, lessons:[lesson.lessonNumber], label:`Bài ${lesson.lessonNumber}: ${lesson.title}` });
    closeModal(); navigate(`/quiz/${grade}/${lesson.lessonNumber}`);
  });
}

export function openRangeModal(grade, lessons) {
  mount(`
    <div class="overlay" role="presentation">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="range-modal-title">
        <div class="modal-head"><div><h2 id="range-modal-title">ÔN TẬP NHIỀU BÀI</h2><p class="modal-meta">Lớp ${grade}</p></div><button class="icon-button" type="button" data-close aria-label="Đóng">×</button></div>
        <div class="range-fields">
          <div><label for="range-start">Từ bài</label><select id="range-start">${lessons.map(item => `<option value="${item.lessonNumber}">Bài ${item.lessonNumber}</option>`).join("")}</select></div>
          <div><label for="range-end">Đến bài</label><select id="range-end">${lessons.map(item => `<option value="${item.lessonNumber}">Bài ${item.lessonNumber}</option>`).join("")}</select></div>
        </div>
        <div class="choice-grid range" id="range-counts">${[5,10,15,20].map(count => `<button class="choice" type="button" data-count="${count}">${count} CÂU</button>`).join("")}<button class="choice active" type="button" data-count="all">TẤT CẢ CÂU HỎI</button></div>
        <p id="range-availability" class="modal-meta"></p>
        <div class="modal-actions"><button class="btn btn-secondary" type="button" data-close>HỦY</button><button class="btn btn-primary" type="button" data-start disabled>BẮT ĐẦU CHƠI</button></div>
      </section>
    </div>`);
  const root = document.getElementById("modal-root");
  const start = root.querySelector("#range-start");
  const end = root.querySelector("#range-end");
  const startButton = root.querySelector("[data-start]");
  let selected = "all";
  const update = () => {
    if (Number(end.value) < Number(start.value)) end.value = start.value;
    const pool = uniqueById(getQuestionsByRange(grade, Number(start.value), Number(end.value)));
    root.querySelector("#range-availability").textContent = `Số câu hỏi hiện có: ${pool.length}`;
    root.querySelectorAll("[data-count]").forEach(button => {
      const count = button.dataset.count === "all" ? pool.length : Number(button.dataset.count);
      button.disabled = count > pool.length;
      button.classList.toggle("active", button.dataset.count === selected);
    });
    const chosen = selected === "all" ? pool.length : Number(selected);
    startButton.disabled = pool.length === 0 || chosen <= 0;
  };
  start.addEventListener("change", update);
  end.addEventListener("change", update);
  root.querySelectorAll("[data-count]").forEach(button => button.addEventListener("click", () => {
    if (button.disabled) return;
    selected = button.dataset.count;
    update();
  }));
  startButton.addEventListener("click", () => {
    const pool = uniqueById(getQuestionsByRange(grade, Number(start.value), Number(end.value)));
    const count = selected === "all" ? pool.length : Number(selected);
    if (!pool.length) return;
    const questions = shuffleItems(pool).slice(0, count);
    resetQuiz(questions, { grade, lessons:Array.from({length:Number(end.value)-Number(start.value)+1},(_,i)=>Number(start.value)+i), label:`Bài ${start.value}-${end.value}` });
    closeModal(); navigate(`/quiz/${grade}/range`);
  });
  update();
}
