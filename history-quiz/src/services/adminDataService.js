import { getGrades, getLessonsByGrade, getSubjectLabel } from "./curriculumService.js";
import { getQuestionInventory, validateQuestionData } from "./questionService.js";

export const LESSON_QUESTION_TARGET = 20;
export const DIFFICULTY_TARGETS = Object.freeze({
  recognition: 10,
  understanding: 6,
  application: 4
});

export async function getAdminDataSnapshot() {
  const [inventory, grades] = await Promise.all([
    getQuestionInventory(),
    Promise.resolve(getGrades())
  ]);
  return { inventory, grades };
}

export function getInventoryQuestions(inventory) {
  return inventory.flatMap(file => file.questions.map(({ question, index }) => ({
    question,
    index,
    filePath: file.filePath,
    grade: file.grade,
    subject: file.subject,
    lessonNumber: file.lessonNumber,
    fileErrors: file.errors
  })));
}

export function getLessonQuestionRecords(inventory, grade, subject, lessonNumber) {
  return getInventoryQuestions(inventory).filter(record =>
    record.grade === Number(grade) &&
    record.subject === subject &&
    record.lessonNumber === Number(lessonNumber)
  );
}

export function getLessonProgress(inventory, grade, lesson, subject = lesson.subject) {
  const records = getLessonQuestionRecords(inventory, grade, subject, lesson.lessonNumber);
  const questions = records.map(record => record.question);
  const difficultyCounts = questions.reduce((counts, question) => {
    if (question && Object.prototype.hasOwnProperty.call(counts, question.difficulty)) {
      counts[question.difficulty] += 1;
    }
    return counts;
  }, { recognition: 0, understanding: 0, application: 0 });
  const allValidAndVerified = questions.length > 0 && questions.every(question =>
    validateQuestionData(question) &&
    question.grade === Number(grade) &&
    question.subject === subject &&
    question.lessonId === Number(lesson.lessonNumber)
  );
  const targetDistributionMet = Object.entries(DIFFICULTY_TARGETS).every(
    ([difficulty, target]) => difficultyCounts[difficulty] === target
  );
  const complete = questions.length === LESSON_QUESTION_TARGET &&
    allValidAndVerified &&
    targetDistributionMet;

  let status = "drafting";
  if (questions.length === 0) status = "empty";
  else if (complete) status = "complete";
  else if (questions.length >= LESSON_QUESTION_TARGET) status = "verification";

  return {
    total: questions.length,
    verified: records.filter(record =>
      validateQuestionData(record.question) &&
      record.question.grade === Number(grade) &&
      record.question.subject === subject &&
      record.question.lessonId === Number(lesson.lessonNumber)
    ).length,
    difficultyCounts,
    complete,
    status,
    subjectLabel: getSubjectLabel(subject),
    records
  };
}

export function getOverviewMetrics(inventory, grades) {
  const records = getInventoryQuestions(inventory);
  const verifiedQuestions = records.filter(record =>
    validateQuestionData(record.question) &&
    record.question.grade === record.grade &&
    record.question.subject === record.subject &&
    record.question.lessonId === record.lessonNumber
  ).length;
  const lessons = grades.flatMap(grade =>
    (grade.lessons || [])
      .filter(lesson => lesson.verified)
      .map(lesson => ({
        grade: Number(grade.grade),
        lesson,
        progress: getLessonProgress(inventory, grade.grade, lesson)
      }))
  );
  return {
    totalGrades: grades.length,
    totalLessons: lessons.length,
    totalQuestions: records.length,
    verifiedQuestions,
    unverifiedQuestions: records.length - verifiedQuestions,
    incompleteLessons: lessons.filter(item => !item.progress.complete).length,
    fileErrors: inventory.reduce((total, file) => total + file.errors.length, 0),
    lessonProgress: lessons
  };
}

export function getAllCurriculumLessons(grade, subject) {
  return getLessonsByGrade(grade, subject);
}
