import { getGrades, getLessonsByGrade } from "./curriculumService.js";
import {
  DIFFICULTY_TARGETS,
  getInventoryQuestions,
  LESSON_QUESTION_TARGET
} from "./adminDataService.js";
import { validateQuestionData } from "./questionService.js";

const CATEGORY_LABELS = {
  structure: "Cấu trúc JSON",
  duplicate: "ID trùng",
  grade: "Lớp không hợp lệ",
  lesson: "Bài học không tồn tại",
  options: "Thiếu phương án",
  answer: "Thiếu đáp án",
  explanation: "Thiếu giải thích",
  source: "Thiếu nguồn",
  verification: "Chưa xác minh",
  questionCount: "Số câu chưa đạt mục tiêu 20/bài",
  difficulty: "Phân bổ mức độ chưa đạt"
};

export function validateQuestionInventory(inventory) {
  const issues = [];
  const addIssue = (severity, category, message, context = {}) => {
    issues.push({ severity, category, message, ...context });
  };

  inventory.forEach(file => {
    file.errors.forEach(message => addIssue("error", "structure", message, {
      filePath: file.filePath,
      grade: file.grade,
      subject: file.subject,
      lessonNumber: file.lessonNumber
    }));
  });

  const records = getInventoryQuestions(inventory);
  const idLocations = new Map();
  records.forEach(record => {
    const question = record.question;
    if (typeof question?.id === "string" && question.id.trim()) {
      const location = idLocations.get(question.id) || [];
      location.push(record);
      idLocations.set(question.id, location);
    }

    const context = {
      filePath: record.filePath,
      grade: record.grade,
      subject: record.subject,
      lessonNumber: record.lessonNumber,
      questionId: question?.id
    };
    if (!question || typeof question !== "object" || Array.isArray(question)) {
      addIssue("error", "structure", "Mục dữ liệu câu hỏi không đúng cấu trúc.", context);
      return;
    }
    if (!Number.isInteger(record.grade) || record.grade < 6 || record.grade > 12 ||
        question.grade !== record.grade) {
      addIssue("error", "grade", "Lớp trong câu hỏi không khớp với vị trí tệp.", context);
    }
    if (!getLessonsByGrade(record.grade, record.subject).some(
      lesson => lesson.lessonNumber === record.lessonNumber
    )) {
      addIssue("error", "lesson", "Bài học không có trong chương trình đã xác minh.", context);
    }
    if (!Array.isArray(question.options) || question.options.length !== 4 ||
        question.options.some(option => typeof option !== "string" || !option.trim())) {
      addIssue("error", "options", "Câu hỏi cần có đủ bốn phương án.", context);
    }
    if (!Number.isInteger(question.correctAnswer) ||
        question.correctAnswer < 0 || question.correctAnswer > 3) {
      addIssue("error", "answer", "Vui lòng kiểm tra đáp án đúng.", context);
    }
    if (typeof question.explanation !== "string" || !question.explanation.trim()) {
      addIssue("error", "explanation", "Câu hỏi chưa có phần giải thích.", context);
    }
    if (question.source === undefined || !String(question.source).trim()) {
      addIssue("warning", "source", "Câu hỏi chưa có nguồn tham khảo.", context);
    }
    if (typeof question.verified !== "boolean") {
      addIssue("error", "structure", "Trạng thái xác minh của câu hỏi không hợp lệ.", context);
    } else if (question.verified !== true) {
      addIssue("warning", "verification", "Câu hỏi chưa được xác minh.", context);
    }
    if (!validateQuestionData({ ...question, verified: true })) {
      const hasSpecificError = issues.some(issue =>
        issue.severity === "error" &&
        issue.questionId === question.id &&
        issue.filePath === record.filePath
      );
      if (!hasSpecificError) {
        addIssue("error", "structure", "Câu hỏi chưa đủ thông tin bắt buộc.", context);
      }
    }
  });

  idLocations.forEach((locations, id) => {
    if (locations.length < 2) return;
    locations.forEach(record => addIssue("error", "duplicate", `ID “${id}” đang được sử dụng nhiều lần.`, {
      filePath: record.filePath,
      grade: record.grade,
      subject: record.subject,
      lessonNumber: record.lessonNumber,
      questionId: id
    }));
  });

  getGrades().forEach(grade => {
    (grade.lessons || []).filter(lesson => lesson.verified).forEach(lesson => {
      const questions = records
        .filter(record => record.grade === Number(grade.grade) &&
          record.subject === lesson.subject &&
          record.lessonNumber === lesson.lessonNumber)
        .map(record => record.question);
      if (questions.length !== LESSON_QUESTION_TARGET) {
        addIssue("warning", "questionCount",
          `Bài ${lesson.lessonNumber} hiện có ${questions.length}/${LESSON_QUESTION_TARGET} câu mục tiêu.`,
          { grade: Number(grade.grade), subject: lesson.subject, lessonNumber: lesson.lessonNumber }
        );
      }
      const counts = questions.reduce((result, question) => {
        if (question && Object.prototype.hasOwnProperty.call(result, question.difficulty)) {
          result[question.difficulty] += 1;
        }
        return result;
      }, { recognition: 0, understanding: 0, application: 0 });
      if (!Object.entries(DIFFICULTY_TARGETS).every(([difficulty, target]) =>
        counts[difficulty] === target
      )) {
        addIssue("warning", "difficulty",
          `Phân bổ hiện tại: ${counts.recognition} nhận biết, ${counts.understanding} thông hiểu, ${counts.application} vận dụng.`,
          { grade: Number(grade.grade), subject: lesson.subject, lessonNumber: lesson.lessonNumber }
        );
      }
    });
  });

  return {
    issues,
    categories: Object.entries(CATEGORY_LABELS).map(([id, label]) => ({
      id,
      label,
      errors: issues.filter(issue => issue.category === id && issue.severity === "error").length,
      warnings: issues.filter(issue => issue.category === id && issue.severity === "warning").length
    })),
    errors: issues.filter(issue => issue.severity === "error"),
    warnings: issues.filter(issue => issue.severity === "warning"),
    success: issues.length === 0
  };
}
