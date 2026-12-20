export const quizStore = {
  activeQuestions: [],
  currentIndex: 0,
  questionCount: 0,
  score: 0,
  correctCount: 0,
  wrongAnswers: [],
  answered: false,
  completed: false,
  scope: null
};

export function resetQuiz(questions, scope, questionCount = questions.length) {
  quizStore.activeQuestions = questions;
  quizStore.currentIndex = 0;
  quizStore.questionCount = questionCount;
  quizStore.score = 0;
  quizStore.correctCount = 0;
  quizStore.wrongAnswers = [];
  quizStore.answered = false;
  quizStore.completed = false;
  quizStore.scope = scope;
}
