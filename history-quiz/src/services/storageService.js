import dataVersion from "../data/dataVersion.json";

const QUESTION_OVERRIDE_PREFIX = "historyQuizQuestionOverride:";

export function loadResult(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); }
  catch { return null; }
}

export function loadQuestionOverride(grade, subject, lesson) {
  const key = `${QUESTION_OVERRIDE_PREFIX}${grade}-${subject}-${lesson}`;
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "null");
    if (!stored || stored.version !== dataVersion.version || !Array.isArray(stored.questions)) {
      if (stored) localStorage.removeItem(key);
      return null;
    }
    return stored.questions;
  } catch {
    return null;
  }
}

export function saveQuestionOverride(grade, subject, lesson, questions) {
  const key = `${QUESTION_OVERRIDE_PREFIX}${grade}-${subject}-${lesson}`;
  try {
    localStorage.setItem(key, JSON.stringify({
      version: dataVersion.version,
      questions
    }));
  } catch {
    // Saving to the selected JSON file remains the persistent source.
  }
}

export function saveResult(key, result) {
  try {
    const old = loadResult(key);
    if (!old || result.accuracy > old.accuracy || (result.accuracy === old.accuracy && result.score > old.score)) {
      localStorage.setItem(key, JSON.stringify(result));
    }
  } catch {
    // The app remains usable when storage is unavailable.
  }
}
