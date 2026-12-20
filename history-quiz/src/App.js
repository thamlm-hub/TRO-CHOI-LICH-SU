import { getAdminLocation, getPath, navigate, navigateAdmin } from "./router/index.js";
import { renderHeader } from "./components/Header/Header.js";
import { renderHome } from "./pages/Home/HomePage.js";
import { renderLessons } from "./pages/Lessons/LessonsPage.js";
import { renderQuiz } from "./pages/Quiz/QuizPage.js";
import { renderResult } from "./pages/Result/ResultPage.js";
import { renderNotFound } from "./pages/NotFound/NotFoundPage.js";
import { quizStore } from "./store/quizStore.js";
import { isAdminAuthenticated } from "./services/adminAuthService.js";
import { renderAdminLogin } from "./pages/AdminLogin/AdminLoginPage.js";
import { getSubjectsByGrade } from "./services/curriculumService.js";
import { getSubjectPath } from "./router/routes.js";
import { renderAdminPortal } from "./pages/AdminPortal/AdminPortal.js";
import { getAdminStatus, setSaveStatus } from "./services/adminStatusService.js";

export function renderApp() {
  const app = document.getElementById("app");
  const adminLocation = getAdminLocation();
  if (!adminLocation && /^\/admin(?:\/|$)/.test(window.location.pathname)) {
    navigateAdmin(window.location.pathname + window.location.search);
    return;
  }
  if (adminLocation) {
    document.body.classList.add("admin-mode");
    if (adminLocation.path === "/admin/login") {
      if (isAdminAuthenticated()) {
        navigateAdmin("/admin");
        return;
      }
      app.replaceChildren();
      renderAdminLogin(app);
      return;
    }
    if (!isAdminAuthenticated()) {
      navigateAdmin("/admin/login");
      return;
    }
    renderAdminPortal(app, adminLocation);
    return;
  }
  document.body.classList.remove("admin-mode");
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
    const parts = path.split("/").filter(Boolean);
    const grade = Number(parts[1]);
    if (!Number.isInteger(grade) || grade < 6 || grade > 12) {
      renderNotFound(page);
      return;
    }
    const subjects = getSubjectsByGrade(grade).map(item => item.slug);
    const subject = parts[2];
    if (parts.length === 2) {
      renderLessons(page, grade);
      return;
    }
    if (!subjects.includes(subject)) {
      renderNotFound(page);
      return;
    }
    if (parts.length === 3) {
      renderLessons(page, grade, subject);
      return;
    }
    const lessonMatch = parts.length === 4 ? /^bai-(\d+)$/.exec(parts[3]) : null;
    if (lessonMatch || (parts.length === 4 && parts[3] === "on-tap")) {
      const lessonText = lessonMatch ? lessonMatch[1] : "on-tap";
      const validScope = quizStore.scope &&
        quizStore.scope.grade === grade &&
        quizStore.scope.subject === subject &&
        quizStore.activeQuestions.length > 0 &&
        (lessonText === "on-tap" || quizStore.scope.lessons.includes(Number(lessonText)));
      if (!validScope) {
        navigate(getSubjectPath(grade, subject));
        return;
      }
      renderQuiz(page);
      return;
    }
    renderNotFound(page);
  } else if (path.startsWith("/quiz/")) {
    const [, , gradeText, lessonText] = path.split("/");
    const grade = Number(gradeText);
    const subject = quizStore.scope?.subject || "lich-su";
    const validScope = quizStore.scope &&
      quizStore.scope.grade === grade &&
      quizStore.scope.subject === subject &&
      quizStore.activeQuestions.length > 0 &&
      (lessonText === "range" || quizStore.scope.lessons.includes(Number(lessonText)));
    if (!Number.isInteger(grade) || grade < 6 || grade > 12 || !validScope) {
      navigate(grade >= 6 && grade <= 12 ? getSubjectPath(grade, subject) : "/");
      return;
    }
    renderQuiz(page);
  } else if (path === "/result") {
    if (!quizStore.activeQuestions.length || !quizStore.completed) {
      navigate("/");
      return;
    }
    else renderResult(page);
  } else renderNotFound(page);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

let lastKnownHash = window.location.hash;

window.addEventListener("popstate", renderApp);
window.addEventListener("hashchange", () => {
  if (getAdminStatus().save === "dirty") {
    const confirmed = window.confirm("Bạn có thay đổi chưa lưu. Rời trang sẽ làm mất các nội dung đang nhập. Tiếp tục?");
    if (!confirmed) {
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}${lastKnownHash}`
      );
      return;
    }
    setSaveStatus("saved");
  }
  lastKnownHash = window.location.hash;
  renderApp();
});
