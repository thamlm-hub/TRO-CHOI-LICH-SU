import "./AdminQuestionsPage.css";
import { getGrades, getGrade, getLessonsByGrade, getSubjectsByGrade, getSubjectLabel, updateLessonQuestionCount } from "../../services/curriculumService.js";
import { getQuestionInventory, getQuestionsForManagement, setLessonQuestions } from "../../services/questionService.js";
import { getDataDirectoryConnection, saveQuestionData } from "../../services/dataFileService.js";
import { getInventoryQuestions } from "../../services/adminDataService.js";
import { setSaveStatus } from "../../services/adminStatusService.js";
import { navigateAdmin } from "../../router/index.js";
import { renderAdminPageHeading } from "../../components/AdminPageHeading/AdminPageHeading.js";
import { renderAdminQuestionTable } from "../../components/AdminQuestionTable/AdminQuestionTable.js";
import { renderAdminQuestionEditor } from "../../components/AdminQuestionEditor/AdminQuestionEditor.js";
import { renderAdminQuestionDetails } from "../../components/AdminQuestionDetails/AdminQuestionDetails.js";
import { showAdminConfirm } from "../../components/AdminConfirmDialog/AdminConfirmDialog.js";
import { escapeHtml, subjectLabel } from "../../utils/adminUtils.js";

function listSubjects(grade) {
  if (grade !== "all") return getSubjectsByGrade(grade);
  const found = new Map();
  getGrades().forEach(item => getSubjectsByGrade(item.grade).forEach(subject => {
    found.set(subject.slug, subject);
  }));
  return [...found.values()];
}

function listLessons(grade, subject) {
  const grades = grade === "all" ? getGrades() : [getGrade(grade)].filter(Boolean);
  return grades.flatMap(item => getLessonsByGrade(item.grade, subject === "all" ? undefined : subject)
    .map(lesson => ({
      grade: Number(item.grade),
      subject: lesson.subject,
      lessonNumber: lesson.lessonNumber,
      title: lesson.title
    })));
}

function lessonFilterValue(lesson) {
  return `${lesson.grade}|${lesson.subject}|${lesson.lessonNumber}`;
}

function parseLessonFilter(value) {
  const [grade, subject, lessonNumber] = value.split("|");
  return { grade: Number(grade), subject, lessonNumber: Number(lessonNumber) };
}

