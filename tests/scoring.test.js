import test from "node:test";
import assert from "node:assert/strict";
import { scoreAudit } from "../js/scoring.js";

const key = {
  errors: [
    { id: "E1", targetId: "JE-2", alsoTargets: ["JE-1"], assertion: "Occurrence", alsoAccepted: [], level: "easy" },
    { id: "E4", targetId: "JE-4", assertion: "Classification", alsoAccepted: [], level: "medium" },
    { id: "E7", targetId: "DOC-9", assertion: "Completeness", alsoAccepted: ["Cutoff"], level: "hard" },
  ],
};
const flag = (targetId, assertion) => ({ targetId, assertion });

test("no flags scores zero and misses everything", () => {
  const r = scoreAudit([], key);
  assert.equal(r.score, 0);
  assert.deepEqual(r.missed, ["E1", "E4", "E7"]);
});

test("points depend on difficulty", () => {
  const r = scoreAudit([flag("JE-2", "Occurrence"), flag("JE-4", "Classification"), flag("DOC-9", "Completeness")], key);
  assert.equal(r.score, 6);
  assert.deepEqual(r.caught, ["E1", "E4", "E7"]);
  assert.deepEqual(r.missed, []);
});

test("an also-accepted assertion earns full points", () => {
  assert.equal(scoreAudit([flag("DOC-9", "Cutoff")], key).score, 3);
});

test("a wrong assertion earns nothing and costs nothing", () => {
  const r = scoreAudit([flag("JE-4", "Accuracy")], key);
  assert.equal(r.score, 0);
  assert.deepEqual(r.wrongAssertion, ["E4"]);
  assert.deepEqual(r.falseAlarms, []);
  assert.deepEqual(r.missed, ["E1", "E7"]);
});

test("a false alarm costs half a point", () => {
  const r = scoreAudit([flag("JE-4", "Classification"), flag("JE-7", "Cutoff")], key);
  assert.equal(r.score, 1.5);
  assert.deepEqual(r.falseAlarms, ["JE-7"]);
});

test("the score can go below zero", () => {
  assert.equal(scoreAudit([flag("JE-7", "Cutoff")], key).score, -0.5);
});

test("either copy of a duplicate counts, but only once", () => {
  assert.equal(scoreAudit([flag("JE-1", "Occurrence")], key).score, 1);
  const both = scoreAudit([flag("JE-1", "Occurrence"), flag("JE-2", "Occurrence")], key);
  assert.equal(both.score, 1);
  assert.deepEqual(both.falseAlarms, []);
});
