import { scoreAudit } from "./scoring.js";

const $ = (id) => document.getElementById(id);
const load = (name) => fetch(`data/${name}.json`).then((res) => res.json());

const ASSERTIONS = {
  Occurrence: "It never happened, or it was counted twice.",
  Completeness: "Something is missing from the books.",
  Accuracy: "The amount is wrong.",
  Cutoff: "It is in the wrong month.",
  Classification: "It is in the wrong account.",
};

const GROUPS = [
  { id: "all", label: "All entries" },
  { id: "invoices", label: "Customer invoices" },
  { id: "in", label: "Money in" },
  { id: "out", label: "Bills and spending" },
  { id: "unmatched", label: "Unmatched documents" },
];

// ---------- Data ----------

const [company, ledger, documents, bank] = await Promise.all(
  ["company", "ledger", "documents", "bank"].map(load)
);
const documentById = new Map(documents.map((doc) => [doc.id, doc]));
const bankById = new Map(bank.map((line) => [line.id, line]));

// Documents that no ledger entry points to. This is where missing entries hide.
const linkedIds = new Set(ledger.flatMap((entry) => entry.documentIds));
const unmatched = documents.filter((doc) => !linkedIds.has(doc.id));

// ---------- Game state ----------

const state = {
  view: "software",      // "software" or "desk"
  group: "all",
  selected: null,        // a ledger entry id or an unmatched document id
  opened: new Set(),     // items whose evidence has been opened
  findings: new Map(),   // item id -> assertion
  submitted: false,
};
const checksLeft = () => company.checks - state.opened.size;

// ---------- Helpers ----------

const money = (n) => {
  const text = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2 });
  return `${n < 0 ? "−" : ""}$${text}`;
};
const shortDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function groupOf(entry) {
  if (entry.debit === "Accounts receivable") return "invoices";
  return entry.debit === "Cash" ? "in" : "out";
}

function itemsInGroup(id) {
  if (id === "unmatched") return unmatched;
  return id === "all" ? ledger : ledger.filter((entry) => groupOf(entry) === id);
}

function statusOf(id) {
  if (state.findings.has(id)) return `<span class="mark flagged">Flagged</span>`;
  if (state.opened.has(id)) return `<span class="mark checked">✓ Checked</span>`;
  return "";
}

// ---------- Drawing the screen ----------

function render() {
  const focusedId = document.activeElement?.id;
  document.body.dataset.view = state.view;
  $("view-toggle").textContent = state.view === "software" ? "Desk view" : "Software view";
  $("checks-left").textContent = checksLeft();
  $("finding-count").textContent = state.findings.size;
  $("open-submit").hidden = state.submitted;
  $("workspace").hidden = state.submitted;
  $("results").hidden = !state.submitted;

  $("tabs").innerHTML = GROUPS.map(({ id, label }) => `
    <button type="button" class="tab" id="tab-${id}" data-group="${id}" aria-pressed="${id === state.group}">
      ${label} <span class="tab-count">${itemsInGroup(id).length}</span>
    </button>`).join("");

  $("list").innerHTML = state.view === "software" ? softwareList() : deskList();
  $("detail").innerHTML = detailPanel();
  // Redrawing replaces the buttons, so put keyboard focus back where it was.
  if (focusedId) $(focusedId)?.focus({ preventScroll: true });
}

function softwareList() {
  const items = itemsInGroup(state.group);
  const isDocs = state.group === "unmatched";
  const head = isDocs
    ? ["Document", "Date", "Name", "Type"]
    : ["Entry", "Date", "Name", "Description", "Debit", "Credit", "Amount"];
  const rows = items.map((item) => {
    const cells = isDocs
      ? [shortDate(item.date), item.party, item.type]
      : [shortDate(item.date), item.party, item.description, item.debit, item.credit, money(item.amount)];
    return `<tr data-select="${item.id}" class="${item.id === state.selected ? "selected" : ""}">
      <td><button type="button" class="link" id="item-${item.id}">${item.id}</button></td>
      ${cells.map((cell, i) => `<td class="${head[i + 1].toLowerCase()}">${escapeHtml(cell)}</td>`).join("")}
      <td class="status">${statusOf(item.id)}</td>
    </tr>`;
  });
  return `<table>
    <thead><tr>${head.map((h) => `<th scope="col" class="${h.toLowerCase()}">${h}</th>`).join("")}<th scope="col">Status</th></tr></thead>
    <tbody>${rows.join("")}</tbody>
  </table>`;
}

function deskList() {
  const slips = itemsInGroup(state.group).map((item) => `
    <button type="button" class="slip ${item.id === state.selected ? "selected" : ""}" id="item-${item.id}" data-select="${item.id}">
      <span class="slip-top"><span>${item.id}</span><span>${shortDate(item.date)}</span></span>
      <span class="slip-name">${escapeHtml(item.party)}</span>
      <span class="slip-text">${escapeHtml(item.description ?? item.type)}</span>
      <span class="slip-bottom"><span>${item.amount === undefined ? "" : money(item.amount)}</span>${statusOf(item.id)}</span>
    </button>`);
  return `<div class="folder">${slips.join("")}</div>`;
}

