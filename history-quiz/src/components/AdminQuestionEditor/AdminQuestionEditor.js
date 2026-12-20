import "./AdminQuestionEditor.css";
import { getGrade } from "../../services/curriculumService.js";
import { DIFFICULTY_TARGETS } from "../../services/adminDataService.js";
import { setSaveStatus } from "../../services/adminStatusService.js";
import { escapeHtml } from "../../utils/adminUtils.js";
import { renderAdminQuestionPreview } from "../AdminQuestionPreview/AdminQuestionPreview.js";
import { showAdminConfirm } from "../AdminConfirmDialog/AdminConfirmDialog.js";

const difficultyOptions = [
  ["recognition", "Nhận biết"],
  ["understanding", "Thông hiểu"],
  ["application", "Vận dụng"]
];

function createQuestionId(grade, lesson) {
  return `q-${grade}-${lesson}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function renderAdminQuestionEditor(container, { context, question, difficultyCounts = {}, onSave, onClose }) {
  const gradeData = getGrade(context.grade);
  let editingQuestion = question
    ? { ...question, options: Array.isArray(question.options) ? [...question.options] : [] }
    : null;
  const baselineCounts = { ...DIFFICULTY_TARGETS };
  Object.keys(baselineCounts).forEach(key => { baselineCounts[key] = Number(difficultyCounts[key]) || 0; });
  if (editingQuestion && Object.prototype.hasOwnProperty.call(baselineCounts, editingQuestion.difficulty)) {
    baselineCounts[editingQuestion.difficulty] = Math.max(0, baselineCounts[editingQuestion.difficulty] - 1);
  }
  const newQuestion = () => ({
    id: createQuestionId(context.grade, context.lessonNumber),
    grade: Number(context.grade),
    subject: context.subject,
    lessonId: Number(context.lessonNumber),
    textbook: "KNTT",
    edition: gradeData.edition,
    difficulty: "recognition",
    question: "",
    options: ["", "", "", ""],
    correctAnswer: null,
    explanation: "",
    source: "",
    verified: false
  });
  let currentQuestion = editingQuestion || newQuestion();
  let submitted = false;
  const previousFocus = document.activeElement;
  const overlay = document.createElement("div");
  let editorObserver = null;
  overlay.className = "admin-editor-overlay";
  overlay.innerHTML = `
    <section class="admin-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-editor-title">
      <header class="admin-editor-header">
        <div><p class="admin-eyebrow">Ngân hàng câu hỏi</p><h2 id="admin-editor-title">${editingQuestion ? "Cập nhật câu hỏi" : "Tạo câu hỏi mới"}</h2></div>
        <button type="button" class="admin-editor-close" aria-label="Đóng cửa sổ chỉnh sửa">×</button>
      </header>
      <form class="admin-editor-form" novalidate>
        <div class="admin-editor-content">
          <div class="admin-editor-sections">
            <section class="admin-editor-section">
              <h3><span>1</span> Thông tin bài học</h3>
              <div class="admin-editor-meta">
                <label class="admin-form-field">Lớp học<input value="Lớp ${context.grade}" disabled /></label>
                <label class="admin-form-field">Phân môn<input value="${escapeHtml(context.subjectLabel)}" disabled /></label>
                <label class="admin-form-field">Bài học<input value="Bài ${context.lessonNumber} · ${escapeHtml(context.lessonTitle)}" disabled /></label>
                <label class="admin-form-field">Mã câu hỏi<input name="id" value="${escapeHtml(currentQuestion.id)}" readonly /></label>
                <label class="admin-form-field admin-editor-difficulty">Mức độ nhận thức
                  <select name="difficulty">${difficultyOptions.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select>
                </label>
              </div>
              <div class="admin-difficulty-balance" aria-live="polite"></div>
            </section>
            <section class="admin-editor-section">
              <h3><span>2</span> Nội dung câu hỏi</h3>
              <label class="admin-form-field">Nội dung câu hỏi
                <textarea name="question" rows="4" aria-describedby="admin-question-error" placeholder="Nhập câu hỏi rõ ràng, phù hợp với mục tiêu bài học." required></textarea>
                <small class="admin-error-text" id="admin-question-error" data-error="question"></small>
              </label>
              <fieldset class="admin-option-fieldset" aria-describedby="admin-options-error admin-answer-error">
                <legend>Phương án trả lời <span>Chọn đáp án đúng bằng nút tròn.</span></legend>
                <div class="admin-option-list">
                  ${[0, 1, 2, 3].map(index => `
                    <label class="admin-option-input">
                      <input type="radio" name="correctAnswer" value="${index}" aria-label="Chọn phương án ${String.fromCharCode(65 + index)} là đáp án đúng" />
                      <span class="admin-option-letter">${String.fromCharCode(65 + index)}</span>
                      <input name="option${index}" aria-describedby="admin-options-error" aria-label="Nội dung phương án ${String.fromCharCode(65 + index)}" placeholder="Nhập phương án ${String.fromCharCode(65 + index)}" required />
                    </label>`).join("")}
                </div>
                <small class="admin-error-text" id="admin-options-error" data-error="options"></small>
                <small class="admin-error-text" id="admin-answer-error" data-error="correctAnswer"></small>
              </fieldset>
            </section>
            <section class="admin-editor-section">
              <h3><span>3</span> Giải thích và nguồn</h3>
              <label class="admin-form-field">Giải thích đáp án
                <textarea name="explanation" rows="3" aria-describedby="admin-explanation-error" placeholder="Giải thích ngắn gọn vì sao đáp án được chọn là chính xác." required></textarea>
                <small class="admin-error-text" id="admin-explanation-error" data-error="explanation"></small>
              </label>
              <label class="admin-form-field">Nguồn tham khảo <span class="admin-optional">Không bắt buộc</span>
                <input name="source" placeholder="Ví dụ: SGK Lịch sử và Địa lí 6, trang ..." />
              </label>
              <label class="admin-verified-check"><input name="verified" type="checkbox" /> Nội dung đã được giáo viên kiểm chứng</label>
            </section>
          </div>
          <section class="admin-editor-preview-section">
            <h3><span>4</span> Xem trước</h3>
            <div class="admin-editor-preview"></div>
          </section>
        </div>
        <p class="admin-editor-feedback" role="alert" aria-live="polite"></p>
        <footer class="admin-editor-actions">
          <button type="button" class="admin-button admin-button--secondary admin-editor-cancel">Hủy</button>
          <button type="submit" class="admin-button admin-button--secondary" name="submitAction" value="add">Lưu và thêm câu tiếp</button>
          <button type="submit" class="admin-button" name="submitAction" value="save">Lưu câu hỏi</button>
        </footer>
      </form>
    </section>`;
  container.appendChild(overlay);
  const form = overlay.querySelector("form");
  const title = overlay.querySelector("#admin-editor-title");
  const previewContainer = overlay.querySelector(".admin-editor-preview");
  let initialSignature = "";

  function writeQuestionToForm(value) {
    form.elements.id.value = value.id;
    form.elements.difficulty.value = value.difficulty;
    form.elements.question.value = value.question || "";
    form.elements.explanation.value = value.explanation || "";
    form.elements.source.value = value.source || "";
    form.elements.verified.checked = value.verified === true;
    [0, 1, 2, 3].forEach(index => {
      form.elements[`option${index}`].value = value.options?.[index] || "";
    });
    const answer = form.querySelector(`input[name="correctAnswer"][value="${value.correctAnswer}"]`);
    if (answer) answer.checked = true;
    initialSignature = JSON.stringify(readFormValue());
    updatePreview();
  }

  function readFormValue() {
    return {
      ...currentQuestion,
      id: form.elements.id.value.trim(),
      difficulty: form.elements.difficulty.value,
      question: form.elements.question.value.trim(),
      options: [0, 1, 2, 3].map(index => form.elements[`option${index}`].value.trim()),
      correctAnswer: Number(form.querySelector('input[name="correctAnswer"]:checked')?.value),
      explanation: form.elements.explanation.value.trim(),
      source: form.elements.source.value.trim(),
      verified: form.elements.verified.checked
    };
  }

  function updatePreview() {
    previewContainer.replaceChildren(renderAdminQuestionPreview(readFormValue()));
    updateDifficultyBalance();
  }

  function updateDifficultyBalance() {
    const counts = { ...baselineCounts };
    const selected = form.elements.difficulty.value;
    if (Object.prototype.hasOwnProperty.call(counts, selected)) counts[selected] += 1;
    const balance = overlay.querySelector(".admin-difficulty-balance");
    balance.innerHTML = `${difficultyOptions.map(([key, label]) => {
      const target = DIFFICULTY_TARGETS[key];
      const count = counts[key];
      return `<span class="${count > target ? "is-over" : ""}"><strong>${label}</strong><b>${count}/${target}</b></span>`;
    }).join("")}<small>${Object.keys(counts).some(key => counts[key] > DIFFICULTY_TARGETS[key])
      ? "Đã vượt số lượng mục tiêu ở một mức độ. Không có câu hỏi nào bị tự động xóa."
      : "Mục tiêu phân bổ: 10 nhận biết · 6 thông hiểu · 4 vận dụng."}</small>`;
  }

  function setFieldError(name, message) {
    const error = form.querySelector(`[data-error="${name}"]`);
    if (error) error.textContent = message;
    if (name === "question" || name === "explanation") {
      form.elements[name].setAttribute("aria-invalid", message ? "true" : "false");
    }
    if (name === "options") {
      [0, 1, 2, 3].forEach(index => {
        form.elements[`option${index}`].setAttribute(
          "aria-invalid",
          message && !form.elements[`option${index}`].value.trim() ? "true" : "false"
        );
      });
    }
    if (name === "correctAnswer") {
      form.querySelectorAll('input[name="correctAnswer"]').forEach(radio => {
        radio.setAttribute("aria-invalid", message ? "true" : "false");
      });
    }
  }

  function validateForm(candidate) {
    const errors = {
      question: candidate.question ? "" : "Vui lòng nhập nội dung câu hỏi.",
      options: candidate.options.every(Boolean) ? "" : "Vui lòng nhập đủ bốn phương án.",
      correctAnswer: Number.isInteger(candidate.correctAnswer) &&
        candidate.correctAnswer >= 0 && candidate.correctAnswer < 4
        ? "" : "Vui lòng chọn đáp án đúng.",
      explanation: candidate.explanation ? "" : "Vui lòng nhập phần giải thích."
    };
    Object.entries(errors).forEach(([name, message]) => setFieldError(name, message));
    return Object.values(errors).every(message => !message);
  }

  async function closeEditor(force = false) {
    const changed = JSON.stringify(readFormValue()) !== initialSignature;
    if (!force && changed) {
      const confirmed = await showAdminConfirm({
        title: "Hủy thay đổi?",
        message: "Các nội dung chưa lưu trong biểu mẫu này sẽ bị mất.",
        confirmLabel: "Hủy thay đổi",
        danger: true
      });
      if (!confirmed) return;
    }
    window.removeEventListener("beforeunload", beforeUnload);
    if (editorObserver) editorObserver.disconnect();
    overlay.remove();
    if (!force) setSaveStatus("saved");
    if (previousFocus?.isConnected) previousFocus.focus();
    if (typeof onClose === "function") onClose();
  }

  overlay.querySelector(".admin-editor-close").addEventListener("click", () => closeEditor());
  overlay.querySelector(".admin-editor-cancel").addEventListener("click", () => closeEditor());
  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeEditor();
  });
  form.addEventListener("input", () => {
    setSaveStatus("dirty");
    if (submitted) validateForm(readFormValue());
    updatePreview();
  });
  form.addEventListener("change", () => {
    setSaveStatus("dirty");
    updatePreview();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    submitted = true;
    const candidate = readFormValue();
    if (!validateForm(candidate)) {
      overlay.querySelector(".admin-editor-feedback").textContent = "Câu hỏi chưa đủ thông tin bắt buộc.";
      (form.querySelector('[aria-invalid="true"]') || form.elements.question).focus();
      return;
    }
    const addAnother = event.submitter?.value === "add";
    const buttons = [...form.querySelectorAll("button")];
    buttons.forEach(button => { button.disabled = true; });
    overlay.querySelector(".admin-editor-feedback").textContent = "Đang lưu câu hỏi...";
    setSaveStatus("saving");
    try {
      const saved = await onSave(candidate, {
        originalId: editingQuestion?.id || null,
        addAnother
      });
      if (saved === false) return;
      if (addAnother) {
        editingQuestion = null;
        currentQuestion = newQuestion();
        writeQuestionToForm(currentQuestion);
        title.textContent = "Tạo câu hỏi mới";
        overlay.querySelector(".admin-editor-feedback").textContent = "Đã lưu. Bạn có thể nhập câu tiếp theo.";
        setSaveStatus("saved-machine");
      } else {
        await closeEditor(true);
      }
    } catch (error) {
      setSaveStatus("error");
      overlay.querySelector(".admin-editor-feedback").textContent =
        error?.message || "Không thể lưu câu hỏi. Vui lòng kiểm tra kết nối thư mục dữ liệu.";
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  });
  overlay.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      form.requestSubmit(form.querySelector('button[value="save"]'));
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeEditor();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...overlay.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  const beforeUnload = event => {
    if (JSON.stringify(readFormValue()) === initialSignature) return;
    event.preventDefault();
    event.returnValue = "";
  };
  window.addEventListener("beforeunload", beforeUnload);
  editorObserver = new MutationObserver(() => {
    if (!overlay.isConnected) {
      window.removeEventListener("beforeunload", beforeUnload);
      editorObserver.disconnect();
    }
  });
  editorObserver.observe(container, { childList: true, subtree: true });

  writeQuestionToForm(currentQuestion);
  overlay.querySelector(".admin-editor-close").focus();
}
