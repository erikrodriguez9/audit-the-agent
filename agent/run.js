// Asks a Claude model to do the April bookkeeping and saves what it returns.
//
// Usage: npm run agent -- <model> <number of runs>
// Example: npm run agent -- claude-opus-5-6 1
//
// The API key comes from the .env file, which is never committed.
import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildPrompt } from "./build-prompt.js";

// US dollars per million tokens, checked December 22, 2026.
const PRICES = {
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
};
const MAX_TOKENS = 32000; // Caps the length, and so the cost, of each run.
const MAX_RUNS = 10;

const model = process.argv[2];
const runs = Number(process.argv[3] ?? 1);

if (!PRICES[model]) {
  exit(`Choose a model: ${Object.keys(PRICES).join(" or ")}`);
}
if (!Number.isInteger(runs) || runs < 1 || runs > MAX_RUNS) {
  exit(`Choose between 1 and ${MAX_RUNS} runs.`);
}
if (!process.env.ANTHROPIC_API_KEY) {
  exit("No API key found. Add ANTHROPIC_API_KEY to your .env file.");
}

function exit(message) {
  console.error(message);
  process.exit(1);
}

// The model should reply with only a JSON array, but may wrap it in other text.
function readLedger(text) {
  try {
    const ledger = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
    return Array.isArray(ledger) ? ledger : null;
  } catch {
    return null;
  }
}

const client = new Anthropic();
const prompt = buildPrompt();
const promptId = createHash("sha256").update(prompt).digest("hex").slice(0, 12);
const folder = new URL("./runs/", import.meta.url);
mkdirSync(folder, { recursive: true });

let total = 0;
for (let i = 1; i <= runs; i++) {
  console.log(`Run ${i} of ${runs} with ${model}. This can take a few minutes.`);
  const message = await client.messages
    .stream({
      model,
      max_tokens: MAX_TOKENS,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: prompt }],
    })
    .finalMessage();

  const text = message.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const { input_tokens, output_tokens } = message.usage;
  const cost = (input_tokens * PRICES[model].input + output_tokens * PRICES[model].output) / 1e6;
  total += cost;

  const createdAt = new Date().toISOString();
  const ledger = readLedger(text);
  const file = `${model}-${createdAt.replace(/[:.]/g, "-")}.json`;
  // Save every run, even a broken one, because failures are results too.
  const record = { model: message.model, createdAt, promptId, stopReason: message.stop_reason, input_tokens, output_tokens, cost, ledger, text };
  writeFileSync(new URL(file, folder), JSON.stringify(record, null, 2));

  console.log(ledger ? `  ${ledger.length} entries` : `  No readable ledger (stopped because: ${message.stop_reason})`);
  console.log(`  ${input_tokens} tokens in, ${output_tokens} out, about $${cost.toFixed(3)}`);
  console.log(`  Saved to agent/runs/${file}`);
}
console.log(`Total: about $${total.toFixed(2)}`);
