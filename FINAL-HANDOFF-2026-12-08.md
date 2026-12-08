# Mirzapur Home Service — final development checkpoint, 8 December 2026

Owner Vinay's instruction: from 9 December, start by creating test customer IDs; focus on live acceptance, not adding unrelated features. Opening target: 14 December 2026, limited to verified features.

## Saved source and deployment evidence
- Website: https://gomirzapurhomeservice.com/
- Source checkpoint: 5376684931f501170fbd56a8ec7aae3794deb6b0
- Isolated acceptance 48052710449: success; Pages deployment 48052709428: success.
- Prior user Cloud Shell screenshots: autoPlaceFreeRegistration and recoverFreeRegistrations deployed in asia-south1; initializeFreeRegistration deployed; candidate Firestore rules successfully released (8 Dec). Tree side registration ON. This is screenshot evidence, not independent cloud inspection.
- Owner's live screenshots: customer MHS-C0002 successfully receives a new free LEFT registration MHS-C0007; automatic ID and placement confirmed; no commission credited for joining. Admin customer detail displays the LEFT tree and recorded wallet; synthetic ₹599/₹699 matching returns ₹119.80 nominal, ₹100 right carry, ₹249.60 total including direct reserve, within ₹324.50 maximum. No real settlement from test.
- Customer registration requires verified matching phone credentials in published candidate rules. OTP autofill is browser-dependent; manual OTP works in design; real SMS test remains. Registration receipt and sponsor network use live listeners. Existing customer login remains separate.
- Admin: single login, plans, customer management, service requests, shopping catalogue, product price/discount/stock/cost/photo, editable item package prices, orders, refunds, wallet and reports, tree, backup, and review dashboard. Existing recorded referral ledger is separate from projected new matching commission.
- Delivery defaults Basic ₹399/15, Silver ₹499/20, Gold ₹599/25, Platinum ₹699/30, 30 days; single delivery ₹60 default. Item package initial editable prices ₹999/2499/4999/9999. Catalogue shown empty in owner screenshot; do not fabricate products or stock.

## Next live acceptance, beginning 9 December
1. In a separate test customer session use a controlled real phone number, consent, verify OTP; confirm no account without correct OTP. Try manual entry from another device. Do not share OTP in chat.
2. Verify actual generated ID and tree receipt without navigation; create LEFT and RIGHT test referrals via sponsor link; verify sponsor live updates and no joining credit. Test repeat branch only if necessary; avoid uncontrolled real registrations.
3. Verify company reports, customer privacy, old login, wallet consistency and direct payment approval using controlled test process. No fabricated UTR or live money just to test.
4. Add genuine product data in draft; verify package prices, stock, cart, quote, cancellation, payment evidence, delivery and refund in safe test environment. Real purchases only when merchant verification and operations ready.
5. Check live launch settings, rules and backup; verify no test-only checkout or unfinished payout feature exposed as live on opening. Review production data backup separately.

## Known unfinished items / no claim of full readiness
- New recordTreeHistory function code and emulator tests passed, not deployed to production. It records prospective revisions only, not prior history. No verified historic baseline. Optional owner deployment after review; see TREE-HISTORY-CHECKPOINT-2026-12-08.md.
- Actual new 1:1/25% commission settlement and automatic wallet credit remain unimplemented and disabled. Only genuine eligible retail sales, correct net revenue/refunds/taxes, historical attribution, compliance review and trusted idempotent settlement may support any future payment. Do not enable new real payouts from calculation previews. Existing recorded direct ledger stays unchanged.
- Real SMS, RIGHT/spillover, immediate updates and shopping/payment workflows need live acceptance. Actual live settings and production data backup not independently inspected.
- Payment gateway and automated WhatsApp deferred; GST invoice prerequisites unresolved. Opening is conditional on verified scope.
- This file is a project progress checkpoint, not a backup of Firebase customer/payment data. GitHub source is preserved; no private credentials, personal numbers or payment details in this record.
