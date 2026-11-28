import test from "node:test";
import assert from "node:assert/strict";
import { buildCitizenWantItems } from "../shared/citizen-want";

test("citizen want ranking computes percentages and sorts by approvals", () => {
  const items = buildCitizenWantItems([
    { bill: { id: 1 }, totalVotes: 4, approveVotes: 1, rejectVotes: 3, abstainVotes: 0 },
    { bill: { id: 2 }, totalVotes: 3, approveVotes: 3, rejectVotes: 0, abstainVotes: 0 },
    { bill: { id: 3 }, totalVotes: 8, approveVotes: 4, rejectVotes: 2, abstainVotes: 2 },
  ]);

  assert.deepEqual(items.map((item) => item.bill.id), [3, 2, 1]);
  assert.equal(items[0].approvePercentage, 50);
  assert.equal(items[0].rejectPercentage, 25);
  assert.equal(items[0].abstainPercentage, 25);
  assert.equal(items[1].approvePercentage, 100);
});

test("citizen want handles empty and inconsistent totals", () => {
  const [item] = buildCitizenWantItems([
    { bill: { id: 9 }, totalVotes: 0, approveVotes: 2, rejectVotes: 1, abstainVotes: 0 },
  ]);

  assert.equal(item.totalVotes, 3);
  assert.equal(item.approvePercentage, 66.67);

  const [empty] = buildCitizenWantItems([
    { bill: { id: 10 }, totalVotes: 0, approveVotes: 0, rejectVotes: 0, abstainVotes: 0 },
  ]);
  assert.equal(empty.totalVotes, 0);
  assert.equal(empty.approvePercentage, 0);
});
