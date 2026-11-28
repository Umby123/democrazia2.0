import test from "node:test";
import assert from "node:assert/strict";
import { buildCommentThreads } from "../shared/comment-thread";

test("comments are grouped into one-level threads in chronological order", () => {
  const threads = buildCommentThreads([
    { id: 2, parentCommentId: 1, createdAt: "2024-01-02T10:00:00.000Z", body: "reply" },
    { id: 1, parentCommentId: null, createdAt: "2024-01-01T10:00:00.000Z", body: "root" },
    { id: 3, parentCommentId: null, createdAt: "2024-01-03T10:00:00.000Z", body: "root 2" },
  ]);

  assert.deepEqual(threads.map((thread) => thread.comment.id), [1, 3]);
  assert.deepEqual(threads[0].replies.map((reply) => reply.id), [2]);
});

test("orphan replies are preserved as top-level comments", () => {
  const threads = buildCommentThreads([
    { id: 5, parentCommentId: 999, createdAt: "2024-01-01T10:00:00.000Z" },
  ]);

  assert.equal(threads.length, 1);
  assert.equal(threads[0].comment.id, 5);
});
