import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = path.join(projectRoot, "src", "data");
const questionsRoot = path.join(dataRoot, "questions");
const curriculumPath = path.join(dataRoot, "curriculum.json");
const curriculum = JSON.parse(readFileSync(curriculumPath, "utf8"));
const dataHash = createHash("sha256");

for (let grade = 6; grade <= 12; grade += 1) {
  const gradeData = curriculum[String(grade)];
  const gradeQuestionsPath = path.join(questionsRoot, `grade${grade}`);
  const lessons = gradeData?.lessons || [];
  lessons.forEach(lesson => {
    lesson.questionCount = 0;
  });
  const questionCounts = Object.fromEntries((gradeData?.subjects || []).map(subject => [subject, 0]));

  if (!existsSync(gradeQuestionsPath)) {
    if (gradeData) {
      gradeData.questionCounts = questionCounts;
      gradeData.questionCount = 0;
    }
    continue;
  }

  for (const subject of Object.keys(questionCounts)) {
    const subjectPath = path.join(gradeQuestionsPath, subject);
    if (!existsSync(subjectPath)) continue;
    const pattern = new RegExp(`^lop-${grade}-${subject}-bai-(\\d+)\\.json$`);
    const files = readdirSync(subjectPath)
      .filter(file => pattern.test(file))
      .sort((left, right) => Number(left.match(/\d+/g).pop()) - Number(right.match(/\d+/g).pop()));

    for (const file of files) {
      const filePath = path.join(subjectPath, file);
      const content = readFileSync(filePath);
      const questions = JSON.parse(content.toString("utf8"));
      if (!Array.isArray(questions)) {
        throw new TypeError(`Question file must contain an array: ${filePath}`);
      }

      const relativePath = path.relative(dataRoot, filePath).split(path.sep).join("/");
      dataHash.update(`${relativePath}\0`);
      dataHash.update(content);

      const lessonNumber = Number(file.match(/\d+/g).pop());
      const lesson = lessons.find(item =>
        item.subject === subject && item.lessonNumber === lessonNumber
      );
      if (!lesson) continue;

      const ids = new Set();
      lesson.questionCount = questions.filter(question => {
        const valid = isValidQuestion(question, grade, subject, lessonNumber, gradeData.edition) && !ids.has(question.id);
        if (valid) ids.add(question.id);
        return valid;
      }).length;
      questionCounts[subject] += lesson.questionCount;
    }
  }

  if (gradeData) {
    gradeData.questionCounts = questionCounts;
    gradeData.questionCount = lessons.reduce((sum, lesson) => sum + lesson.questionCount, 0);
  }
}

const curriculumContent = `${JSON.stringify(curriculum, null, 2)}\n`;
dataHash.update("curriculum.json\0");
dataHash.update(curriculumContent);
writeFileSync(curriculumPath, curriculumContent, "utf8");
writeFileSync(
  path.join(dataRoot, "dataVersion.json"),
  `${JSON.stringify({ version: dataHash.digest("hex") }, null, 2)}\n`,
  "utf8"
);
console.log("Updated curriculum counts and data version from src/data.");

function isValidQuestion(question, grade, subject, lessonNumber, edition) {
  return Boolean(
    question &&
    typeof question.id === "string" &&
    question.grade === grade &&
    question.subject === subject &&
    question.lessonId === lessonNumber &&
    question.textbook === "KNTT" &&
    question.edition === edition &&
    ["recognition", "understanding", "application"].includes(question.difficulty) &&
    question.verified === true &&
    typeof question.question === "string" &&
    question.question.trim() &&
    typeof question.explanation === "string" &&
    question.explanation.trim() &&
    (question.source === undefined || typeof question.source === "string") &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    question.options.every(option => typeof option === "string" && option.trim()) &&
    Number.isInteger(question.correctAnswer) &&
    question.correctAnswer >= 0 &&
    question.correctAnswer < 4
  );
}
