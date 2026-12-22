import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPrompt } from "../agent/build-prompt.js";

const data = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const correct = data("correct-ledger");
const agent = data("ledger");
const bank = data("bank");
const { accounts } = data("accounts");
const cents = (n) => Math.round(n * 100);

// Debits minus credits for one account, in cents.
const balance = (ledger, account) =>
  ledger.reduce((sum, e) => sum + cents(e.amount) * ((e.debit === account) - (e.credit === account)), 0);

const netIncome = (ledger) =>
  accounts
    .filter((a) => a.type === "Revenue" || a.type === "Expense")
    .reduce((sum, a) => sum - balance(ledger, a.name), 0);

test("the correct ledger only uses listed accounts", () => {
  const names = accounts.map((a) => a.name);
  for (const e of correct) assert.ok(names.includes(e.debit) && names.includes(e.credit), e.id);
});

test("every bank line matches the correct ledger", () => {
  for (const line of bank) {
    const linked = correct.filter((e) => e.bankLineId === line.id);
    assert.equal(balance(linked, "Cash"), cents(line.amount), line.id);
  }
});

test("receivables, payables, and deposits end at the right balances", () => {
  assert.equal(balance(correct, "Accounts receivable"), 163500); // invoices 1009, 1012, 1013
  assert.equal(balance(correct, "Accounts payable") - 18600, -85000); // only the stump bill is open
  assert.equal(balance(correct, "Unearned revenue"), -150000);
});

test("the errors understate net income by $1,691.50", () => {
  assert.equal(netIncome(correct) - netIncome(agent), 169150);
});

test("the prompt does not leak the answers", () => {
  const prompt = buildPrompt();
  for (const word of ["JE-0", "CL-0", "misstatement", "decoy", "audit"]) {
    assert.ok(!prompt.toLowerCase().includes(word.toLowerCase()), word);
  }
});
