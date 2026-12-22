// Builds the full prompt for the AI bookkeeper.
// It never reads the ledgers or the answer key, so the model can't see the answers.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const data = (name) => JSON.parse(read(`../data/${name}.json`));

export function buildPrompt() {
  const company = data("company");
  const { accounts, openingBalances } = data("accounts");
  const instructions = read("./instructions.md")
    .replace("{{company}}", company.name)
    .replace("{{location}}", company.location);

  const section = (title, content) => `## ${title}\n\n${JSON.stringify(content)}`;
  return [
    instructions.trim(),
    section("Company policies", company.policies),
    section("Accounts", accounts),
    section("Opening balances, April 1, 2026", openingBalances),
    section("Documents", data("documents")),
    section("Bank statement, April 2026", data("bank")),
  ].join("\n\n");
}

// Running this file directly prints the prompt.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  console.log(buildPrompt());
}
