export function getResultTitle(accuracy) {
  if (accuracy >= 90) return { icon: "🏆", title: "NHÀ SỬ HỌC XUẤT SẮC" };
  if (accuracy >= 70) return { icon: "🥇", title: "CHUYÊN GIA LỊCH SỬ" };
  if (accuracy >= 50) return { icon: "🧭", title: "NGƯỜI KHÁM PHÁ" };
  return { icon: "🎒", title: "NHÀ THÁM HIỂM TẬP SỰ" };
}
