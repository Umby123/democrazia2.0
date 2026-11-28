import test from "node:test";
import assert from "node:assert/strict";
import { computeQuizResult } from "../shared/quiz";

const questions = [{ correctAnswer: 1 }, { correctAnswer: 0 }];

test("quiz result is computed from stored answers", () => {
  const result = computeQuizResult(questions, [1, 0]);
  assert.deepEqual(result, { score: 2, total: 2, passed: true });
});

test("quiz result rejects forged or malformed answer payloads", () => {
  assert.deepEqual(computeQuizResult(questions, "all-correct"), { score: 0, total: 2, passed: false });
  assert.deepEqual(computeQuizResult(questions, [1]), { score: 0, total: 2, passed: false });
  assert.deepEqual(computeQuizResult(questions, [1, -1]), { score: 0, total: 2, passed: false });
  assert.deepEqual(computeQuizResult([], []), { score: 0, total: 0, passed: false });
});
