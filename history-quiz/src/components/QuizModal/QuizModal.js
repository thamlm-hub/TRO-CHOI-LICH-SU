import "./QuizModal.css";
import { navigate } from "../../router/index.js";
import { getQuestionsByLesson, getQuestionsByRange } from "../../services/questionService.js";
import { getSubjectLabel } from "../../services/curriculumService.js";
import { shuffleItems, uniqueById } from "../../utils/shuffle.js";
import { resetQuiz } from "../../store/quizStore.js";
import { getLessonQuizPath, getRangeQuizPath } from "../../router/routes.js";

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

export async function openQuizModal(grade, subject, lesson) {
  const pool = uniqueById(await getQuestionsByLesson(grade, subject, lesson.lessonNumber));
  if (!pool.length) return;
  const choices = [5,10,"all"];
  let selectedChoice = pool.length >= 10 ? "10" : "all";
  mount(`
    <div class="overlay" role="presentation">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title">
        <div class="modal-head"><div><h2 id="lesson-modal-title">THIẾT LẬP BÀI LUYỆN TẬP</h2><p class="modal-meta">Lớp ${grade} · ${getSubjectLabel(subject)}<br>Bài ${lesson.lessonNumber}: ${lesson.title}<br>Tổng số câu: ${pool.length}</p></div><button class="icon-button" type="button" data-close aria-label="Đóng">×</button></div>
        <div class="choice-grid" role="radiogroup">
          ${choices.map(choice => {
            const count = choice === "all" ? pool.length : Number(choice);
            return `<button class="choice ${String(choice) === selectedChoice ? "active" : ""}" type="button" data-count="${choice}" ${count > pool.length ? "disabled" : ""}>${choice === "all" ? "TẤT CẢ" : `${count} CÂU`}</button>`;
          }).join("")}
        </div>
        <div class="modal-actions"><button class="btn btn-secondary" type="button" data-close>HỦY</button><button class="btn btn-primary" type="button" data-start>BẮT ĐẦU CHƠI</button></div>
      </section>
    </div>`);
  const root = document.getElementById("modal-root");
  root.querySelectorAll("[data-count]").forEach(button => button.addEventListener("click", () => {
    root.querySelectorAll("[data-count]").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    selectedChoice = button.dataset.count;
  }));
  root.querySelector("[data-start]").addEventListener("click", () => {
    const selected = selectedChoice === "all" ? pool.length : Number(selectedChoice);
    const questions = shuffleItems(pool).slice(0, selected);
    resetQuiz(questions, { grade, subject, lessons:[lesson.lessonNumber], label:`Bài ${lesson.lessonNumber}: ${lesson.title}` }, selected);
    closeModal(); navigate(getLessonQuizPath(grade, subject, lesson.lessonNumber));
  });
}

export function openRangeModal(grade, subject, lessons) {
  mount(`
    <div class="overlay" role="presentation">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="range-modal-title">
        <div class="modal-head"><div><h2 id="range-modal-title">ÔN TẬP NHIỀU BÀI</h2><p class="modal-meta">Lớp ${grade} · ${getSubjectLabel(subject)}</p></div><button class="icon-button" type="button" data-close aria-label="Đóng">×</button></div>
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
  let updateId = 0;
  const update = async () => {
    const currentUpdate = ++updateId;
    if (Number(end.value) < Number(start.value)) end.value = start.value;
    startButton.disabled = true;
    let pool;
    try {
      pool = uniqueById(await getQuestionsByRange(grade, subject, Number(start.value), Number(end.value)));
    } catch (error) {
      if (currentUpdate === updateId) {
        root.querySelector("#range-availability").textContent = "Không tải được dữ liệu câu hỏi của phạm vi này.";
        console.error("Failed to load questions for selected range:", error);
      }
      return;
    }
    if (currentUpdate !== updateId || !root.querySelector(".modal")) return;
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
    startRangeQuiz();
  });
  async function startRangeQuiz() {
    let pool;
    try {
      pool = uniqueById(await getQuestionsByRange(grade, subject, Number(start.value), Number(end.value)));
    } catch (error) {
      root.querySelector("#range-availability").textContent = "Không tải được dữ liệu câu hỏi của phạm vi này.";
      console.error("Failed to start range quiz:", error);
      return;
    }
    const count = selected === "all" ? pool.length : Number(selected);
    if (!pool.length || count <= 0) return;
    const questions = shuffleItems(pool).slice(0, count);
    const first = Number(start.value);
    const last = Number(end.value);
    const scopedLessons = lessons
      .filter(lesson => lesson.lessonNumber >= first && lesson.lessonNumber <= last)
      .map(lesson => lesson.lessonNumber);
    resetQuiz(questions, { grade, subject, lessons:scopedLessons, label:`${getSubjectLabel(subject)} · Bài ${first}-${last}` }, count);
    closeModal(); navigate(getRangeQuizPath(grade, subject));
  }
  update();
}
