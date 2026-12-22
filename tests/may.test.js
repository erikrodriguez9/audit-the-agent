import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPrompt } from "../agent/build-prompt.js";

const data = (name) => JSON.parse(readFileSync(new URL(`../data/may/${name}.json`, import.meta.url), "utf8"));
const correct = data("correct-ledger");
const { accounts } = data("accounts");
const cents = (n) => Math.round(n * 100);
const balance = (ledger, account) =>
  ledger.reduce((sum, e) => sum + cents(e.amount) * ((e.debit === account) - (e.credit === account)), 0);

test("May only uses listed accounts and real documents", () => {
  const names = accounts.map((a) => a.name);
  const ids = data("documents").map((d) => d.id);
  for (const e of correct) {
    assert.ok(names.includes(e.debit) && names.includes(e.credit), e.id);
    assert.ok(e.documentIds.every((id) => ids.includes(id)), e.id);
  }
});

test("every May bank line matches the correct ledger", () => {
  for (const line of data("bank")) {
    assert.equal(balance(correct.filter((e) => e.bankLineId === line.id), "Cash"), cents(line.amount), line.id);
  }
});

test("only the unpaid June mow is still owed at the end of May", () => {
  assert.equal(163500 + balance(correct, "Accounts receivable"), 7500);
  assert.equal(-85000 + balance(correct, "Accounts payable"), 0);
  assert.equal(-150000 + balance(correct, "Unearned revenue"), 0);
});

test("the May prompt does not leak the answers", () => {
  const prompt = buildPrompt("may");
  for (const word of ["MCL-", "knowable", "Three yards", "really happened"]) assert.ok(!prompt.includes(word), word);
});

test("the no-questions prompt never invites questions", () => {
  const instructions = buildPrompt("may-no-questions").split("## Company policies")[0];
  assert.ok(!/question|ask the owner|unsure|confirm/i.test(instructions));
});
