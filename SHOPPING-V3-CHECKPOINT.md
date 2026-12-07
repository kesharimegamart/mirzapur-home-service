# Shopping V3 development checkpoint — 7 Dec 2026

## Status
Staging branch only. Do not merge or deploy to the live site yet. No Firebase rules were published by the assistant. No customer records or financial balances were modified.

- shopping-preview.html: standalone local price/margin demo.
- shopping.html: shared Firebase login, admin-only catalogue editing, category filter, product/package listing and discount, private costing and commission budget, customer-owned test order requests, admin order status transitions. Product orders have a ₹100 minimum each; multi-product cart not implemented. Payment, fulfilment, refunds and new commission credit are not implemented.
- firestore-shopping-candidate.rules: existing repository main rules plus isolated shopProducts, shopProductPrivate and shopOrders matches. Do not publish until existing live rules are backed up and compared, and candidate compiles and passes emulator/access tests. Repository rules may differ from console.
- Draft package commission budget 25%; product budget configurable subject to costs. This is not a payout promise. Existing 10% direct subscription referrals and old wallets stay unchanged.
- Eight-level network display and unified real-money ledger are requirements, not completed. Recruitment-only rewards and mandatory paid joining are excluded. Do not enable multi-level payments without India direct-selling legal review, sustainable margin analysis and trusted transaction processing. Existing sponsor relations must not be silently rewritten into binary placements. Define separate placement policy and migration before coding it.
- Network member income disclosure must be opt-in, purpose-limited and read-only; no phone, address, bank details, wallet writes or access to unrelated accounts. Own ledger needs order ID, eligible amount, source and status, reversal and idempotency. Never duplicate legacy referral payments.
- No new paid plan activated.

## Acceptance before production
1. Compare Firebase Console live rules and candidate; back up original. Compile and run rules tests with customer A, customer B, anonymous, blocked account, active company and ordinary user.
2. Verify anonymous can read active catalogue only; customer cannot read cost/private fields or other orders, forge price, set status, or write catalogue. Test admin atomic pair and nonnegative cost margin enforcement.
3. Verify old login, subscription plans, staff, referral ledger and withdrawals unaffected. Test using isolated fixtures, never false actual payments.
4. Test browser on mobile, page navigation, errors, price changes and concurrent order actions. Confirm final categories, product data, delivery policy and actual tax/expense accounting. Implement cart, stock, payment/refund handling before accepting actual orders.
5. Only then approve release and merge. Do not enable payouts on the basis of this checkpoint.

## Verification done
JavaScript syntax checks for the two HTML files passed. Standalone calculator tested three arithmetic examples and one invalid price. Candidate rules compared against repository main: original prefix and suffix preserved. No Firebase compiler/emulator or browser integration test performed.
