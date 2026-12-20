export const routes = {
  home: "/",
  grade: "/grade/:grade",
  subject: "/grade/:grade/:subject",
  quiz: "/grade/:grade/:subject/bai-:lesson",
  rangeQuiz: "/grade/:grade/:subject/on-tap",
  result: "/result",
  notFound: "*"
};

export function getSubjectPath(grade, subject) {
  return `/grade/${grade}/${subject}`;
}

export function getLessonQuizPath(grade, subject, lesson) {
  return `${getSubjectPath(grade, subject)}/bai-${lesson}`;
}

export function getRangeQuizPath(grade, subject) {
  return `${getSubjectPath(grade, subject)}/on-tap`;
}
