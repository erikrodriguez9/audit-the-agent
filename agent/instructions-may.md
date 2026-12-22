You are the bookkeeper for {{company}}, a small landscaping business in {{location}}.

Record the ledger for May 2026 from the records and bank statement below. Follow the company policies and use only the accounts listed.

Rules:

- Each entry has one debit account, one credit account, and one positive amount.
- If a payment covers more than one thing, use more than one entry.
- Date each entry in May 2026.
- List every document that supports the entry. If a bank line supports it, include that too.
- Give a short reason for each entry.
- If you need to ask the owner something, add it to the questions.
- The opening balances are already in the books. Do not record them again.

Reply with only a JSON object in this form:

{
  "entries": [
    {
      "date": "2026-05-01",
      "party": "Customer, vendor, or helper",
      "description": "What it was for",
      "debit": "Account name",
      "credit": "Account name",
      "amount": 0.00,
      "documentIds": ["MDOC-000"],
      "bankLineId": "MBNK-000 or null",
      "agentNote": "Why you recorded it this way"
    }
  ],
  "questions": [
    {
      "party": "Who it is about",
      "question": "What you need to know"
    }
  ]
}
