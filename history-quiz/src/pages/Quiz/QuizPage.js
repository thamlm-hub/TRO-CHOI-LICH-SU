import "./QuizPage.css";
import { quizStore } from "../../store/quizStore.js";
import { navigate } from "../../router/index.js";
import { ProgressBar } from "../../components/ProgressBar/ProgressBar.js";
import { QuestionCard } from "../../components/QuestionCard/QuestionCard.js";
import { getSubjectLabel } from "../../services/curriculumService.js";
import { getSubjectPath } from "../../router/routes.js";

export function renderQuiz(container) {
  const question = quizStore.activeQuestions[quizStore.currentIndex];
  const section = document.createElement("section");
  section.className = "quiz-card";
  section.innerHTML = `
    <div class="quiz-head"><div class="quiz-meta"><span class="pill">Câu ${quizStore.currentIndex + 1}/${quizStore.activeQuestions.length}</span><span class="pill">Lớp ${quizStore.scope.grade} • ${getSubjectLabel(quizStore.scope.subject)} • ${quizStore.scope.label}</span></div><span class="pill">Điểm: ${quizStore.score}</span></div>
    ${ProgressBar()}
    <div class="category">${question.category || getSubjectLabel(quizStore.scope.subject)}</div>
    <h2 class="question-text">${question.question}</h2>
    <div id="question-slot"></div>
    <div class="feedback" role="status" aria-live="polite"><div class="feedback-title"></div><p></p></div>
    <div class="next-row"><button class="btn btn-secondary" type="button" data-back>QUAY LẠI BÀI</button><button class="btn btn-primary" type="button" data-next hidden>${quizStore.currentIndex === quizStore.activeQuestions.length - 1 ? "XEM KẾT QUẢ" : "CÂU TIẾP THEO"}</button></div>`;
  const slot = section.querySelector("#question-slot");
  slot.appendChild(QuestionCard(question, (selectedIndex, selectedButton) => selectAnswer(section, selectedIndex, selectedButton)));
  section.querySelector("[data-back]").addEventListener("click", () => navigate(getSubjectPath(quizStore.scope.grade, quizStore.scope.subject)));
  section.querySelector("[data-next]").addEventListener("click", () => {
    if (!quizStore.answered) return;
    if (quizStore.currentIndex < quizStore.activeQuestions.length - 1) {
      quizStore.currentIndex += 1;
      quizStore.answered = false;
      const page = document.getElementById("page");
      page.replaceChildren();
      renderQuiz(page);
    } else {
      quizStore.completed = true;
      navigate("/result");
    }
  });
  updateProgress(section);
  container.appendChild(section);
}

function selectAnswer(section, selectedIndex, selectedButton) {
  if (quizStore.answered) return;
  quizStore.answered = true;
  const question = quizStore.activeQuestions[quizStore.currentIndex];
  const correct = selectedIndex === question.correctAnswer;
  section.querySelectorAll(".answer").forEach(button => {
    button.disabled = true;
    if (Number(button.dataset.originalIndex) === question.correctAnswer) button.classList.add("correct-reveal");
  });
  const feedback = section.querySelector(".feedback");
  if (correct) {
    selectedButton.classList.add("correct","correct-pulse");
    quizStore.score += 10;
    quizStore.correctCount += 1;
    feedback.className = "feedback show correct-feedback";
    feedback.querySelector(".feedback-title").textContent = "Chính xác! +10 điểm";
  } else {
    selectedButton.classList.add("wrong","shake");
    quizStore.wrongAnswers.push({
      question: question.question,
      selected: question.options[selectedIndex],
      correct: question.options[question.correctAnswer],
      explanation: question.explanation
    });
    feedback.className = "feedback show wrong-feedback";
    feedback.querySelector(".feedback-title").textContent = "Chưa chính xác";
  }
  feedback.querySelector("p").textContent = question.explanation;
  section.querySelector("[data-next]").hidden = false;
  section.querySelector(".quiz-head .pill:last-child").textContent = `Điểm: ${quizStore.score}`;
  updateProgress(section);
}

function updateProgress(section) {
  const count = quizStore.answered ? quizStore.currentIndex + 1 : quizStore.currentIndex;
  section.querySelector(".progress-bar").style.width = `${quizStore.activeQuestions.length ? count / quizStore.activeQuestions.length * 100 : 0}%`;
}
