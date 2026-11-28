export type QuizQuestionLike = {
  correctAnswer: number;
};

export type QuizResult = {
  score: number;
  total: number;
  passed: boolean;
};

export function computeQuizResult(
  questions: QuizQuestionLike[],
  answers: unknown,
): QuizResult {
  const total = questions.length;

  if (total === 0) {
    return { score: 0, total: 0, passed: false };
  }

  if (
    !Array.isArray(answers) ||
    answers.length !== total ||
    !answers.every((answer) => Number.isInteger(answer) && (answer as number) >= 0)
  ) {
    return { score: 0, total, passed: false };
  }

  const score = questions.reduce((acc, question, index) => {
    return acc + (answers[index] === question.correctAnswer ? 1 : 0);
  }, 0);

  return { score, total, passed: score === total };
}
