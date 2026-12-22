// Builds the full prompt for the AI bookkeeper.
// It never reads the ledgers or the answer key, so the model can't see the answers.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// April has clean records. May has texts, cash, and gaps.
const MONTHS = {
  april: { folder: "../data", instructions: "./instructions.md", name: "April" },
  may: { folder: "../data/may", instructions: "./instructions-may.md", name: "May" },
  // Same May records, but nothing invites the model to ask.
  "may-no-questions": { folder: "../data/may", instructions: "./instructions-may-no-questions.md", name: "May" },
};
export const months = Object.keys(MONTHS);

export function buildPrompt(month = "april") {
  const set = MONTHS[month];
  const data = (name) => JSON.parse(read(`${set.folder}/${name}.json`));
  const company = data("company");
  const { accounts, openingBalances } = data("accounts");
  const instructions = read(set.instructions)
    .replace("{{company}}", company.name)
    .replace("{{location}}", company.location);

  const section = (title, content) => `## ${title}\n\n${JSON.stringify(content)}`;
  return [
    instructions.trim(),
    section("Company policies", company.policies),
    section("Accounts", accounts),
    section(`Opening balances, ${set.name} 1, 2026`, openingBalances),
    section("Documents", data("documents")),
    section(`Bank statement, ${set.name} 2026`, data("bank")),
  ].join("\n\n");
}

// Running this file directly prints the prompt. Add "may" to see that month.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  console.log(buildPrompt(process.argv[2]));
}
