import { getPath, navigate } from "./router/index.js";
import { renderHeader } from "./components/Header/Header.js";
import { renderHome } from "./pages/Home/HomePage.js";
import { renderLessons } from "./pages/Lessons/LessonsPage.js";
import { renderQuiz } from "./pages/Quiz/QuizPage.js";
import { renderResult } from "./pages/Result/ResultPage.js";
import { renderNotFound } from "./pages/NotFound/NotFoundPage.js";
import { quizStore } from "./store/quizStore.js";

export function renderApp() {
  const app = document.getElementById("app");
  app.innerHTML = "";
  app.insertAdjacentHTML("beforeend", '<div id="modal-root"></div>');
  renderHeader(app);
  const page = document.createElement("main");
  page.id = "page";
  page.className = "app";
  app.appendChild(page);
  const path = getPath();
  if (path === "/" || path === "/home") renderHome(page);
  else if (path.startsWith("/grade/")) {
    const grade = Number(path.split("/")[2]);
    if (!Number.isInteger(grade) || grade < 6 || grade > 12) renderNotFound(page);
    else renderLessons(page, grade);
  } else if (path.startsWith("/quiz/")) {
    const [, , gradeText, lessonText] = path.split("/");
    const grade = Number(gradeText);
    const validScope = quizStore.scope &&
      quizStore.scope.grade === grade &&
      quizStore.activeQuestions.length > 0 &&
      (lessonText === "range" || quizStore.scope.lessons.includes(Number(lessonText)));
    if (!Number.isInteger(grade) || grade < 6 || grade > 12 || !validScope) {
      navigate(grade >= 6 && grade <= 12 ? "/grade/" + grade : "/");
    } else renderQuiz(page);
  } else if (path === "/result") {
    if (!quizStore.activeQuestions.length || !quizStore.completed) navigate("/");
    else renderResult(page);
  } else renderNotFound(page);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("popstate", renderApp);
