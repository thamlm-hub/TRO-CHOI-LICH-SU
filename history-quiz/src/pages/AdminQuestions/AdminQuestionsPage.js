import "./AdminQuestionsPage.css";
import {
  getGrades,
  getGrade,
  getLessonsByGrade,
  getSubjectsByGrade,
  updateLessonQuestionCount
} from "../../services/curriculumService.js";
import {
  getQuestionsForManagement,
  setLessonQuestions,
  validateQuestionData
} from "../../services/questionService.js";
import { logoutAdmin } from "../../services/adminAuthService.js";
import { saveQuestionOverride } from "../../services/storageService.js";
import { navigate } from "../../router/index.js";

const fileHandles = new Map();
const difficulties = [
  ["recognition", "Nhận biết"],
  ["understanding", "Thông hiểu"],
  ["application", "Vận dụng"]
];

export function renderAdminQuestions(container) {
  const section = document.createElement("section");
  section.className = "admin-page";
  section.innerHTML = `
    <div class="admin-head">
      <div><p class="eyebrow">Khu vực quản trị</p><h1>Quản lý Câu hỏi</h1><p>Chọn lớp và bài học để thêm, chỉnh sửa hoặc xóa câu hỏi.</p></div>
      <div class="admin-actions"><button class="btn btn-secondary" type="button" data-home>TRANG CHỦ</button><button class="btn btn-secondary" type="button" data-logout>ĐĂNG XUẤT</button></div>
    </div>
    <div class="admin-toolbar">
      <label>Lớp học<select class="admin-select" id="admin-grade"></select></label>
      <label>Phân môn<select class="admin-select" id="admin-subject"></select></label>
      <label>Bài học<select class="admin-select" id="admin-lesson"></select></label>
      <button class="btn btn-primary" type="button" id="admin-reload">TẢI LẠI</button>
    </div>
    <div class="admin-note">
      Thay đổi được ghi trực tiếp vào tệp JSON đã chọn. Hãy chọn đúng file trong <code>src/data/questions/gradeN/{lich-su|dia-ly}/</code>.
      Nếu trình duyệt không hỗ trợ ghi file, ứng dụng sẽ tải JSON để bạn thay thế file trong thư mục phân môn tương ứng. Câu hỏi chưa đánh dấu xác minh sẽ không xuất hiện trong trò chơi.
    </div>
    <div class="admin-status" role="status" aria-live="polite">Chọn bài học để tải câu hỏi.</div>
    <div class="admin-question-list"></div>
    <form class="question-form admin-add-form" id="admin-add-form"></form>
    <div class="admin-footer-actions">
      <button class="btn btn-secondary" type="button" id="admin-discard">HỦY THAY ĐỔI</button>
      <button class="btn btn-primary" type="button" id="admin-save" disabled>LƯU JSON</button>
    </div>`;
  container.appendChild(section);

  const gradeSelect = section.querySelector("#admin-grade");
  const subjectSelect = section.querySelector("#admin-subject");
  const lessonSelect = section.querySelector("#admin-lesson");
  const list = section.querySelector(".admin-question-list");
  const addForm = section.querySelector("#admin-add-form");
  const status = section.querySelector(".admin-status");
  const saveButton = section.querySelector("#admin-save");
  let selectedQuestions = [];
  let baseline = "[]";
  let selectedGrade = 6;
  let selectedSubject = "lich-su";
  let selectedLesson = null;
  let loadToken = 0;

  gradeSelect.innerHTML = getGrades().map(grade =>
    `<option value="${grade.grade}">Lớp ${grade.grade} — ${escapeHtml(grade.textbook)}</option>`
  ).join("");

  const setStatus = (message, kind = "") => {
    status.textContent = message;
    status.dataset.kind = kind;
  };

  const currentFileName = () => `lop-${selectedGrade}-${selectedSubject}-bai-${selectedLesson}.json`;
  const hasChanges = () => JSON.stringify(selectedQuestions) !== baseline;
  const updateSaveButton = () => {
    saveButton.disabled = selectedLesson === null || !hasChanges();
  };

  function renderQuestions() {
    list.replaceChildren();
    if (!selectedQuestions.length) {
      list.innerHTML = '<div class="admin-empty">Bài này hiện chưa có câu hỏi. Bạn có thể thêm câu hỏi bên dưới.</div>';
      return;
    }
    selectedQuestions.forEach((question, index) => {
      list.appendChild(createQuestionForm(question, index));
    });
  }

  async function loadSelectedLesson() {
    const token = ++loadToken;
    selectedGrade = Number(gradeSelect.value);
    selectedLesson = lessonSelect.value ? Number(lessonSelect.value) : null;
    selectedQuestions = [];
    baseline = "[]";
    list.replaceChildren();
    renderAddForm(addForm);
    updateSaveButton();
    if (selectedLesson === null) {
      setStatus("Lớp này chưa có bài học đã xác minh để quản lý.");
      return;
    }
    setStatus(`Đang tải ${currentFileName()}...`);
    try {
      const loaded = await getQuestionsForManagement(selectedGrade, selectedSubject, selectedLesson);
      if (token !== loadToken || !section.isConnected) return;
      selectedQuestions = loaded;
      baseline = JSON.stringify(loaded);
      renderQuestions();
      const playable = loaded.filter(validateQuestionData).length;
      setStatus(`${loaded.length} câu trong file; ${playable} câu hợp lệ và đã xác minh, được dùng trong trò chơi.`, "success");
      updateSaveButton();
    } catch (error) {
      if (token !== loadToken) return;
      setStatus("Không đọc được file câu hỏi. Kiểm tra JSON rồi thử tải lại.", "error");
      console.error("Could not load question data for management:", error);
    }
  }

  section.addEventListener("submit", event => {
    const form = event.target.closest(".question-form");
    if (!form || !section.contains(form)) return;
    event.preventDefault();
    const mode = form.dataset.mode;
    const existingIndex = Number(form.dataset.index);
    const existing = mode === "edit" ? selectedQuestions[existingIndex] : null;
    const candidate = readQuestionForm(form, existing);
    if (mode === "add") candidate.id = generateQuestionId();
    const error = validateDraft(candidate);
    if (error) {
      setStatus(error, "error");
      return;
    }
    if (mode === "edit") selectedQuestions[existingIndex] = candidate;
    else selectedQuestions.push(candidate);
    renderQuestions();
    renderAddForm(addForm);
    updateSaveButton();
    setStatus("Đã cập nhật bản nháp. Nhấn “LƯU JSON” để ghi file.", "success");
  });

  section.addEventListener("click", event => {
    const deleteButton = event.target.closest("[data-delete]");
    if (!deleteButton) return;
    const index = Number(deleteButton.dataset.delete);
    const removed = selectedQuestions.splice(index, 1)[0];
    renderQuestions();
    updateSaveButton();
    setStatus(`Đã xóa “${removed?.id || "câu hỏi"}” khỏi bản nháp. Nhấn “LƯU JSON” để ghi file.`);
  });

  async function saveQuestions() {
    if (selectedLesson === null || !hasChanges()) return;
    const invalidIndex = selectedQuestions.findIndex(question => validateDraft(question));
    if (invalidIndex !== -1) {
      setStatus(`Câu ${invalidIndex + 1} chưa hợp lệ. Hoàn thiện đủ câu hỏi, 4 đáp án, giải thích và nguồn trước khi lưu.`, "error");
      return;
    }
    const fileName = currentFileName();
    const json = `${JSON.stringify(selectedQuestions, null, 2)}\n`;
    try {
      if (typeof window.showSaveFilePicker === "function" && window.isSecureContext) {
        let handle = fileHandles.get(fileName);
        if (!handle) {
          handle = await window.showSaveFilePicker({
            suggestedName: fileName,
            types: [{ description: "JSON", accept: { "application/json": [".json"] } }]
          });
          if (handle.name !== fileName) {
            setStatus(`Tên file phải là ${fileName}. Chưa lưu thay đổi.`, "error");
            return;
          }
          fileHandles.set(fileName, handle);
        }
        const writable = await handle.createWritable();
        await writable.write(json);
        await writable.close();
        setStatus(`Đã lưu ${fileName}. File nguồn đã được cập nhật.`, "success");
      } else {
        downloadJson(fileName, json);
        setStatus(`Đã tải ${fileName}. Chép file vào src/data/questions/grade${selectedGrade}/${selectedSubject}/ để cập nhật nguồn.`, "success");
      }

      setLessonQuestions(selectedGrade, selectedSubject, selectedLesson, selectedQuestions);
      saveQuestionOverride(selectedGrade, selectedSubject, selectedLesson, selectedQuestions);
      const verifiedCount = selectedQuestions.filter(validateQuestionData).length;
      updateLessonQuestionCount(selectedGrade, selectedSubject, selectedLesson, verifiedCount);
      selectedQuestions = selectedQuestions.map(question => ({ ...question }));
      baseline = JSON.stringify(selectedQuestions);
      updateSaveButton();
    } catch (error) {
      if (error.name === "AbortError") return;
      setStatus(`Không thể lưu JSON: ${error.message || "lỗi không xác định"}`, "error");
      console.error("Could not save question JSON:", error);
    }
  }

  async function discardChanges() {
    const token = ++loadToken;
    if (selectedLesson === null) return;
    setStatus(`Đang tải lại ${currentFileName()}...`);
    try {
      const fresh = await getQuestionsForManagement(selectedGrade, selectedSubject, selectedLesson);
      if (token !== loadToken) return;
      selectedQuestions = fresh;
      baseline = JSON.stringify(fresh);
      renderQuestions();
      updateSaveButton();
      setStatus("Đã hủy thay đổi chưa lưu.", "success");
    } catch (error) {
      setStatus("Không tải lại được file hiện tại.", "error");
      console.error("Could not discard question changes:", error);
    }
  }

  function updateLessonOptions() {
    selectedGrade = Number(gradeSelect.value);
    selectedSubject = subjectSelect.value;
    const lessons = getLessonsByGrade(selectedGrade, selectedSubject);
    lessonSelect.innerHTML = lessons.map(lesson =>
      `<option value="${lesson.lessonNumber}">Bài ${lesson.lessonNumber} — ${escapeHtml(lesson.title)}</option>`
    ).join("");
    lessonSelect.disabled = lessons.length === 0;
    if (!lessons.length) {
      selectedLesson = null;
      selectedQuestions = [];
      baseline = "[]";
      list.innerHTML = '<div class="admin-empty">Chưa có bài học đã xác minh cho lớp này.</div>';
      renderAddForm(addForm);
      updateSaveButton();
      setStatus("Thêm curriculum đã xác minh trước khi quản lý câu hỏi của lớp này.");
      return;
    }
    loadSelectedLesson();
  }

  function updateSubjectOptions() {
    selectedGrade = Number(gradeSelect.value);
    const subjects = getSubjectsByGrade(selectedGrade);
    subjectSelect.innerHTML = subjects.map(subject =>
      `<option value="${subject.slug}">${escapeHtml(subject.label)}</option>`
    ).join("");
    subjectSelect.disabled = subjects.length < 2;
    selectedSubject = subjects[0]?.slug || "";
    updateLessonOptions();
  }

  gradeSelect.addEventListener("change", updateSubjectOptions);
  subjectSelect.addEventListener("change", updateLessonOptions);
  lessonSelect.addEventListener("change", loadSelectedLesson);
  section.querySelector("#admin-reload").addEventListener("click", loadSelectedLesson);
  saveButton.addEventListener("click", saveQuestions);
  section.querySelector("#admin-discard").addEventListener("click", discardChanges);
  section.querySelector("[data-home]").addEventListener("click", () => navigate("/"));
  section.querySelector("[data-logout]").addEventListener("click", () => {
    logoutAdmin();
    navigate("/admin/login");
  });
  updateSubjectOptions();
}

