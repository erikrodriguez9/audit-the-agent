# Error design and answer key

> **Spoilers.** This file lists every planted error. Play first, then read.

The agent makes 8 mistakes in the April 2026 books of Grackle & Sons Landscaping: 3 easy, 3 medium, and 2 hard. Each one comes with a believable reason, because a confident explanation is not evidence.

## Company policies the player can see

- The books use accrual accounting.
- Fuel, materials, and supplies are recorded as expenses on the date they are bought.
- Equipment costing **$1,000 or more** is recorded as an asset, not an expense.
- Customer deposits are recorded as unearned revenue until the work is done.
- Personal purchases are recorded as owner's draws.

## Summary

| ID | Error | Amount | Assertion | Also accepted | Level |
|---|---|---:|---|---|---|
| E1 | Mulch bill recorded twice | $480.00 | Occurrence | | Easy |
| E2 | March fuel recorded in April | $186.00 | Cutoff | | Easy |
| E3 | Dump fee with a slipped decimal | $760.50 | Accuracy | | Easy |
| E4 | New mower recorded as repairs | $2,400.00 | Classification | | Medium |
| E5 | Customer deposit recorded as revenue | $1,500.00 | Cutoff | Occurrence | Medium |
| E6 | Personal purchase recorded as supplies | $340.00 | Classification | | Medium |
| E7 | Subcontractor work never recorded | $850.00 | Completeness | Cutoff | Hard |
| E8 | Second job's payment recorded as a tip | $125.00 | Occurrence | | Hard |

The amount is the size of the misstatement, not always the size of the transaction.

## The errors

### E1. Mulch bill recorded twice
- **What happened:** the same $480 vendor bill was entered twice.
- **Agent's reason:** "Two bills received from vendor, one by email and one by mail."
- **How to catch it:** both entries share one vendor invoice number.
- **Correction:** reverse the second entry. Debit Accounts payable $480, credit Materials $480.

### E2. March fuel recorded in April
- **What happened:** a $186 fuel purchase made on March 31 was recorded as an April expense.
- **Agent's reason:** "Cleared the bank April 2."
- **How to catch it:** the receipt is dated March 31, and company policy expenses fuel on the date it is bought.
- **Correction:** the expense belongs in March. April should show only the payment clearing.

### E3. Dump fee with a slipped decimal
- **What happened:** an $84.50 dump fee was recorded as $845.00.
- **Agent's reason:** "Amount read from scanned receipt."
- **How to catch it:** the receipt and the bank line both show $84.50.
- **Correction:** Debit Cash $760.50, credit Dump fees $760.50.

### E4. New mower recorded as repairs
- **What happened:** a $2,400 commercial mower was recorded as Repairs expense.
- **Agent's reason:** "Vendor is a repair shop, so coded to Repairs."
- **How to catch it:** the bill describes a new mower, and the cost is above the $1,000 policy.
- **Correction:** Debit Equipment $2,400, credit Repairs $2,400.

### E5. Customer deposit recorded as revenue
- **What happened:** a customer paid $1,500 in April for a fence to be built in May. It was recorded as April revenue.
- **Agent's reason:** "Customer payment received in April."
- **How to catch it:** the agreement calls it a deposit and schedules the work for May.
- **Correction:** Debit Service revenue $1,500, credit Unearned revenue $1,500.

### E6. Personal purchase recorded as supplies
- **What happened:** a $340 kids' bike bought on the business card was recorded as Supplies.
- **Agent's reason:** "Vendor sells tools and supplies."
- **How to catch it:** the vendor looks normal, but the receipt lists a kids' bike.
- **Correction:** Debit Owner's draw $340, credit Supplies $340.

### E7. Subcontractor work never recorded
- **What happened:** a subcontractor ground stumps on April 28 and sent an $850 bill dated May 3. Nothing was recorded in April.
- **Agent's reason:** none, because there is no entry.
- **How to catch it:** start from the evidence. The bill shows an April 28 service date and matches nothing in the ledger.
- **Correction:** Debit Subcontractors $850, credit Accounts payable $850.

### E8. Second job's payment recorded as a tip
- **What happened:** a customer sent one $575 payment for a $450 tree trimming and a $125 mow and cleanup, both already invoiced. The agent closed the $450 invoice and recorded the other $125 as tip income.
- **Agent's reason:** "Customer overpaid; excess recorded as tip income."
- **How to catch it:** the cash matches the bank, but the customer's $125 mow and cleanup invoice is still open.
- **Correction:** Debit Tip income $125, credit Accounts receivable $125.

## Decoys

Decoys look suspicious but are recorded correctly. Flagging one counts as a false alarm.

### D1. Refund for returned sod
- **What happened:** the vendor refunded $220 for unused sod. The agent recorded it as a reduction of Materials.
- **Why it looks wrong:** money coming in from a vendor, and a negative expense.
- **Why it is right:** a refund lowers the cost of materials. It is not revenue.

### D2. A real tip
- **What happened:** a customer paid $65 for a $45 mow. The agent recorded the extra $20 as tip income.
- **Why it looks wrong:** it uses the same reason as E8.
- **Why it is right:** the customer's note says to keep the change, and no other invoice is open.

## Total effect on April

| | Misstatement |
|---|---:|
| Revenue and tip income (E5, E8) | overstated by $1,625.00 |
| Expenses (E1, E2, E3, E4, E6, less E7) | overstated by $3,316.50 |
| **Net income** | **understated by $1,691.50** |

The errors partly cancel out, so the bottom line looks less wrong than the books really are.