export async function renderAdminQuestionsPage(container, route) {
  const routeMarker = container.dataset.route;
  const initialGrade = route.query.get("grade") || "all";
  const initialSubject = route.query.get("subject") || "all";
  const initialLesson = route.query.has("lesson")
    ? `${initialGrade}|${initialSubject}|${route.query.get("lesson")}`
    : "all";
  container.replaceChildren(renderAdminPageHeading({
    eyebrow: "Quản lý học liệu",
    title: "Ngân hàng câu hỏi",
    description: "Tìm, xem và cập nhật câu hỏi theo lớp, phân môn và bài học."
  }));
  const controls = document.createElement("section");
  controls.className = "admin-card admin-question-filters";
  controls.innerHTML = `
    <div class="admin-question-filter-grid">
      <label class="admin-form-field admin-question-search">Tìm câu hỏi
        <input class="admin-input" type="search" placeholder="Tìm theo nội dung hoặc mã câu hỏi" aria-label="Tìm câu hỏi" />
      </label>
      <label class="admin-form-field">Lớp học<select class="admin-select" data-filter="grade" aria-label="Lọc theo lớp"></select></label>
      <label class="admin-form-field">Phân môn<select class="admin-select" data-filter="subject" aria-label="Lọc theo phân môn"></select></label>
      <label class="admin-form-field">Bài học<select class="admin-select" data-filter="lesson" aria-label="Lọc theo bài học"></select></label>
      <label class="admin-form-field">Mức độ<select class="admin-select" data-filter="difficulty" aria-label="Lọc theo mức độ">
        <option value="all">Tất cả mức độ</option><option value="recognition">Nhận biết</option>
        <option value="understanding">Thông hiểu</option><option value="application">Vận dụng</option>
      </select></label>
      <label class="admin-form-field">Xác minh<select class="admin-select" data-filter="verification" aria-label="Lọc theo trạng thái xác minh">
        <option value="all">Tất cả trạng thái</option><option value="verified">Đã xác minh</option><option value="unverified">Chưa xác minh</option>
      </select></label>
    </div>
    <p class="admin-question-connection" role="status" aria-live="polite"></p>
    <div class="admin-question-toolbar"><span class="admin-question-count" aria-live="polite"></span>
      <div class="admin-inline-actions">
        <button type="button" class="admin-button admin-button--secondary" data-settings>Kết nối thư mục</button>
        <button type="button" class="admin-button" data-add disabled>+ Thêm câu hỏi</button>
      </div>
    </div>`;
  container.appendChild(controls);
  const listSection = document.createElement("section");
  listSection.className = "admin-card admin-section-gap";
  const table = document.createElement("div");
  const pagination = document.createElement("div");
  pagination.className = "admin-question-pagination";
  listSection.appendChild(table);
  listSection.appendChild(pagination);
  container.appendChild(listSection);

  const gradeSelect = controls.querySelector('[data-filter="grade"]');
  const subjectSelect = controls.querySelector('[data-filter="subject"]');
  const lessonSelect = controls.querySelector('[data-filter="lesson"]');
  const searchInput = controls.querySelector('input[type="search"]');
  const difficultySelect = controls.querySelector('[data-filter="difficulty"]');
  const verificationSelect = controls.querySelector('[data-filter="verification"]');
  gradeSelect.innerHTML = `<option value="all">Tất cả lớp</option>${getGrades().map(grade =>
    `<option value="${grade.grade}">Lớp ${grade.grade}</option>`).join("")}`;
  gradeSelect.value = [...gradeSelect.options].some(option => option.value === initialGrade) ? initialGrade : "all";
  difficultySelect.value = route.query.get("difficulty") || "all";
  verificationSelect.value = route.query.get("verified") === "false" ? "unverified" : "all";

  function syncSubjectAndLessons(preferredLesson = "all", preferredSubject = null) {
    const subjects = listSubjects(gradeSelect.value);
    subjectSelect.innerHTML = `<option value="all">Tất cả phân môn</option>${subjects.map(subject =>
      `<option value="${subject.slug}">${escapeHtml(subject.label)}</option>`).join("")}`;
    const subjectToSelect = preferredSubject ?? (
      subjects.some(subject => subject.slug === initialSubject) && gradeSelect.value === initialGrade
        ? initialSubject
        : "all"
    );
    subjectSelect.value = subjects.some(subject => subject.slug === subjectToSelect) ? subjectToSelect : "all";
    const lessons = listLessons(gradeSelect.value, subjectSelect.value);
    lessonSelect.innerHTML = `<option value="all">Tất cả bài học</option>${lessons.map(lesson =>
      `<option value="${lessonFilterValue(lesson)}">Lớp ${lesson.grade} · ${escapeHtml(subjectLabel(lesson.subject))} · Bài ${lesson.lessonNumber}: ${escapeHtml(lesson.title)}</option>`).join("")}`;
    lessonSelect.value = [...lessonSelect.options].some(option => option.value === preferredLesson)
      ? preferredLesson : "all";
  }
  syncSubjectAndLessons(initialLesson);

  let inventory = [];
  let records = [];
  let currentPage = 0;
  const pageSize = 25;
  let connection = { status: "disconnected", message: "Chưa kết nối thư mục dữ liệu. Có thể xem dữ liệu nhưng chưa thể chỉnh sửa." };
  const refreshInventory = async () => {
    inventory = await getQuestionInventory();
    records = getInventoryQuestions(inventory);
  };
  const connectionResult = await getDataDirectoryConnection();
  if (container.dataset.route !== routeMarker) return;
  connection = connectionResult;
  await refreshInventory();
  if (container.dataset.route !== routeMarker) return;
  controls.querySelector(".admin-question-connection").textContent =
    connection.status === "connected"
      ? "Đã kết nối thư mục nguồn. Bạn có thể thêm, sửa và xóa câu hỏi."
      : `${connection.message} Hãy kết nối thư mục trong Cấu hình thư mục.`;
  controls.querySelector("[data-settings]").addEventListener("click", () => navigateAdmin("/admin/settings/data"));

  const contextForSelectedLesson = () => {
    if (lessonSelect.value === "all") return null;
    const selected = parseLessonFilter(lessonSelect.value);
    const lesson = getLessonsByGrade(selected.grade, selected.subject)
      .find(item => item.lessonNumber === selected.lessonNumber);
    return lesson ? {
      ...selected,
      lessonTitle: lesson.title,
      subjectLabel: getSubjectLabel(selected.subject)
    } : null;
  };

  const matchesFilters = record => {
    const question = record.question || {};
    if (gradeSelect.value !== "all" && record.grade !== Number(gradeSelect.value)) return false;
    if (subjectSelect.value !== "all" && record.subject !== subjectSelect.value) return false;
    if (lessonSelect.value !== "all" && lessonFilterValue(record) !== lessonSelect.value) return false;
    if (difficultySelect.value !== "all" && question.difficulty !== difficultySelect.value) return false;
    if (verificationSelect.value === "verified" && question.verified !== true) return false;
    if (verificationSelect.value === "unverified" && question.verified === true) return false;
    const query = searchInput.value.trim().toLocaleLowerCase();
    if (query && !`${question.id || ""} ${question.question || ""}`.toLocaleLowerCase().includes(query)) return false;
    return true;
  };

  const drawTable = () => {
    const filtered = records.filter(matchesFilters);
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, pageCount - 1);
    const start = currentPage * pageSize;
    const pageRecords = filtered.slice(start, start + pageSize);
    controls.querySelector(".admin-question-count").textContent = filtered.length
      ? `Hiển thị ${start + 1}–${Math.min(start + pageSize, filtered.length)} / ${filtered.length} câu hỏi`
      : `Hiển thị 0 / ${records.length} câu hỏi`;
    const context = contextForSelectedLesson();
    controls.querySelector("[data-add]").disabled = connection.status !== "connected" || !context;
    controls.querySelector(".admin-question-connection").textContent =
      connection.status === "connected"
        ? context
          ? "Đã kết nối thư mục nguồn. Bạn có thể thêm, sửa và xóa câu hỏi."
          : "Đã kết nối thư mục nguồn. Chọn lớp, phân môn và bài học cụ thể để thêm câu hỏi."
        : `${connection.message} Hãy kết nối thư mục trong Cấu hình thư mục.`;
    renderAdminQuestionTable(table, pageRecords, {
      editable: connection.status === "connected",
      onView: record => renderAdminQuestionDetails(container, record),
      onEdit: record => openEditor(record),
      onDelete: record => deleteQuestion(record)
    });
    pagination.innerHTML = filtered.length > pageSize ? `
      <button type="button" class="admin-button admin-button--secondary admin-button--small" data-page="previous" ${currentPage === 0 ? "disabled" : ""}>Trang trước</button>
      <span>Trang ${currentPage + 1} / ${pageCount}</span>
      <button type="button" class="admin-button admin-button--secondary admin-button--small" data-page="next" ${currentPage >= pageCount - 1 ? "disabled" : ""}>Trang sau</button>` : "";
    pagination.querySelector('[data-page="previous"]')?.addEventListener("click", () => {
      currentPage -= 1;
      drawTable();
    });
    pagination.querySelector('[data-page="next"]')?.addEventListener("click", () => {
      currentPage += 1;
      drawTable();
    });
  };

  const openEditor = record => {
    if (connection.status !== "connected") {
      navigateAdmin("/admin/settings/data");
      return;
    }
    const context = record
      ? {
          grade: record.grade,
          subject: record.subject,
          lessonNumber: record.lessonNumber,
          lessonTitle: getLessonsByGrade(record.grade, record.subject)
            .find(item => item.lessonNumber === record.lessonNumber)?.title || "",
          subjectLabel: getSubjectLabel(record.subject)
        }
      : contextForSelectedLesson();
    if (!context) return;
    const difficultyCounts = records
      .filter(item => item.grade === context.grade &&
        item.subject === context.subject &&
        item.lessonNumber === context.lessonNumber)
      .reduce((counts, item) => {
        const difficulty = item.question?.difficulty;
        if (Object.prototype.hasOwnProperty.call(counts, difficulty)) counts[difficulty] += 1;
        return counts;
      }, { recognition: 0, understanding: 0, application: 0 });
    renderAdminQuestionEditor(container, {
      context,
      question: record?.question || null,
      difficultyCounts,
      onSave: async (candidate, { originalId }) => {
        const questions = await getQuestionsForManagement(context.grade, context.subject, context.lessonNumber);
        const duplicate = questions.some(item => item.id === candidate.id && item.id !== originalId);
        if (duplicate) throw new Error("Mã câu hỏi này đã tồn tại trong bài học.");
        const nextQuestions = [...questions];
        if (originalId) {
          const index = Number.isInteger(record?.index) && questions[record.index]?.id === originalId
            ? record.index : questions.findIndex(item => item.id === originalId);
          if (index < 0) throw new Error("Không tìm thấy câu hỏi cần cập nhật trong dữ liệu.");
          nextQuestions[index] = { ...questions[index], ...candidate };
        } else {
          nextQuestions.push(candidate);
        }
        await saveQuestionData({
          grade: context.grade,
          subject: context.subject,
          lessonNumber: context.lessonNumber,
          questions: nextQuestions
        });
        setLessonQuestions(context.grade, context.subject, context.lessonNumber, nextQuestions);
        updateLessonQuestionCount(context.grade, context.subject, context.lessonNumber, nextQuestions.length);
        await refreshInventory();
        drawTable();
        return true;
      }
    });
  };

  const deleteQuestion = async record => {
    if (connection.status !== "connected") return;
    const confirmed = await showAdminConfirm({
      title: "Xóa câu hỏi này?",
      message: `Câu hỏi ${record.question?.id || ""} sẽ bị xóa khỏi tệp JSON của bài học. Thao tác này không thể tự hoàn tác.`,
      confirmLabel: "Xóa câu hỏi",
      danger: true
    });
    if (!confirmed) return;
    try {
      setSaveStatus("saving");
      const questions = await getQuestionsForManagement(record.grade, record.subject, record.lessonNumber);
      const index = Number.isInteger(record.index) && questions[record.index]?.id === record.question?.id
        ? record.index : questions.findIndex(item => item.id === record.question?.id);
      if (index < 0) throw new Error("Không tìm thấy câu hỏi cần xóa trong dữ liệu.");
      questions.splice(index, 1);
      await saveQuestionData({
        grade: record.grade,
        subject: record.subject,
        lessonNumber: record.lessonNumber,
        questions
      });
      setLessonQuestions(record.grade, record.subject, record.lessonNumber, questions);
      updateLessonQuestionCount(record.grade, record.subject, record.lessonNumber, questions.length);
      await refreshInventory();
      drawTable();
    } catch (error) {
      setSaveStatus("error");
      controls.querySelector(".admin-question-connection").textContent =
        error.message || "Không thể xóa câu hỏi.";
    }
  };

  gradeSelect.addEventListener("change", () => {
    currentPage = 0;
    syncSubjectAndLessons();
    drawTable();
  });
  subjectSelect.addEventListener("change", () => {
    currentPage = 0;
    const selectedSubject = subjectSelect.value;
    syncSubjectAndLessons("all", selectedSubject);
    drawTable();
  });
  [lessonSelect, difficultySelect, verificationSelect].forEach(select =>
    select.addEventListener("change", () => {
      currentPage = 0;
      drawTable();
    })
  );
  searchInput.addEventListener("input", () => {
    currentPage = 0;
    drawTable();
  });
  controls.querySelector("[data-add]").addEventListener("click", () => openEditor(null));
  drawTable();
}
