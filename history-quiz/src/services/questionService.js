import grade6 from "../data/questions/grade6.json";
import grade7 from "../data/questions/grade7.json";
import grade8 from "../data/questions/grade8.json";
import grade9 from "../data/questions/grade9.json";
import grade10 from "../data/questions/grade10.json";
import grade11 from "../data/questions/grade11.json";
import grade12 from "../data/questions/grade12.json";

const bank = {6:grade6,7:grade7,8:grade8,9:grade9,10:grade10,11:grade11,12:grade12};

export function getVerifiedQuestions(grade) {
  return (grade ? bank[Number(grade)] : Object.values(bank).flat()).filter(validateQuestionData);
}

export function getQuestionsByLesson(grade, lesson) {
  return getVerifiedQuestions(grade).filter(question => question.grade === Number(grade) && getLessonNumber(question) === Number(lesson));
}

export function getQuestionsByRange(grade, start, end) {
  return getVerifiedQuestions(grade).filter(question =>
    question.grade === Number(grade) &&
    getLessonNumber(question) >= Number(start) &&
    getLessonNumber(question) <= Number(end)
  );
}

export function getLessonNumber(question) {
  if (Number.isInteger(question.lessonId)) return question.lessonId;
  return Number.isInteger(question.lesson) ? question.lesson : null;
}

export function validateQuestionData(question) {
  return Boolean(
    question &&
    typeof question.id === "string" &&
    Number.isInteger(question.grade) &&
    typeof question.question === "string" &&
    typeof question.explanation === "string" &&
    typeof question.source === "string" &&
    question.verified === true &&
    question.textbook === "KNTT" &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    Number.isInteger(question.correctAnswer) &&
    question.correctAnswer >= 0 &&
    question.correctAnswer < 4 &&
    getLessonNumber(question) !== null
  );
}

export function getQuestionsByGrade(grade) {
  return getVerifiedQuestions(grade);
}

export function getRandomQuestions(items, count) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(0, count === "all" ? copy.length : Number(count)));
}
