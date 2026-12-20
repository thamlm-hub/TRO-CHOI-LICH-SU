import "./QuestionCard.css";
import { shuffleItems } from "../../utils/shuffle.js";

export function QuestionCard(question, onSelect) {
  const card = document.createElement("div");
  card.className = "answers";
  shuffleItems(question.options.map((text,index) => ({text,index}))).forEach((option, displayIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer";
    button.dataset.originalIndex = String(option.index);
    button.innerHTML = `<span class="answer-letter">${String.fromCharCode(65 + displayIndex)}</span><span>${option.text}</span>`;
    button.addEventListener("click", () => onSelect(option.index, button));
    card.appendChild(button);
  });
  return card;
}
