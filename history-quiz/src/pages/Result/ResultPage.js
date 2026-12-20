import "./ResultPage.css";
import { quizStore, resetQuiz } from "../../store/quizStore.js";
import { navigate } from "../../router/index.js";
import { getResultTitle } from "../../utils/score.js";
import { shuffleItems } from "../../utils/shuffle.js";
import { saveResult } from "../../services/storageService.js";
import { getSubjectLabel } from "../../services/curriculumService.js";
import { getLessonQuizPath, getRangeQuizPath, getSubjectPath } from "../../router/routes.js";

export function renderResult(container) {
  const total = quizStore.activeQuestions.length;
  const wrong = total - quizStore.correctCount;
  const accuracy = total ? quizStore.correctCount / total * 100 : 0;
  const title = getResultTitle(accuracy);
  const key = `history:result:${quizStore.scope.grade}:${quizStore.scope.subject}:${[...quizStore.scope.lessons].sort((a,b)=>a-b).join("-")}`;
  saveResult(key, { score:quizStore.score, accuracy, total, updatedAt:Date.now() });
  const section = document.createElement("section");
  section.className = "result-card";
  section.innerHTML = `
    <div class="result-head"><div class="trophy" aria-hidden="true">${title.icon}</div><h2 class="result-title">${title.title}</h2><p class="result-comment">Lớp ${quizStore.scope.grade} • ${getSubjectLabel(quizStore.scope.subject)} • ${quizStore.scope.label}</p></div>
    <div class="stats"><div class="stat"><strong>${quizStore.score}</strong><span>Tổng điểm</span></div><div class="stat"><strong>${quizStore.correctCount}</strong><span>Câu đúng</span></div><div class="stat"><strong>${wrong}</strong><span>Câu sai</span></div><div class="stat"><strong>${Math.round(accuracy)}%</strong><span>Tỷ lệ đúng</span></div></div>
    <div class="wrong-list"><h3>Câu trả lời cần xem lại</h3><div class="wrong-items">${quizStore.wrongAnswers.length ? quizStore.wrongAnswers.map((item,index)=>`<div class="wrong-item"><strong>${index+1}. ${item.question}</strong><div>Bạn chọn: ${item.selected} • Đáp án đúng: ${item.correct}</div><div>${item.explanation}</div></div>`).join("") : '<div class="no-wrong">Xuất sắc! Bạn không trả lời sai câu nào.</div>'}</div></div>
    <div class="result-actions"><button class="btn btn-primary" type="button" data-restart>CHƠI LẠI</button><button class="btn btn-secondary" type="button" data-lessons>DANH SÁCH BÀI</button><button class="btn btn-secondary" type="button" data-home>TRANG CHỦ</button></div>`;
  section.querySelector("[data-restart]").addEventListener("click", () => {
    const questions = shuffleItems(quizStore.activeQuestions);
    resetQuiz(questions, quizStore.scope);
    navigate(quizStore.scope.lessons.length === 1
      ? getLessonQuizPath(quizStore.scope.grade, quizStore.scope.subject, quizStore.scope.lessons[0])
      : getRangeQuizPath(quizStore.scope.grade, quizStore.scope.subject));
  });
  section.querySelector("[data-lessons]").addEventListener("click", () => navigate(getSubjectPath(quizStore.scope.grade, quizStore.scope.subject)));
  section.querySelector("[data-home]").addEventListener("click", () => navigate("/"));
  container.appendChild(section);
  createConfetti();
}

function createConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#2563eb","#f59e0b","#22c55e","#ef4444","#f8fafc"];
  const fragment = document.createDocumentFragment();
  for (let i=0;i<38;i+=1) {
    const piece=document.createElement("div");
    piece.className="confetti";
    piece.style.left=`${Math.random()*100}vw`;
    piece.style.background=colors[i%colors.length];
    piece.style.setProperty("--drift",`${Math.random()*160-80}px`);
    piece.style.setProperty("--duration",`${2.2+Math.random()*1.8}s`);
    piece.style.animationDelay=`${Math.random()*.5}s`;
    fragment.appendChild(piece);
  }
  document.body.appendChild(fragment);
  setTimeout(() => document.querySelectorAll(".confetti").forEach(piece=>piece.remove()),5000);
}
