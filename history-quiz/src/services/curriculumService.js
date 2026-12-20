import curriculum from "../data/curriculum.json";

export function getGrades() {
  return Object.values(curriculum);
}

export function getGrade(grade) {
  return curriculum[String(grade)] || null;
}

export function getLessonsByGrade(grade) {
  return getGrade(grade)?.lessons?.slice() || [];
}
