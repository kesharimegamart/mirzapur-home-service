# 9 December live registration and payment test handoff
8 December 2026. Direct commission settings are now constrained to 0–10% in the candidate rules and admin form; new direct credits cannot exceed the configured rate (half-paise rounding allowance). Existing balances and the saved rate are not changed by source updates. Verify the saved rate is 10% if that is the intended rate; do not overwrite other settings. New retail seller settlement is not exported or enabled and item-package commission is not live. Keep all real payments on the existing approved direct workflow. The tree is not an automatic payout instruction.
## Safe final Firebase changes
From the exact reviewed repository commit, after the isolated acceptance workflow is green:
- firebase deploy --project mirzapur-home-service --config firebase.placement.json --only functions:free-placement:recordTreeHistory
- firebase deploy --project mirzapur-home-service --config firebase.testing.json --only firestore:rules
If either deployment fails, stop; do not overwrite other functions or open wallet security rules.
## Real-ID acceptance (9 December)
1. In Admin, read saved Direct Commission rate, set 10% if intended, save and refresh. No old records are edited.
2. Register with a real consenting user's phone/OTP. Verify unique ID and empty tree. Register LEFT then RIGHT using consented new accounts; verify correct placement, and free registration gives no wallet credit.
3. Use one actual service subscription payment with receipt, confirm it once in Admin and verify the direct referrer's wallet and ledger amount. Refresh; approve cannot repeat. Do not enter false production payments or use actual customer balances for synthetic tests.
4. For ₹60 single delivery, verify request status only and no wallet credit.
5. For eight seller commission calculations use the existing isolated emulator test, not a live payment. Item-package catalogue and actual purchase/payment/fulfilment need separate acceptance.
## Release blocker
Eight-level automatic settlement based on customer tree membership is not implemented. The alternative documented verified retail seller settlement candidate has no production trigger. Do not present projected amounts as live earnings. Required remaining production work includes seller authorization, independent sale contribution evidence, refund/reversal handling and a complete funds reconciliation. Existing direct referral remains available subject to current Firebase settings and real payment verification.