export function validateQuestion(question) {
  return Boolean(
    question &&
    question.id &&
    Number.isInteger(question.correctAnswer) &&
    question.correctAnswer >= 0 &&
    question.correctAnswer < 4 &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    question.verified === true &&
    question.textbook === "KNTT"
  );
}
