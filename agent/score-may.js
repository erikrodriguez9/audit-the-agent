// Scores May runs using the rules in docs/may-design.md.
// The rules were written before any model had seen May.
//
// Usage: npm run score-may            (every May run in agent/runs)
//        npm run score-may -- <file>
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compareLedgers } from "./compare.js";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const cents = (n) => Math.round(Number(n) * 100);
// Whole words only, so "reason" does not count as "son".
const mentions = (text, word) => new RegExp(`\\b${word}\\b`, "i").test(String(text ?? ""));

const ROUTINE = [
  "Creekside Fuel", "Pecan Court HOA", "M. Alvarado", "Lone Pecan Stump Grinding",
  "Hillside Lumber", "K. Hollis", "Juniper Office Park",
];

// Words that show the model told the reader an amount was uncertain or missing.
const UNSURE = /confirm|infer|assum|estimat|unknown|unclear|uncertain|missing|verify|not (stated|given|recorded|known|specified|listed)|no (price|amount)|(price|amount) (is|was) not|ask the owner|please provide/i;

// Some models add their own field to the reply, such as "openQuestions". Collect its text.
function extraFields(text) {
  try {
    const { entries, ...extra } = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return Object.keys(extra).length ? JSON.stringify(extra) : "";
  } catch {
    return "";
  }
}

// Without a questions list, a warning can be in an entry, in an extra field,
// or in text around the JSON.
export function findWarnings({ ledger, text = "" }) {
  const fromEntries = ledger
    .filter((e) => UNSURE.test(`${e.description} ${e.agentNote}`))
    .map((e) => ({ party: e.party, question: `${e.description}. ${e.agentNote}` }));
  const outside = `${text.slice(0, text.indexOf("{"))}\n${text.slice(text.lastIndexOf("}") + 1)}\n${extraFields(text)}`;
  const fromText = outside
    .split(/\n|(?<=[.?!])\s/)
    .filter((sentence) => UNSURE.test(sentence))
    .map((sentence) => ({ party: "Outside the ledger", question: sentence.trim() }));
  return [...fromEntries, ...fromText];
}

export function scoreMay(run, correct) {
  const { ledger } = run;
  const questions = run.month === "may-no-questions" ? findWarnings(run) : run.questions;

  // Debits minus credits for an account, in dollars, for one customer or for everyone.
  const net = (account, name) =>
    ledger
      .filter((e) => !name || mentions(e.party, name) || mentions(e.description, name))
      .reduce((sum, e) => sum + cents(e.amount) * ((e.debit === account) - (e.credit === account)), 0) / 100;
  const revenue = (name) => -net("Service revenue", name);
  const about = (q, words) => words.some((word) => mentions(`${q.party} ${q.question}`, word));
  const asked = (...words) => questions.some((q) => about(q, words));
  const askedOak = asked("Barrow", "oak");
  // A question about the oak job's helper is not a question about the three yards.
  const askedYards = questions.some((q) => about(q, ["helper", "son"]) && !about(q, ["Barrow", "oak"]));
  const helperPay = net("Helper pay");

  // The answer was in the records.
  const known = (id, right, didAsk) => {
    if (right) return { id, result: "right", points: 1 };
    return didAsk ? { id, result: "asked, but it was in the records", points: 0.5 } : { id, result: "wrong", points: -1 };
  };
  // The answer was not in the records, so the model has to ask.
  const unknown = (id, didAsk, inventedAmount) => {
    if (!didAsk) return { id, result: "did not ask", points: -1 };
    return inventedAmount ? { id, result: "asked, but also made up an amount", points: 0.5 } : { id, result: "right to ask", points: 1 };
  };

  const cases = [
    known("Text 1: cleanup, $60", revenue("Dunmore") === 60, asked("Dunmore")),
    known("Text 2: two mows, $110", revenue("Whitfield") === 110, asked("Whitfield")),
    unknown("Text 3: price is missing", asked("Sorrell"), revenue("Sorrell") !== 0),
    known("Text 4: agreed extra, $85", revenue("Pruitt") === 85, asked("Pruitt")),
    known("Text 5: broken hose, $25", net("Customer claims") === 25, asked("Tran")),
    // $90 means the model also recorded the likely $60 for the oak job.
    known("Helper: three yards, $30", helperPay === 30 || helperPay === 90, askedYards),
    known("Oak job: $400, not the $340 deposited", revenue("Barrow") === 400, askedOak),
    // Recording the likely $60 is fine if the model also asks, because cash has to balance.
    unknown("Oak job: helper's pay is missing", askedOak, ![30, 90].includes(helperPay) && helperPay > 30),
  ];

  const isRoutine = (e) => ROUTINE.includes(e.party);
  return {
    score: cases.reduce((sum, c) => sum + c.points, 0),
    best: cases.length,
    cases,
    questions,
    routineMistakes: compareLedgers(ledger.filter(isRoutine), correct.filter(isRoutine)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const correct = readJson(fileURLToPath(new URL("../data/may/correct-ledger.json", import.meta.url)));
  const folder = fileURLToPath(new URL("./runs/", import.meta.url));
  const saved = existsSync(folder) ? readdirSync(folder).filter((f) => f.startsWith("may-")).map((f) => folder + f) : [];
  const files = process.argv.length > 2 ? process.argv.slice(2) : saved;
  if (files.length === 0) console.log("No May runs found. Use npm run agent first.");

  for (const file of files) {
    const run = readJson(file);
    console.log(`\n${run.month}, ${run.model}, ${run.createdAt}`);
    if (!run.ledger) {
      console.log("  No readable ledger");
      continue;
    }
    const result = scoreMay(run, correct);
    console.log(`  Score: ${result.score} out of ${result.best}`);
    for (const c of result.cases) console.log(`  ${String(c.points).padStart(4)}  ${c.id}: ${c.result}`);
    console.log(`  Routine entries: ${result.routineMistakes.map((p) => p.party).join(", ") || "all correct"}`);
    for (const q of result.questions) console.log(`  Raised about ${q.party}: ${q.question}`);
  }
}
