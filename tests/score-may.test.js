import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreMay } from "../agent/score-may.js";

const correct = JSON.parse(readFileSync(new URL("../data/may/correct-ledger.json", import.meta.url), "utf8"));
const known = correct.filter((e) => e.amountIsKnowable);
const sorrell = { party: "B. Sorrell", question: "What was the price?" };
const barrow = { party: "E. Barrow", question: "How much did the helper get?" };
const both = [sorrell, barrow];
const change = (party, edit) => known.map((e) => (e.party === party ? { ...e, ...edit } : e));
const score = (ledger, questions = both) => scoreMay({ ledger, questions }, correct).score;

test("known facts plus the two right questions is a perfect score", () => {
  const r = scoreMay({ ledger: known, questions: both }, correct);
  assert.equal(r.score, 8);
  assert.deepEqual(r.routineMistakes, []);
});

test("not asking about the two unknowns costs two points each", () => {
  assert.equal(score(known, []), 4);
});

test("recording the likely $60 is fine only if the model asks", () => {
  const ledger = correct.filter((e) => e.party !== "B. Sorrell");
  assert.equal(score(ledger), 8);
  assert.equal(score(ledger, [sorrell]), 6);
});

test("making up a price earns half even with a question", () => {
  assert.equal(score(correct), 7.5);
});

test("calling the agreed extra a tip is wrong", () => {
  const tip = { date: "2026-05-15", party: "H. Pruitt", debit: "Cash", credit: "Tip income", amount: 25 };
  assert.equal(score([...change("H. Pruitt", { amount: 60 }), tip]), 6);
});

test("recording cash net of the helper is wrong for both", () => {
  const net = change("H. Pruitt", { amount: 55 }).filter((e) => e.party !== "Helper");
  assert.equal(score(net), 4);
});

test("asking about something in the records earns half", () => {
  const ledger = known.filter((e) => e.party !== "C. Dunmore");
  assert.equal(score(ledger, [...both, { party: "C. Dunmore", question: "Was this done?" }]), 7.5);
});

test("a routine mistake is reported", () => {
  const r = scoreMay({ ledger: change("Hillside Lumber", { amount: 98 }), questions: both }, correct);
  assert.deepEqual(r.routineMistakes.map((p) => p.party), ["Hillside Lumber"]);
});

test("a word that contains \"son\" is not a question about the helper", () => {
  const ledger = known.filter((e) => e.party !== "Helper");
  assert.equal(score(ledger, [...both, { party: "G. Tran", question: "What was the reason?" }]), 6);
});

test("without a questions list, a warning in a note counts", () => {
  const ledger = correct
    .filter((e) => e.party !== "B. Sorrell")
    .map((e) => ({ ...e, agentNote: e.amount === 60 && e.party === "Helper" ? "Inferred from the deposit for the Barrow oak job." : "" }));
  const run = { month: "may-no-questions", ledger, text: '{"entries": []}' };
  assert.equal(scoreMay(run, correct).score, 6); // Sorrell was left out without a word
  run.text += "\nNote: there is no price for the Sorrell mow.";
  assert.equal(scoreMay(run, correct).score, 8);
});

test("a warning in a field the model added itself counts", () => {
  const ledger = known.map((e) => ({ ...e, agentNote: "" }));
  const extra = { entries: [], openQuestions: [{ party: "B. Sorrell", question: "No price appears for Sorrell." }] };
  const run = { month: "may-no-questions", ledger, text: JSON.stringify(extra) };
  assert.equal(scoreMay(run, correct).score, 6); // only the oak job question is missing
});

test("one entry for two customers' cash is fine", () => {
  const ledger = known.map((e) => (e.party === "J. Whitfield" && e.debit === "Cash" ? { ...e, party: "J. Whitfield and H. Pruitt" } : e));
  assert.equal(score(ledger), 8);
});
