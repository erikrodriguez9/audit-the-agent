// Compares April AI bookkeeping runs with the correct ledger.
//
// Usage: npm run compare            (every file in agent/runs)
//        npm run compare -- <file>  (one or more files)
//
// It compares net amounts by month, party, and account instead of matching
// entries one by one. Recording a bill and then paying it gives the same result
// as recording a card purchase in one step, so both count as correct.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const cents = (n) => Math.round(Number(n) * 100);

function netAmounts(ledger) {
  const totals = new Map();
  const add = (entry, account, amount) => {
    const key = [String(entry.date).slice(0, 7), entry.party, account].join("|");
    totals.set(key, (totals.get(key) ?? 0) + amount);
  };
  for (const entry of ledger) {
    add(entry, entry.debit, cents(entry.amount));
    add(entry, entry.credit, -cents(entry.amount));
  }
  return totals;
}

// Returns one item for every party with a wrong balance, in dollars.
// Positive amounts are debits and negative amounts are credits.
export function compareLedgers(ledger, correct) {
  const actual = netAmounts(ledger);
  const expected = netAmounts(correct);
  const byParty = new Map();
  for (const key of new Set([...actual.keys(), ...expected.keys()])) {
    const difference = (actual.get(key) ?? 0) - (expected.get(key) ?? 0);
    if (difference === 0) continue;
    const [month, party, account] = key.split("|");
    if (!byParty.has(party)) byParty.set(party, []);
    byParty.get(party).push({ month, account, difference: difference / 100 });
  }
  return [...byParty].map(([party, accounts]) => ({ party, accounts }));
}

// Running this file directly prints a report.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const correct = readJson(fileURLToPath(new URL("../data/correct-ledger.json", import.meta.url)));
  const folder = fileURLToPath(new URL("./runs/", import.meta.url));
  const saved = existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith(".json")).map((f) => folder + f) : [];
  const files = process.argv.length > 2 ? process.argv.slice(2) : saved;
  if (files.length === 0) console.log("No runs found. Use npm run agent first.");

  for (const file of files) {
    const run = readJson(file);
    console.log(`\n${run.model}, ${run.createdAt}`);
    if (run.month?.startsWith("may")) {
      console.log("  May runs need their own scoring");
      continue;
    }
    if (!run.ledger) {
      console.log("  No readable ledger");
      continue;
    }
    const problems = compareLedgers(run.ledger, correct);
    console.log(`  ${run.ledger.length} entries, ${problems.length} parties with differences`);
    for (const { party, accounts } of problems) {
      console.log(`  ${party}`);
      for (const a of accounts) console.log(`    ${a.month} ${a.account}: off by ${a.difference.toFixed(2)}`);
    }
  }
}
