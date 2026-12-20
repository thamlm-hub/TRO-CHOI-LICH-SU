export function uniqueById(items) {
  return Array.from(new Map(items.map(item => [item.id, item])).values());
}

export function shuffleItems(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
