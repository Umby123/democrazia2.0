import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCitizenProposalItems,
  canVoteOnCitizenProposal,
  resolvePopularThreshold,
  validateCitizenProposalInput,
} from "../shared/citizen-proposals";

const validInput = {
  title: "  Ridurre il traffico nel centro citta  ",
  summary: "  Una proposta per favorire mezzi pubblici e piste ciclabili sicure.  ",
  body: "  Proponiamo un piano pluriennale di mobilita sostenibile con bus frequenti, parcheggi di scambio e piste ciclabili protette.  ",
  category: "trasporti",
};

test("citizen proposal validation normalizes and accepts valid input", () => {
  const result = validateCitizenProposalInput(validInput);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.value.title, "Ridurre il traffico nel centro citta");
  assert.equal(result.value.summary, "Una proposta per favorire mezzi pubblici e piste ciclabili sicure.");
  assert.equal(result.value.category, "trasporti");
});

test("citizen proposal validation rejects short fields and unknown categories", () => {
  const result = validateCitizenProposalInput({ ...validInput, title: "corto", category: "spazio" });
  assert.equal(result.ok, false);
  if (result.ok) return;

  assert.ok(result.errors.some((error) => error.includes("titolo")));
  assert.ok(result.errors.some((error) => error.includes("Categoria")));
});

test("popularity threshold is configurable with safe defaults", () => {
  assert.equal(resolvePopularThreshold(undefined), 100);
  assert.equal(resolvePopularThreshold("250"), 250);
  assert.equal(resolvePopularThreshold("0"), 100);
  assert.equal(resolvePopularThreshold("9999999"), 1_000_000);
});

test("authors cannot vote their own citizen proposal", () => {
  assert.equal(canVoteOnCitizenProposal("user-1", "user-1"), false);
  assert.equal(canVoteOnCitizenProposal("user-1", "user-2"), true);
  assert.equal(canVoteOnCitizenProposal("user-1", ""), false);
});

test("citizen proposal items compute percentages and popular status", () => {
  const [item] = buildCitizenProposalItems(
    [{ proposal: { id: 1 }, totalVotes: 4, approveVotes: 3, rejectVotes: 1, abstainVotes: 0 }],
    3,
  );

  assert.equal(item.totalVotes, 4);
  assert.equal(item.approvePercentage, 75);
  assert.equal(item.rejectPercentage, 25);
  assert.equal(item.isPopular, true);
  assert.equal(item.threshold, 3);
});
