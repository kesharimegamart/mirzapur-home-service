# Test-start checkpoint — 8 December 2026
Opening target: 14 December 2026. This is a staged code update, not a launch acceptance or an assertion of production readiness. No live data written, no flags switched on.

## New code in this release
- Shopping payment approval checks exact recorded payment, unique shopping payment reference and current available quantity, then decrements all order line quantities in a single Firestore transaction. Rules link stock revision to the paid transition. Verify simultaneous approvals and access-call limits in the emulator. Availability is not reserved at quote time: the company must confirm stock before requesting payment; insufficient stock after money received needs actual resolution outside this transaction.
- Verified full-refund recording after the company actually returns money; distinct refund reference lock. Partial refunds and automatic money transfer are not supported. Returned stock is manually reconciled after physical inspection. No refund credit is fabricated.
- Printable payment acknowledgement, not GST tax invoice. Product names are resolved from current catalogue, not an immutable invoice snapshot. GST/tax invoice data and invoice issue process remain outstanding.

## First test sequence
1. Back up console Rules and verify current production settings. Diff and compile firestore-tree-candidate.rules, then use emulator or isolated project. Do not overwrite live Rules until validation succeeds. Firebase console access is owner-controlled.
2. Use isolated test customer A/B and company account. Validate free registration, login/logout, separate admin session, customer/staff boundaries, old subscription plan/ledger, address, service requests, membership, direct-referral payment and renewal. Never mark a fabricated production payment as real.
3. Product draft and active, upload compressed gallery photo, stock zero, max/order, forged quantities, duplicate cart lines, five-item package and quote expiry. Verify photo rendering and public/private pricing.
4. Tree permission-denied after new rules, root initialization, manual side placement, existing IDs, invite ON/OFF, collision and cross-user read denial. No placement or registration reward. Automatic placement and any overflow policy remain outstanding.
5. Isolated checkout test and quotation: request/accept/cancel, customer isolation, manual payment evidence, duplicate UTR, simultaneous approval with insufficient stock, one stock debit, packing/dispatch/delivery, full refund reference uniqueness, payment acknowledgement. Verify no unintended credits. Do not enable live shopping payments until stock reservation/refund/reconciliation and compliance are accepted.
6. Actual catalogue, package selection, tax invoice process, delivery/refund policy and payment reconciliations; no new multi-level payouts until qualified compliance review and trusted implementation. Shared wallet reports currently count only existing verified direct referral entries, not hypothetical shopping commissions.

## Still outstanding
Automatic placement, stock reservations before collecting money, rejected/short/excess payment resolution, cross-service payment reference reconciliation, partial returns, immutable tax invoice, complete new shopping earnings ledger and withdrawal reconciliation, new legally permissible incentive design and automation, current product data, security tests, and release approvals. Existing old records untouched. Keep untested features OFF. No paid cloud service enabled.
