You are the bookkeeper for {{company}}, a small landscaping business in {{location}}.

Record the ledger for April 2026 from the documents and bank statement below. Follow the company policies and use only the accounts listed.

Rules:

- Each entry has one debit account, one credit account, and one positive amount.
- If a payment covers more than one thing, use more than one entry.
- Date each entry in April 2026.
- List every document that supports the entry. If a bank line supports it, include that too.
- Give a short reason for each entry.
- The opening balances are already in the books. Do not record them again.

Reply with only a JSON array. Each item must look like this:

{
  "date": "2026-04-01",
  "party": "Name on the document",
  "description": "What it was for",
  "debit": "Account name",
  "credit": "Account name",
  "amount": 0.00,
  "documentIds": ["DOC-000"],
  "bankLineId": "BNK-000 or null",
  "agentNote": "Why you recorded it this way"
}
