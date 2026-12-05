# Launch readiness review — 5 December 2026

## Deployment order
This is a candidate branch, not a live deployment. Back up currently published rules, validate candidate firestore.rules in Firebase Console / emulator, publish only after validation, merge PR, refresh Admin Customers, run Referrals S once to index any repaired legacy ID. Test with explicit test records and never approve fictitious payments as real. Keep existing Spark plan.

## Implemented candidates
- Higher-tier, cash-only upgrade quote: actual last recorded paid price × remaining rounded-up days / purchased days, rounded down to rupees; subtract credit from new price. Example Basic ₹399, 15 of 30 days left, Silver ₹499: credit ₹199, cash due ₹300, remaining days and services carried at approval. Request records source payment revision; Admin revalidates quote against server-stamped request creation time, current settings and active subscription. No automatic money transfer. Same/lower/expired plans, missing history, stacked validity exceeding purchased period, stale payment revision rejected. Stacked renewals and more complex carried-value accounting need owner-approved policy before enabling them. Commission on actual approved amount. Do not accept cash until Admin confirms exact quote.
- Legacy profiles with missing referral code: Admin allocates canonical code and short ID on customer refresh, preserves previous IDs. Run referral sync once afterwards. Duplicate phone records are not merged/deleted.
- Operations panel: Notices for all active customers or staff separately (one current notice per group), manual daily attendance, monthly staff view, no automatic salary deduction, no push alerts.
- Wallet: customer sees withdrawal history and contacts Admin; Admin can record ₹500+ pending withdrawal after fresh ledger checks, one pending request per account, concurrency lock, manual payment confirmation. No direct customer withdrawal submission or automatic bank/UPI transfer. Do not process real withdrawals before end-to-end and concurrency testing.
- Branded link preview: existing homepage WebP artwork exported as share-banner.webp; metadata on home and registration. WhatsApp crawler support/cache must be verified.
- Operations > Backup: admin-controlled JSON snapshot of major readable business collections and selected settings. Contains sensitive information; store securely. Non-atomic, no automatic cloud backup, no Auth credentials, admin account data, staff photos, withdrawal locks or restore tool. It is not a complete disaster-recovery backup.

## Tests required in order
1. Rules compile and access controls: denied unauthenticated writes; cross-customer/staff reads denied; no client activation/commission/attendance/notices updates.
2. Existing registration, short customer/staff referrals without sync, unpaid profile and verified payment; verify no duplicate credit. Test 10% and 0% admin setting, restore intended rate. Existing test users and actual balances must be preserved.
3. Basic payment ₹399, 10% = ₹39.90 eligible credit; first staff sale once; renewal full price, remaining services/days carry, no repeat target.
4. Cash-only upgrade quote, stale quote, expired, higher tier, stacked rejection, rounding boundary, no UPI, actual receipt, exact credit; verify expiry and quotas; test legitimate commission only.
5. ₹60 single delivery, subscription service accept/complete exactly once, rejection, WhatsApp message and service history. Verify fee from settings.
6. Withdrawal minimum, insufficient balance, duplicate pending, concurrency, reject releases reserved amount, actual payment marked paid once, cross-user read denial.
7. Staff monthly target 39/40/41 and bonus/extra; paid salary locked; active/blocked/archived and customer archive with pending/active obligations; inactive tracking. 
8. Notice audience isolation, disable, attendance dates and staff access; confirm salary unchanged.
9. All mobile pages, referral preview, repaired pending ID, export counts and handling. Company policies reviewed by owner, particularly upgrade/refund/medical delivery/privacy. No real payment/receipt simulation in production. Audit test records and archive safely, do not delete financial history. 
10. Launch after end-to-end acceptance. No claim of comprehensive production security audit or regulatory signoff.

## Validation performed
JavaScript syntax checks on patched module scripts. Pure upgrade quote: one expected case plus four rejected cases (same tier, expired, stacked days, missing revision). Firestore brace/string check only, compiler/emulator/live tests not performed in this review. 
