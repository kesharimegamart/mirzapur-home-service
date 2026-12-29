# EMI V15 — staged, not published
Scope: existing installment site only. Preserve all existing customer, booking, service and accounting records.

## Features
- Owner-only per-agent cash limit, including zero to suspend collection and blank to remove limit. Checked in the existing shared cash transaction, including older V3 clients.
- Shared collection query scans accounts in pages of 400 instead of rejecting after 2,000.
- Office deposit corrections use signed additional records, with original amount retained, required reason, optimistic version check and idempotency. Agent and owner balances use net deposits. Correct office records only after checking actual cash/bank receipts.
- Latest non-advance cash installment receipt can be reversed by an active admin, retaining the original and adding a negative audit entry. No UPI or advance reversal, no prior receipt deletion. Prevent reversal if money has already been deposited with office unless reconciled first. This is an accounting-record correction, not a money refund.
- Finalize a completed IST day only. Immutable snapshot, including opening, collections, cash and online office delivery and closing by agent; later adjustments are entered on their actual day. Today remains open.
- Live manual JSON backup was introduced in V14. Database daily backup retained seven days; no change here.

## Release gate
1. Run model/ledger/accounting tests and complete isolated emulator and mobile suite in .github/workflows/emi-acceptance.yml. Never test with production transactions.
2. Deploy only existing EMI functions codebase to mirzapur-home-service using authorized Firebase CLI. Run `bash deploy-emi-v15.sh` in an authorized shell; review output. No rule or data changes. Verify callable names and permissions in Firebase.
3. Publish the reviewed V15 branch to main only after backend deployment and emulator tests pass. Do not publish the UI early.
4. Verify owner/agent/customer logins, roles and displays in authorized accounts without fake money entries; check public installment entry point.
5. In case of technical rollback, do not discard adjustment rows. Keep compatible ledger readers if any reversal has been recorded.

Local syntax and pure model/ledger/accounting tests passed. Live backend deployment and authenticated acceptance testing remain outstanding.