function questionFormMarkup(question, title, mode) {
  const options = question?.options || ["", "", "", ""];
  return `
    <h3 class="question-main">${title}</h3>
    ${question ? `<input type="hidden" name="id" value="${escapeAttribute(question.id)}">` : ""}
    <label class="question-main">Nội dung câu hỏi<textarea name="question" required>${escapeHtml(question?.question || "")}</textarea></label>
    <div class="option-grid">
      ${options.map((option, index) => `<label><span>${String.fromCharCode(65 + index)}</span><input name="option${index}" value="${escapeAttribute(option)}" placeholder="Nội dung đáp án ${String.fromCharCode(65 + index)}" required></label>`).join("")}
    </div>
    <label>Đáp án đúng<select name="correctAnswer">${options.map((_, index) => `<option value="${index}" ${question?.correctAnswer === index ? "selected" : ""}>${String.fromCharCode(65 + index)}</option>`).join("")}</select></label>
    <label>Độ khó<select name="difficulty">${difficulties.map(([value, label]) => `<option value="${value}" ${question?.difficulty === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label class="question-explanation">Giải thích<textarea name="explanation" required>${escapeHtml(question?.explanation || "")}</textarea></label>
    <label class="question-source">Nguồn kiểm chứng<input name="source" value="${escapeAttribute(question?.source || "")}" placeholder="Tên tài liệu, trang hoặc đường dẫn nguồn" required></label>
    <div class="question-form-actions">
      <label class="verified-toggle"><input type="checkbox" name="verified" ${question?.verified ? "checked" : ""}><span>Đã xác minh</span></label>
      <div>
        ${mode === "edit" ? '<button class="btn btn-secondary btn-danger" type="button" data-delete>XÓA</button>' : ""}
        <button class="btn btn-secondary" type="submit">${mode === "edit" ? "CẬP NHẬT BẢN NHÁP" : "THÊM VÀO DANH SÁCH"}</button>
      </div>
    </div>`;
}

function createQuestionForm(question, index) {
  const form = document.createElement("form");
  form.className = "question-form";
  form.dataset.index = String(index);
  form.dataset.mode = "edit";
  form.innerHTML = questionFormMarkup(question, `CÂU ${index + 1} · ${escapeHtml(question.id || "Chưa có ID")}`, "edit");
  form.querySelector("[data-delete]").dataset.delete = String(index);
  return form;
}

function renderAddForm(form) {
  form.innerHTML = questionFormMarkup(null, "THÊM CÂU HỎI MỚI", "add");
  form.dataset.mode = "add";
}

function readQuestionForm(form, existing) {
  const data = new FormData(form);
  const grade = Number(document.getElementById("admin-grade").value);
  const lesson = Number(document.getElementById("admin-lesson").value);
  return {
    id: existing?.id || "",
    grade,
    subject: document.getElementById("admin-subject").value,
    lessonId: lesson,
    textbook: "KNTT",
    edition: getGrade(grade).edition,
    difficulty: data.get("difficulty"),
    question: String(data.get("question") || "").trim(),
    options: [0,1,2,3].map(index => String(data.get(`option${index}`) || "").trim()),
    correctAnswer: Number(data.get("correctAnswer")),
    explanation: String(data.get("explanation") || "").trim(),
    source: String(data.get("source") || "").trim(),
    verified: data.get("verified") === "on"
  };
}

function validateDraft(question) {
  if (!question.question || question.options.some(option => !option) ||
      !question.explanation || !question.source) return "Điền đầy đủ nội dung, bốn đáp án, giải thích và nguồn.";
  if (!["recognition", "understanding", "application"].includes(question.difficulty)) return "Chọn độ khó hợp lệ.";
  if (!Number.isInteger(question.correctAnswer) || question.correctAnswer < 0 || question.correctAnswer > 3) return "Chọn một đáp án đúng.";
  if (!question.id || !Number.isInteger(question.grade) || !Number.isInteger(question.lessonId) ||
      !["lich-su", "dia-ly"].includes(question.subject)) return "Thiếu ID hoặc phạm vi lớp/bài/phân môn.";
  return "";
}

function generateQuestionId() {
  const grade = Number(document.getElementById("admin-grade").value);
  const subject = document.getElementById("admin-subject").value;
  const lesson = Number(document.getElementById("admin-lesson").value);
  const subjectCode = subject === "lich-su" ? "LS" : "DL";
  const prefix = `HIS-${grade}-${subjectCode}-${String(lesson).padStart(3, "0")}-`;
  const used = new Set(selectedIds());
  let sequence = 1;
  while (used.has(`${prefix}${String(sequence).padStart(3, "0")}`)) sequence += 1;
  return `${prefix}${String(sequence).padStart(3, "0")}`;
}

function selectedIds() {
  return Array.from(document.querySelectorAll(".admin-question-list [name=id]")).map(input => input.value);
}

function downloadJson(fileName, json) {
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
