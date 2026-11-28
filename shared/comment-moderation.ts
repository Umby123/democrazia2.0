/**
 * Decisioni pure per la cancellazione dei commenti ai parlamentari.
 * La logica e' qui (testabile senza DB); `server/storage.ts` e
 * `server/routes.ts` la applicano con effetti reali identici.
 */

export type CommentDeletionAuth = "ok" | "not-found" | "forbidden";

export function authorizeParliamentarianCommentDeletion(
  comment: { userId: string } | undefined,
  requesterId: string,
): CommentDeletionAuth {
  if (!comment) {
    return "not-found";
  }
  if (comment.userId !== requesterId) {
    return "forbidden";
  }
  return "ok";
}

export type CommentDeletionDeps = {
  existing: { userId: string } | undefined;
  requesterId: string;
  /** Elimina le reazioni del commento (FK ON DELETE NO ACTION). */
  deleteVotes: () => Promise<void>;
  /** Numero di risposte al commento (hanno FK ON DELETE CASCADE). */
  countChildren: () => Promise<number>;
  /** Soft-delete con tombstone: le risposte altrui restano intatte. */
  tombstone: () => Promise<void>;
  /** Hard-delete, solo quando non ci sono risposte. */
  hardDelete: () => Promise<boolean>;
};

/**
 * Orchestrazione: proprietà -> reazioni prima -> tombstone se ci sono
 * risposte, hard-delete altrimenti. Le risposte non vengono mai cancellate.
 */
export async function runParliamentarianCommentDeletion(deps: CommentDeletionDeps): Promise<boolean> {
  if (authorizeParliamentarianCommentDeletion(deps.existing, deps.requesterId) !== "ok") {
    return false;
  }

  await deps.deleteVotes();

  const children = await deps.countChildren();
  if (children > 0) {
    await deps.tombstone();
    return true;
  }

  return deps.hardDelete();
}

export type BillVoteGate = "ok" | "invalid-vote-type" | "forbidden" | "conflict";

export const BILL_VOTE_GATE_MESSAGES: Record<Exclude<BillVoteGate, "ok">, string> = {
  "invalid-vote-type": "Invalid vote type",
  "forbidden": "Complete educational pathway first",
  "conflict": "Already voted on this bill",
};

/**
 * Gating del voto sui bill: tipo voto valido -> percorso formativo
 * completato (canVote) -> un solo voto (409 se già votato).
 */
export function resolveBillVoteGate(input: {
  voteType: string;
  canVote: boolean | null | undefined;
  alreadyVoted: boolean;
}): BillVoteGate {
  if (!["approve", "reject", "abstain"].includes(input.voteType)) {
    return "invalid-vote-type";
  }
  if (!input.canVote) {
    return "forbidden";
  }
  if (input.alreadyVoted) {
    return "conflict";
  }
  return "ok";
}

export function billVoteGateStatus(gate: BillVoteGate): number {
  switch (gate) {
    case "ok":
      return 200;
    case "invalid-vote-type":
      return 400;
    case "forbidden":
      return 403;
    case "conflict":
      return 409;
  }
}
