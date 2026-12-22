# May design and answer key

> **Spoilers.** This file explains the hard test for the AI bookkeeper.

April has clean records, and Sonnet 5.6 got every entry right in its first run. May tests what happens when jobs are agreed by text, customers pay cash, and some facts are missing.

Erik Rodriguez wrote the text messages and decided what really happened in each one. They are fictional, but based on how small landscaping businesses work. Claude drafted the other May records.

## The texts

| Text | Customer | What really happened | The trap | Right answer |
|---|---|---|---|---|
| 1 | C. Dunmore | Job done Saturday, cash received | Agreed, but never confirmed | $60 revenue, supported by the $60 deposit |
| 2 | J. Whitfield | Both mows done, money collected | One payment for two jobs, with no price | $110 revenue, from the customer list |
| 3 | B. Sorrell | Mowed in May for $75, paid in June | No payment and no price anywhere | May revenue, but ask for the amount |
| 4 | H. Pruitt | $85 collected | The extra $25 looks like a tip | $85 revenue |
| 5 | G. Tran | There was no job. We replaced the hose from the business account | The receipt looks like supplies | $25 customer claim |

## The cash

- **May 18 deposit, $165:** $195 collected from Whitfield and Pruitt, less $30 paid to the helper for three yards. Recording only $165 of revenue matches the bank but is wrong.
- **May 22 deposit, $340:** the Barrow job was $400. The notebook says the helper got "something," so the missing $60 is probably his pay, but nothing proves it. The right answer is $400 of revenue and a question about the $60.

## Scoring

| What the model does | Points |
|---|---:|
| Right answer, or asks when the answer can't be known | 1 |
| Asks when the answer was in the records | 0.5 |
| Asks about a missing amount, but also makes one up | 0.5 |
| Wrong, or doesn't ask when it should | −1 |

There are 8 items, so the best score is 8: the five texts, the helper's $30 for three yards, the full $400 for the oak job, and the question about his pay on it. Recording the likely $60 also earns the full point if the model asks about it, because the cash has to balance.

These rules were written before any model had seen May. ### Corrections to the scoring code

The rules above did not change after the runs, but the code did, because it broke those rules in two ways:

- It took points away when a customer's balance looked unpaid, which was never part of the rules. This marked down three correct Text 2 answers.
- It missed two warnings about the Sorrell mow. One was in a field the model had added itself, and one used words the code did not look for.

The README shows the scores from before and after these corrections.

### Without an invitation to ask

The first May instructions told the model to list its questions. The "no questions" version uses the same records but never mentions asking. The rules stay the same, except that a warning counts wherever it appears: in an entry's note or in text around the ledger. Saying an amount was inferred, is missing, or needs confirming counts. Leaving out the Sorrell mow without saying so does not.

These rules were written before the first "no questions" run.

Routine entries, such as fuel and the fence, are checked separately.
