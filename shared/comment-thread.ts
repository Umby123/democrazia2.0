export type ThreadableComment = {
  id: number;
  parentCommentId?: number | null;
  createdAt?: string | Date | null;
};

export type CommentThread<T extends ThreadableComment> = {
  comment: T;
  replies: T[];
};

function timestamp(value?: string | Date | null) {
  if (!value) {
    return 0;
  }
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

/**
 * One-level thread builder. Replies to missing parents are kept as top-level
 * comments instead of being silently dropped.
 */
export function buildCommentThreads<T extends ThreadableComment>(
  comments: T[],
): CommentThread<T>[] {
  const sorted = [...comments].sort((a, b) => timestamp(a.createdAt) - timestamp(b.createdAt));
  const byId = new Map(sorted.map((comment) => [comment.id, comment]));
  const threads: CommentThread<T>[] = [];
  const threadByRootId = new Map<number, CommentThread<T>>();

  for (const comment of sorted) {
    if (comment.parentCommentId == null) {
      const thread = { comment, replies: [] };
      threads.push(thread);
      threadByRootId.set(comment.id, thread);
    }
  }

  for (const comment of sorted) {
    if (comment.parentCommentId == null) {
      continue;
    }

    const parent = byId.get(comment.parentCommentId);
    const root = parent?.parentCommentId == null ? threadByRootId.get(comment.parentCommentId) : undefined;

    if (root) {
      root.replies.push(comment);
    } else {
      const thread = { comment, replies: [] };
      threads.push(thread);
      threadByRootId.set(comment.id, thread);
    }
  }

  return threads;
}
