import { getGrade, getLessonsByGrade, getSubjectsByGrade } from "./curriculumService.js";
import { loadQuestionOverride } from "./storageService.js";

const questionFiles = import.meta.glob("../data/questions/grade*/*/*.json");
const lessonCache = new Map();
const rawLessonCache = new Map();

function getLessonKey(grade, subject, lesson) {
  return `${Number(grade)}-${subject}-${Number(lesson)}`;
}

function getLessonLoader(grade, subject, lesson) {
  const file = `../data/questions/grade${grade}/${subject}/lop-${grade}-${subject}-bai-${lesson}.json`;
  return questionFiles[file];
}

async function loadRawLessonQuestions(grade, subject, lessonNumber) {
  const key = getLessonKey(grade, subject, lessonNumber);
  if (rawLessonCache.has(key)) return rawLessonCache.get(key);

  const lesson = getLessonsByGrade(grade, subject).find(item => item.lessonNumber === Number(lessonNumber));
  const override = loadQuestionOverride(grade, subject, lessonNumber);
  if (override) {
    rawLessonCache.set(key, override);
    return override;
  }
  const loader = getLessonLoader(grade, subject, lessonNumber);
  if (!lesson || !lesson.verified || !loader) {
    rawLessonCache.set(key, []);
    return [];
  }

  const pending = loader()
    .then(module => {
      const data = module.default;
      if (!Array.isArray(data)) {
        throw new TypeError(`Question data for grade ${grade}, ${subject}, lesson ${lessonNumber} must be an array.`);
      }
      return data;
    })
    .catch(error => {
      rawLessonCache.delete(key);
      throw error;
    });

  rawLessonCache.set(key, pending);
  return pending;
}

async function loadLessonQuestions(grade, subject, lessonNumber) {
  const key = getLessonKey(grade, subject, lessonNumber);
  if (lessonCache.has(key)) return lessonCache.get(key);
  const data = await loadRawLessonQuestions(grade, subject, lessonNumber);
  const seenIds = new Set();
  const filtered = data.filter(question => {
    const valid = validateQuestionData(question) &&
      question.grade === Number(grade) &&
      question.subject === subject &&
      getLessonNumber(question) === Number(lessonNumber) &&
      question.edition === getGrade(grade).edition &&
      !seenIds.has(question.id);
    if (valid) seenIds.add(question.id);
    return valid;
  });
  lessonCache.set(key, filtered);
  return filtered;
}

export async function getQuestionsForManagement(grade, subject, lesson) {
  return (await loadRawLessonQuestions(grade, subject, lesson)).map(question => ({ ...question }));
}

export async function getQuestionInventory() {
  const files = Object.entries(questionFiles);
  return Promise.all(files.map(async ([filePath, loader]) => {
    const match = filePath.match(
      /questions\/grade(\d+)\/([^/]+)\/lop-(\d+)-([^/]+)-bai-(\d+)\.json$/
    );
    const metadata = match
      ? {
          grade: Number(match[1]),
          subject: match[2],
          fileGrade: Number(match[3]),
          fileSubject: match[4],
          lessonNumber: Number(match[5])
        }
      : { grade: null, subject: null, fileGrade: null, fileSubject: null, lessonNumber: null };
    const errors = [];
    if (!match || metadata.grade !== metadata.fileGrade || metadata.subject !== metadata.fileSubject) {
      errors.push("Tên tệp hoặc thư mục không đúng quy ước.");
    }

    try {
      const cachedQuestions = metadata.grade && metadata.subject && metadata.lessonNumber
        ? rawLessonCache.get(getLessonKey(metadata.grade, metadata.subject, metadata.lessonNumber))
        : null;
      const questions = cachedQuestions
        ? await cachedQuestions
        : (await loader()).default;
      if (!Array.isArray(questions)) {
        return { ...metadata, filePath, questions: [], errors: [...errors, "Tệp phải chứa danh sách câu hỏi."] };
      }
      return {
        ...metadata,
        filePath,
        questions: questions.map((question, index) => ({ question, index })),
        errors
      };
    } catch (error) {
      return {
        ...metadata,
        filePath,
        questions: [],
        errors: [...errors, `Không thể đọc tệp JSON: ${error.message}`]
      };
    }
  }));
}

export function setLessonQuestions(grade, subject, lesson, questions) {
  if (!Array.isArray(questions)) {
    throw new TypeError("Lesson questions must be an array.");
  }
  const key = getLessonKey(grade, subject, lesson);
  const data = questions.map(question => ({ ...question }));
  rawLessonCache.set(key, data);
  const seenIds = new Set();
  lessonCache.set(key, data.filter(question => {
    const valid = validateQuestionData(question) &&
      question.grade === Number(grade) &&
      question.subject === subject &&
      getLessonNumber(question) === Number(lesson) &&
      question.edition === getGrade(grade)?.edition &&
      !seenIds.has(question.id);
    if (valid) seenIds.add(question.id);
    return valid;
  }));
}

export async function getQuestionsByGrade(grade, subject) {
  const subjects = subject ? [subject] : getSubjectsByGrade(grade).map(item => item.slug);
  const questions = await Promise.all(subjects.map(async selectedSubject => {
    const lessons = getLessonsByGrade(grade, selectedSubject);
    const lessonQuestions = await Promise.all(
      lessons.map(lesson => loadLessonQuestions(grade, selectedSubject, lesson.lessonNumber))
    );
    return lessonQuestions.flat();
  }));
  return questions.flat();
}

export async function getQuestionsByLesson(grade, subject, lesson) {
  return loadLessonQuestions(grade, subject, lesson);
}

export async function getQuestionsByRange(grade, subject, start, end) {
  const from = Math.min(Number(start), Number(end));
  const to = Math.max(Number(start), Number(end));
  const lessonNumbers = getLessonsByGrade(grade, subject)
    .filter(lesson => lesson.lessonNumber >= from && lesson.lessonNumber <= to)
    .map(lesson => lesson.lessonNumber);
  const lessonQuestions = await Promise.all(
    lessonNumbers.map(lesson => loadLessonQuestions(grade, subject, lesson))
  );
  return lessonQuestions.flat();
}

export function getLessonNumber(question) {
  if (Number.isInteger(question?.lessonId)) return question.lessonId;
  return Number.isInteger(question?.lesson) ? question.lesson : null;
}

export function validateQuestionData(question) {
  return Boolean(
    question &&
    typeof question.id === "string" &&
    Number.isInteger(question.grade) &&
    Number.isInteger(getLessonNumber(question)) &&
    typeof question.question === "string" &&
    question.question.trim() &&
    typeof question.explanation === "string" &&
    question.explanation.trim() &&
    (question.source === undefined || typeof question.source === "string") &&
    ["lich-su", "dia-ly"].includes(question.subject) &&
    typeof question.edition === "string" &&
    question.edition.trim() &&
    ["recognition", "understanding", "application"].includes(question.difficulty) &&
    question.verified === true &&
    question.textbook === "KNTT" &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    question.options.every(option => typeof option === "string" && option.trim()) &&
    Number.isInteger(question.correctAnswer) &&
    question.correctAnswer >= 0 &&
    question.correctAnswer < 4
  );
}

export function getRandomQuestions(items, count) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(0, count === "all" ? copy.length : Number(count)));
}
