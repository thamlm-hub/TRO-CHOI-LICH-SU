export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function difficultyLabel(value) {
  return ({
    recognition: "Nhận biết",
    understanding: "Thông hiểu",
    application: "Vận dụng"
  })[value] || "Chưa phân loại";
}

export function subjectLabel(value) {
  return value === "dia-ly" ? "Địa lý" : value === "lich-su" ? "Lịch sử" : "Chưa phân môn";
}

export function formatLesson(lessonNumber, title = "") {
  return `Bài ${lessonNumber}${title ? ` · ${title}` : ""}`;
}
