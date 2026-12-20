import dataVersion from "../data/dataVersion.json";
import { getGrade } from "./curriculumService.js";
import { validateQuestionData } from "./questionService.js";
import { setConnectionStatus, setSaveStatus } from "./adminStatusService.js";

let dataDirectoryHandle = null;
let currentDataVersion = dataVersion.version;
const encoder = new TextEncoder();

export async function saveQuestionData({ grade, subject, lessonNumber, questions }) {
  if (!Array.isArray(questions) || questions.some(question =>
    typeof question?.verified !== "boolean" ||
    !validateQuestionData({ ...question, verified: true }) ||
    question.grade !== Number(grade) ||
    question.subject !== subject ||
    question.lessonId !== Number(lessonNumber) ||
    question.edition !== getGrade(grade)?.edition
  )) {
    throw new TypeError("Câu hỏi không đúng phạm vi hoặc chưa hợp lệ.");
  }

  setSaveStatus("saving");
  try {
    const dataRoot = await getDataDirectory();
    const curriculum = await readJson(dataRoot, "curriculum.json");
    const gradeData = curriculum[String(grade)];
    const lesson = gradeData?.lessons?.find(item =>
      item.subject === subject && item.lessonNumber === Number(lessonNumber)
    );
    if (!lesson || !lesson.verified) {
      throw new Error("Không tìm thấy bài học đã xác minh trong curriculum.json.");
    }

    const fileName = `lop-${grade}-${subject}-bai-${lessonNumber}.json`;
    const gradeDirectory = await dataRoot
      .getDirectoryHandle("questions")
      .then(directory => directory.getDirectoryHandle(`grade${grade}`, { create: true }));
    const subjectDirectory = await gradeDirectory.getDirectoryHandle(subject, { create: true });
    const questionContent = `${JSON.stringify(questions, null, 2)}\n`;
    const manifest = await createManifest(dataRoot, curriculum, {
      grade: Number(grade),
      subject,
      fileName,
      content: questionContent
    });
    await writeTextFile(subjectDirectory, fileName, questionContent);
    await writeTextFile(dataRoot, "curriculum.json", manifest.curriculumContent);
    await writeTextFile(
      dataRoot,
      "dataVersion.json",
      `${JSON.stringify({ version: manifest.version }, null, 2)}\n`
    );
    currentDataVersion = manifest.version;
    setSaveStatus("saved-machine");

    return {
      fileName,
      questionCount: lesson.questionCount,
      version: manifest.version
    };
  } catch (error) {
    setSaveStatus("error");
    throw error;
  }
}

export async function connectDataDirectory() {
  try {
    const handle = await chooseDataDirectory();
    dataDirectoryHandle = handle;
    setConnectionStatus("connected");
    return handle;
  } catch (error) {
    setConnectionStatus(error.name === "AbortError" ? "disconnected" : "error");
    throw error;
  }
}

export async function checkDataDirectoryConnection({ requestPermission = false } = {}) {
  if (!dataDirectoryHandle) {
    setConnectionStatus("disconnected");
    return { status: "disconnected", message: "Chưa kết nối thư mục dữ liệu." };
  }

  try {
    const permissionMethod = requestPermission ? "requestPermission" : "queryPermission";
    const permission = await dataDirectoryHandle[permissionMethod]({ mode: "readwrite" });
    if (permission !== "granted") {
      const state = permission === "prompt" ? "permission" : "disconnected";
      setConnectionStatus(state);
      return {
        status: state,
        message: state === "permission"
          ? "Cần cấp quyền đọc và ghi thư mục dữ liệu."
          : "Quyền truy cập thư mục chưa được cấp."
      };
    }
    await validateDataDirectory(dataDirectoryHandle);
    setConnectionStatus("connected");
    return { status: "connected", message: "Thư mục dữ liệu đã sẵn sàng." };
  } catch (error) {
    setConnectionStatus("error");
    return { status: "error", message: error.message };
  }
}

export async function getDataDirectoryConnection() {
  return checkDataDirectoryConnection();
}

export async function createDataBackup() {
  const dataRoot = await getDataDirectory();
  const backup = {
    createdAt: new Date().toISOString(),
    curriculum: await readJson(dataRoot, "curriculum.json"),
    dataVersion: await readJson(dataRoot, "dataVersion.json"),
    questions: {}
  };
  const questionRoot = await dataRoot.getDirectoryHandle("questions");
  for (let grade = 6; grade <= 12; grade += 1) {
    let gradeDirectory;
    try {
      gradeDirectory = await questionRoot.getDirectoryHandle(`grade${grade}`);
    } catch (error) {
      if (error.name === "NotFoundError") continue;
      throw error;
    }
    for await (const [subject, subjectHandle] of gradeDirectory.entries()) {
      if (subjectHandle.kind !== "directory") continue;
      for await (const [fileName, fileHandle] of subjectHandle.entries()) {
        if (fileHandle.kind !== "file" || !fileName.endsWith(".json")) continue;
        const key = `grade${grade}/${subject}/${fileName}`;
        backup.questions[key] = JSON.parse(await (await fileHandle.getFile()).text());
      }
    }
  }
  return backup;
}

