# Development checkpoint — 5 December 2026
Owner requested to pause feature development here and resume gradually with testing. Public launch target: 14 December 2026.

## Current release
- Production domain: https://gomirzapurhomeservice.com/
- Firebase project mirzapur-home-service, Spark; latest launch-readiness Firestore rules published successfully by owner (screenshot at 09:39 IST). Do not change rules for notice styling.
- PR #4 immediate referral merged; PR #5 launch-readiness merged f96a27ee84a98ede7eb5e773d233fbd7c1536ab5; PR #6 highlighted notices merged db554a20016f41e4d932e42a6e5c177e6a65c8a5; PR #7 login popup merged c86578aee782914d16e350e8f821198844a6bc4d. Latest popup mobile verification pending.
- Current plans: Basic ₹399/15 services, Silver ₹499/20, Gold ₹599/25, Platinum ₹699/30; all 30 days. Single delivery ₹60. Direct referral 10% on eligible verified subscription payments, minimum withdrawal ₹500.
- Dashboard design approved; preserve it. Admin operations page contains Notice, Attendance and manual Backup. Notice now opens as dismissible popup, customer amber and staff red, bell reopens, no repeat for same notice revision within signed-in tab, fresh login after logout opens again. Admin preview added. Customer announcement for 14 December launch was saved and visibly confirmed before popup change.

## Verified
- Admin and staff/customer dashboards load, separate staff and customer block/restore tested earlier.
- Referral sync: 5 codes, 2 profiles, 0 failures; inactive referred test customer visibly appears before payment. New registration without sync still needs testing.
- Staff first verified customer credited in prior test; existing salary ₹9000, target 40, bonus ₹1000 at target, extra ₹100 above target, current verified count 1. Attendance present for test staff on 5 Dec saved and visible on staff dashboard; salary unchanged.
- Staff notice displayed (owner confirmed); customer launch notice displayed (screenshot); popup version not yet checked on device.
- Staff-specific salary policy verified directly in staff-admin.html and firestore.rules: staffMonths document ID is staff UID + month. Admin can set separate Salary, Target, Bonus and Extra per customer for every staff member/month. Current/future unpaid terms editable; existing past terms locked in UI; paid records locked. No automatic rollover of terms. Staff can read own monthly terms; only admin can write. Salary payment recorded manually after month closes. Attendance does not deduct salary automatically.

## Resume in this order
1. Verify customer and staff login popup (close, bell, no repeated popup on refresh, new login/new notice opens). Disable staff test notice after testing.
2. Refresh Admin Customers and sync referral index; check legacy ID repair; do not delete or merge records without review.
3. Fresh test customer via short referral and staff links; immediate unpaid referral without sync; verified payment commission and staff first sale only; commission ON/OFF; renewal carryover.
4. Cash-only higher-plan upgrade, quote/rounding/expiry/revision guard, quotas and exact actual payment. Stacked validity upgrades intentionally blocked pending clear valuation policy. UPI not available for upgrades. No payment gateway.
5. Single delivery, service request completion, history, withdrawal min and balance/race protections (Admin records request and manually confirms actual transfer, no customer direct submission), staff monthly terms/bonus/extra, archive safeguards and activity tracking.
6. Notice audience isolation, attendance history, manual JSON export (sensitive records; not full database/Auth backup, not atomic, no restore), share preview on WhatsApp, mobile testing, rules/security and owner policy review, test data cleanup with financial history preserved.
7. Launch only after required acceptance. No false actual-payment records.

Do not change plan prices, active balances, paid salary, existing notices or production data just to test. Keep all testing clearly marked and do not publish real personal/financial records to GitHub. This checkpoint is a project note, not proof of end-to-end testing.