function detailPanel() {
  const id = state.selected;
  if (!id) {
    return `<div class="empty"><h2>Pick something to test</h2>
      <p>Choose an entry to read the agent's reason. Opening its evidence uses one check.</p></div>`;
  }
  const entry = ledger.find((item) => item.id === id);
  const doc = documentById.get(id);
  const summary = entry
    ? `<h2>${escapeHtml(entry.party)}</h2>
       <p class="subhead">${entry.id}, ${shortDate(entry.date)}. ${escapeHtml(entry.description)}</p>
       <table class="journal"><tbody>
         <tr><th scope="row">Debit</th><td>${escapeHtml(entry.debit)}</td><td class="amount">${money(entry.amount)}</td></tr>
         <tr><th scope="row">Credit</th><td>${escapeHtml(entry.credit)}</td><td class="amount">${money(entry.amount)}</td></tr>
       </tbody></table>
       <div class="reason"><h3>Agent's reason</h3><p>${escapeHtml(entry.agentNote)}</p></div>`
    : `<h2>${escapeHtml(doc.party)}</h2>
       <p class="subhead">${doc.id}, ${shortDate(doc.date)}. ${escapeHtml(doc.type)}</p>
       <div class="reason"><h3>No matching entry</h3><p>The agent did not link this document to anything in the ledger.</p></div>`;
  return `<button type="button" class="link back" id="back">Back to the list</button>
    ${summary}${state.opened.has(id) ? evidence(entry, doc) + findingForm(id) : openButton()}`;
}

function openButton() {
  return checksLeft() > 0
    ? `<button type="button" class="button primary wide" id="open-evidence">Open evidence (uses 1 check)</button>`
    : `<p class="notice">You have used all your checks. You can still change findings on items you opened, or submit your audit.</p>`;
}

function evidence(entry, doc) {
  const docs = entry ? entry.documentIds.map((id) => documentById.get(id)) : [doc];
  const line = entry?.bankLineId && bankById.get(entry.bankLineId);
  const papers = docs.map((d) => `
    <article class="paper ${d.type === "Receipt" ? "receipt" : ""}">
      <h4>${escapeHtml(d.type)}${d.number ? ` ${escapeHtml(d.number)}` : ""}</h4>
      <p>${escapeHtml(d.party)}<br>${shortDate(d.date)}, ${d.date.slice(0, 4)}</p>
      <table><tbody>
        ${d.lines.map((l) => `<tr><td>${escapeHtml(l.description)}</td><td class="amount">${money(l.amount)}</td></tr>`).join("")}
        <tr class="total"><td>Total</td><td class="amount">${money(d.total)}</td></tr>
      </tbody></table>
      ${d.note ? `<p class="paper-note">${escapeHtml(d.note)}</p>` : ""}
    </article>`);
  const bankSlip = line
    ? `<table><tbody><tr><td>${shortDate(line.date)}</td><td>${escapeHtml(line.description)}</td><td class="amount">${money(line.amount)}</td></tr></tbody></table>`
    : `<p>No bank line is linked to this item.</p>`;
  return `<div class="evidence"><h3>Evidence</h3><div class="papers">${papers.join("")}
    <article class="paper bank"><h4>Bank statement</h4>${bankSlip}</article></div></div>`;
}

function findingForm(id) {
  const current = state.findings.get(id);
  if (current) {
    return `<div class="finding"><p><strong>Flagged: ${current}.</strong> ${ASSERTIONS[current]}</p>
      <button type="button" class="button quiet" id="remove-finding">Remove finding</button></div>`;
  }
  return `<form class="finding" id="finding-form">
    <fieldset><legend>Is something wrong?</legend>
      ${Object.entries(ASSERTIONS).map(([name, meaning]) => `
        <label><input type="radio" name="assertion" value="${name}" required>
        <span><strong>${name}</strong> ${meaning}</span></label>`).join("")}
    </fieldset>
    <button class="button flag">Flag this item</button>
    <p class="hint">If it looks right, leave it and move on.</p>
  </form>`;
}

// ---------- Results ----------

