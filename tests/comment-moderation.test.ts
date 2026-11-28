import test from "node:test";
import assert from "node:assert/strict";
import {
  authorizeParliamentarianCommentDeletion,
  runParliamentarianCommentDeletion,
  resolveBillVoteGate,
  billVoteGateStatus,
  BILL_VOTE_GATE_MESSAGES,
} from "../shared/comment-moderation";

function deps(over: Partial<Parameters<typeof runParliamentarianCommentDeletion>[0]> = {}) {
  const calls: string[] = [];
  return {
    calls,
    args: {
      existing: { userId: "owner-1" },
      requesterId: "owner-1",
      deleteVotes: async () => { calls.push("deleteVotes"); },
      countChildren: async () => { calls.push("countChildren"); return 0; },
      tombstone: async () => { calls.push("tombstone"); },
      hardDelete: async () => { calls.push("hardDelete"); return true; },
      ...over,
    } as Parameters<typeof runParliamentarianCommentDeletion>[0],
  };
}

test("(c) deleting another user's comment is forbidden (route maps to 403)", () => {
  assert.equal(
    authorizeParliamentarianCommentDeletion({ userId: "owner-1" }, "intruder-9"),
    "forbidden",
  );
  assert.equal(authorizeParliamentarianCommentDeletion(undefined, "x"), "not-found");
  assert.equal(
    authorizeParliamentarianCommentDeletion({ userId: "owner-1" }, "owner-1"),
    "ok",
  );
});

test("(c) forbidden deletion performs no side effects", async () => {
  const d = deps({ requesterId: "intruder-9" });
  assert.equal(await runParliamentarianCommentDeletion(d.args), false);
  assert.deepEqual(d.calls, []);
});

test("(b) votes are deleted before anything else, then hard delete without replies", async () => {
  const d = deps();
  assert.equal(await runParliamentarianCommentDeletion(d.args), true);
  assert.deepEqual(d.calls, ["deleteVotes", "countChildren", "hardDelete"]);
});

test("(b) with replies: tombstone, replies preserved, no hard delete", async () => {
  const d = deps();
  d.args.countChildren = async () => { d.calls.push("countChildren"); return 2; };
  assert.equal(await runParliamentarianCommentDeletion(d.args), true);
  assert.ok(d.calls.includes("deleteVotes"));
  assert.ok(d.calls.includes("tombstone"));
  assert.ok(!d.calls.includes("hardDelete"), "replies of other users must never be cascade-deleted");
  assert.ok(d.calls.indexOf("deleteVotes") < d.calls.indexOf("tombstone"));
});

test("(d) bill vote gating: invalid type, missing pathway, double vote", () => {
  assert.equal(
    resolveBillVoteGate({ voteType: "maybe", canVote: true, alreadyVoted: false }),
    "invalid-vote-type",
  );
  assert.equal(
    resolveBillVoteGate({ voteType: "approve", canVote: false, alreadyVoted: false }),
    "forbidden",
  );
  assert.equal(
    resolveBillVoteGate({ voteType: "approve", canVote: undefined, alreadyVoted: false }),
    "forbidden",
  );
  assert.equal(
    resolveBillVoteGate({ voteType: "reject", canVote: true, alreadyVoted: true }),
    "conflict",
  );
  assert.equal(
    resolveBillVoteGate({ voteType: "abstain", canVote: true, alreadyVoted: false }),
    "ok",
  );
  assert.equal(billVoteGateStatus("invalid-vote-type"), 400);
  assert.equal(billVoteGateStatus("forbidden"), 403);
  assert.equal(billVoteGateStatus("conflict"), 409);
  assert.equal(BILL_VOTE_GATE_MESSAGES["conflict"], "Already voted on this bill");
});
