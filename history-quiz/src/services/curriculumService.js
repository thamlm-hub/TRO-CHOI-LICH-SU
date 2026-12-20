import curriculum from "../data/curriculum.json";

const subjectLabels = {
  "lich-su": "Lịch sử",
  "dia-ly": "Địa lý"
};

export function getGrades() {
  return Object.values(curriculum);
}

export function getGrade(grade) {
  return curriculum[String(grade)] || null;
}

export function getSubjectsByGrade(grade) {
  return (getGrade(grade)?.subjects || [])
    .filter(subject => subjectLabels[subject])
    .map(slug => ({ slug, label: subjectLabels[slug] }));
}

export function getSubjectLabel(subject) {
  return subjectLabels[subject] || "";
}

export function getLessonsByGrade(grade, subject) {
  return getGrade(grade)?.lessons
    ?.filter(lesson => lesson.verified && (!subject || lesson.subject === subject))
    .slice() || [];
}

export function updateLessonQuestionCount(grade, subject, lessonNumber, count) {
  const gradeData = getGrade(grade);
  const lesson = gradeData?.lessons?.find(item =>
    item.subject === subject && item.lessonNumber === Number(lessonNumber)
  );
  if (!lesson) return;
  lesson.questionCount = count;
  gradeData.questionCount = gradeData.lessons.reduce(
    (total, item) => total + (item.questionCount || 0),
    0
  );
  if (!gradeData.questionCounts) gradeData.questionCounts = {};
  gradeData.questionCounts[subject] = gradeData.lessons
    .filter(item => item.subject === subject)
    .reduce((total, item) => total + (item.questionCount || 0), 0);
}
