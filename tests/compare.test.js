import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareLedgers } from "../agent/compare.js";

const data = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const correct = data("correct-ledger");

test("the correct ledger has no differences", () => {
  assert.deepEqual(compareLedgers(correct, correct), []);
});

test("it finds all 8 planted errors and nothing else", () => {
  const parties = compareLedgers(data("ledger"), correct).map((p) => p.party).sort();
  assert.deepEqual(parties, [
    "Cedar Fork Small Engine", "Creekside Fuel", "Eastside Transfer Station", "Hill Country Mulch",
    "K. Hollis", "Lone Pecan Stump Grinding", "R. Castellano", "Ridgeline Hardware",
  ]);
});

test("a bill and its payment equal one card purchase", () => {
  const entry = (debit, credit) => ({ date: "2026-04-10", party: "Shop", debit, credit, amount: 145 });
  const twoSteps = [entry("Repairs", "Accounts payable"), entry("Accounts payable", "Cash")];
  assert.deepEqual(compareLedgers(twoSteps, [entry("Repairs", "Cash")]), []);
});

test("recording something in the wrong month is a difference", () => {
  const entry = (date) => ({ date, party: "Shop", debit: "Fuel", credit: "Cash", amount: 50 });
  assert.equal(compareLedgers([entry("2026-05-01")], [entry("2026-04-30")]).length, 1);
});