async function getDataDirectory() {
  if (dataDirectoryHandle) {
    const permission = await dataDirectoryHandle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      throw new Error("Cần kết nối lại thư mục và cấp quyền đọc, ghi trước khi lưu.");
    }
    await validateDataDirectory(dataDirectoryHandle);
    return dataDirectoryHandle;
  }
  return connectDataDirectory();
}

async function chooseDataDirectory() {
  if (!window.isSecureContext || typeof window.showDirectoryPicker !== "function") {
    throw new Error("Lưu trực tiếp cần Chrome hoặc Edge trên localhost và quyền truy cập thư mục.");
  }

  const handle = await window.showDirectoryPicker({ mode: "readwrite" });
  await validateDataDirectory(handle);
  return handle;
}

async function validateDataDirectory(handle) {
  if (handle.name !== "data") {
    throw new Error("Hãy chọn đúng thư mục history-quiz/src/data.");
  }

  const storedVersion = await readJson(handle, "dataVersion.json");
  if (storedVersion.version !== currentDataVersion) {
    throw new Error("Thư mục dữ liệu không khớp ứng dụng. Hãy chọn history-quiz/src/data.");
  }
  await handle.getFileHandle("curriculum.json");
  await handle.getDirectoryHandle("questions");
}

async function readJson(directory, fileName) {
  const handle = await directory.getFileHandle(fileName);
  return JSON.parse(await (await handle.getFile()).text());
}

async function writeTextFile(directory, fileName, content) {
  const handle = await directory.getFileHandle(fileName, { create: true });
  const writable = await handle.createWritable();
  try {
    await writable.write(content);
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => {});
    throw error;
  }
}

async function createManifest(dataRoot, curriculum, replacement) {
  const hashChunks = [];
  const questionRoot = await dataRoot.getDirectoryHandle("questions");

  for (let grade = 6; grade <= 12; grade += 1) {
    const gradeData = curriculum[String(grade)];
    if (!gradeData) continue;

    const lessons = gradeData.lessons || [];
    lessons.forEach(lesson => {
      lesson.questionCount = 0;
    });
    const questionCounts = Object.fromEntries((gradeData.subjects || []).map(subject => [subject, 0]));
    let gradeDirectory;
    try {
      gradeDirectory = await questionRoot.getDirectoryHandle(`grade${grade}`);
    } catch (error) {
      if (error.name !== "NotFoundError") throw error;
    }

    for (const subject of Object.keys(questionCounts)) {
      let subjectDirectory;
      try {
        subjectDirectory = await gradeDirectory?.getDirectoryHandle(subject);
      } catch (error) {
        if (error.name !== "NotFoundError") throw error;
      }
      if (!subjectDirectory) continue;

      const matcher = new RegExp(`^lop-${grade}-${subject}-bai-(\\d+)\\.json$`);
      const files = [];
      for await (const [name, handle] of subjectDirectory.entries()) {
        const match = matcher.exec(name);
        if (handle.kind === "file" && match) {
          files.push({ name, lessonNumber: Number(match[1]), handle });
        }
      }
      if (grade === replacement.grade && subject === replacement.subject &&
          !files.some(file => file.name === replacement.fileName)) {
        files.push({
          name: replacement.fileName,
          lessonNumber: Number(replacement.fileName.match(/\d+/g).pop()),
          handle: null
        });
      }
      files.sort((left, right) => left.lessonNumber - right.lessonNumber);

      for (const entry of files) {
        const isReplacement = grade === replacement.grade &&
          subject === replacement.subject && entry.name === replacement.fileName;
        const bytes = isReplacement
          ? encoder.encode(replacement.content)
          : new Uint8Array(await (await entry.handle.getFile()).arrayBuffer());
        const fileContent = new TextDecoder().decode(bytes);
        const questions = JSON.parse(fileContent);
        if (!Array.isArray(questions)) {
          throw new TypeError(`Question file must contain an array: ${entry.name}`);
        }

        hashChunks.push(encoder.encode(`questions/grade${grade}/${subject}/${entry.name}\0`), bytes);
        const lesson = lessons.find(item =>
          item.subject === subject && item.lessonNumber === entry.lessonNumber
        );
        if (!lesson) continue;

        const seenIds = new Set();
        lesson.questionCount = questions.filter(question => {
          const valid = isValidQuestion(question, grade, subject, entry.lessonNumber, gradeData.edition) &&
            !seenIds.has(question.id);
          if (valid) seenIds.add(question.id);
          return valid;
        }).length;
        questionCounts[subject] += lesson.questionCount;
      }
    }

    gradeData.questionCounts = questionCounts;
    gradeData.questionCount = lessons.reduce((sum, lesson) => sum + lesson.questionCount, 0);
  }

  const curriculumContent = `${JSON.stringify(curriculum, null, 2)}\n`;
  hashChunks.push(encoder.encode("curriculum.json\0"), encoder.encode(curriculumContent));
  const byteLength = hashChunks.reduce((total, chunk) => total + chunk.length, 0);
  const hashInput = new Uint8Array(byteLength);
  let offset = 0;
  hashChunks.forEach(chunk => {
    hashInput.set(chunk, offset);
    offset += chunk.length;
  });
  const digest = new Uint8Array(await window.crypto.subtle.digest("SHA-256", hashInput));
  const version = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  return { curriculumContent, version };
}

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