async function submitAudit() {
  const answerKey = await load("answer-key");
  const flags = [...state.findings].map(([targetId, assertion]) => ({ targetId, assertion }));
  const result = scoreAudit(flags, answerKey);
  // A perfect audit flags every error with the right assertion.
  const best = scoreAudit(answerKey.errors, answerKey).score;

  const outcome = (error) => {
    if (result.caught.includes(error.id)) return ["caught", "Caught"];
    if (result.wrongAssertion.includes(error.id)) return ["wrong", "Wrong assertion"];
    return ["missed", "Missed"];
  };
  const errorRows = answerKey.errors.map((error) => {
    const [className, label] = outcome(error);
    const accepted = [error.assertion, ...error.alsoAccepted].join(" or ");
    return `<li><span class="outcome ${className}">${label}</span>
      <div><h3>${escapeHtml(error.title)}</h3><p>${escapeHtml(error.explanation)}</p>
      <p class="meta">${error.targetId}. ${accepted}, ${error.level}, ${money(error.misstatement)}</p></div></li>`;
  });
  const alarmRows = result.falseAlarms.map((id) => {
    const decoy = answerKey.decoys.find((d) => d.targetId === id);
    const item = ledger.find((e) => e.id === id) ?? documentById.get(id);
    return `<li><span class="outcome missed">False alarm</span>
      <div><h3>${escapeHtml(decoy?.title ?? item.party)}</h3>
      <p>${escapeHtml(decoy?.explanation ?? "The evidence supports how the agent handled this.")}</p>
      <p class="meta">${id}</p></div></li>`;
  });

  state.submitted = true;
  $("results").innerHTML = `
    <h2>You scored ${result.score} out of ${best}</h2>
    <p class="lead">You caught ${result.caught.length} of ${answerKey.errors.length} errors, with
      ${result.falseAlarms.length} false alarm${result.falseAlarms.length === 1 ? "" : "s"}
      and ${state.opened.size} of ${company.checks} checks used.</p>
    <h3 class="section">The agent's errors</h3><ul class="outcomes">${errorRows.join("")}</ul>
    ${alarmRows.length ? `<h3 class="section">Your false alarms</h3><ul class="outcomes">${alarmRows.join("")}</ul>` : ""}
    <button type="button" class="button primary" id="play-again">Play again</button>`;
  render();
  window.scrollTo(0, 0);
  $("results").focus({ preventScroll: true });
}

function resetGame() {
  Object.assign(state, { group: "all", selected: null, submitted: false });
  state.opened.clear();
  state.findings.clear();
  render();
  window.scrollTo(0, 0);
}

// ---------- Player actions ----------

$("view-toggle").addEventListener("click", () => {
  state.view = state.view === "software" ? "desk" : "software";
  try { localStorage.setItem("view", state.view); } catch { /* storage is optional */ }
  render();
});

$("tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-group]");
  if (!tab) return;
  state.group = tab.dataset.group;
  render();
});

$("list").addEventListener("click", (event) => {
  const item = event.target.closest("[data-select]");
  if (!item) return;
  state.selected = item.dataset.select;
  render();
  // On a phone the panel sits below the list, so move to it.
  if (window.matchMedia("(max-width: 900px)").matches) $("detail").scrollIntoView();
});

$("detail").addEventListener("click", (event) => {
  if (event.target.id === "open-evidence" && checksLeft() > 0) {
    state.opened.add(state.selected);
    render();
    $("detail").focus({ preventScroll: true });
  } else if (event.target.id === "remove-finding") {
    state.findings.delete(state.selected);
    render();
    $("detail").focus({ preventScroll: true });
  } else if (event.target.id === "back") {
    const row = $(`item-${state.selected}`) ?? $("tabs");
    row.scrollIntoView({ block: "center" });
    row.focus({ preventScroll: true });
  }
});

$("detail").addEventListener("submit", (event) => {
  event.preventDefault();
  state.findings.set(state.selected, new FormData(event.target).get("assertion"));
  render();
  $("detail").focus({ preventScroll: true });
});

$("open-briefing").addEventListener("click", () => $("briefing").showModal());

$("open-submit").addEventListener("click", () => {
  const n = state.findings.size;
  $("submit-text").textContent =
    `You have ${n} finding${n === 1 ? "" : "s"} and ${checksLeft()} checks left. You can't change anything after this.`;
  $("submit-dialog").returnValue = "";
  $("submit-dialog").showModal();
});

$("submit-dialog").addEventListener("close", () => {
  if ($("submit-dialog").returnValue === "submit") submitAudit();
});

$("results").addEventListener("click", (event) => {
  if (event.target.id === "play-again") resetGame();
});

// ---------- Start ----------

try { if (localStorage.getItem("view") === "desk") state.view = "desk"; } catch { /* storage is optional */ }
$("company").textContent = `${company.name}, April 2026`;
$("briefing-text").textContent =
  `${company.name} is a small landscaping business in ${company.location}. An AI agent recorded its ${ledger.length} April entries, and some are wrong. You have ${company.checks} checks. Each one opens the evidence for one item, and you can only flag what you have opened. Flagging something that is right costs half a point.`;
$("policies").innerHTML = company.policies.map((p) => `<li>${escapeHtml(p)}</li>`).join("");
$("assertions").innerHTML = Object.entries(ASSERTIONS)
  .map(([name, meaning]) => `<div><dt>${name}</dt><dd>${meaning}</dd></div>`).join("");
render();
$("briefing").showModal();
