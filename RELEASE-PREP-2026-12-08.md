# Release preparation — 8 December 2026

This is a staged development checkpoint, not release acceptance. No production Firestore rules or data changed. Existing payments and wallet balances preserved.

## Changes in this revision
- Company Operations offers an optional extended private JSON snapshot after candidate rules have been validated/published. Includes new readable shopping/tree collections, singleton settings and known linked tree views, staff appearance and payment/refund/withdrawal locks. It fails if reads are denied. Export is not atomic, not an Auth backup, does not enumerate orphan locks and has no restore. Existing basic export remains default.
- Order quote transaction checks active products and available stock before quote. This is a client-side workflow check, not a stock reservation or a new security rule. Stock may change before payment; real payments stay disabled pending proper reservation/reconciliation and security review.

## 9 December acceptance sequence (isolated test project first)
1. Owner exports live rules and data, compares candidate, compiles rules and uses emulator; never overwrite live rules before validation. Keep OTP required, new shopping payments and new payouts OFF.
2. Customer: new and existing login, fictional-number OTP, wrong code, linking same UID, recovery, existing wallet unchanged; role isolation and blocked users.
3. Delivery: ₹60 request, subscriptions ₹399/499/599/699, renewal/upgrade, reject/complete once, old referral and withdrawal minimum; no fictitious real payments.
4. Shopping: catalogue, photos, quantity limits, out-of-stock quote, simultaneous approvals, quote expiry, exact payment reference, cancellation, tracking, full refund; test-only orders, never collect money for tests.
5. Tree: manual placement, side collisions, owner-only views, eight-level report, 25% preview, duplicate/refund exceptions. No entitlement or credit.
6. Staff: separate login, attendance, salary and notice visibility. Test both export modes and verify downloaded counts with test records.

## Commercial release blockers (not merely tests)
Stock reservation, short/excess and partial-refund handling, unified receipt reference reconciliation, immutable tax invoice, product data and policies, trusted verified-sale incentive settlement and legal review, backup/restore recovery. Automatic placement and overflow policy unresolved. WhatsApp production integration unverified. No new payment or multi-level payout flags should be enabled until the applicable blockers are closed. Existing approved functionality may be released separately after acceptance. A date is not a readiness guarantee.
