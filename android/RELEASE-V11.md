# Mirzapur Catering & Events — V11 acceptance scope

## Native Android changes
- Customer/Team venue month calendar reads the published active/ready venue and live slot document IDs from Firestore. Red if either half is reserved, green only after a successful server response, gray when unverified. No customer names are returned by this calendar. Team records remain role-filtered.
- New venue detail, gallery, calendar, video links; menu remains photo-free and sale item/plate rates remain hidden in customer screens.
- Team area has independent calendar, records, booking, and management navigation. Native booking form has date span, daily menu notes, native quote imports, facilities, utensil quantities, generator terms, original/negotiated totals, advance, due date, and status. Owner editing releases/reserves locks in one transaction and preserves creator and payment history. Staff cannot edit other records.
- Owner management pages: venue settings, facility/rate/event definitions, gallery, private/public catering catalogue, menu categories and order, staff/labour rates, profit margin, upgrades, master service rates, enquiries, team access, password reset, and WhatsApp settings. Existing database paths and project are unchanged. Owner-only expense lines remain in private booking history.

## Test boundaries
- Public pricing engine fixture tests cover live catalogue, occupied date, closed date, error/failure handling, extras snapshot, photos, and quote price. Android build and UI smoke test use emulated customer/login screens, not a real owner account or production writes.
- Actual signed APK must be exercised on a real device with the user's Owner/Manager/Agent accounts. Verify venue edit, catalogue publication, team provisioning/reset, booking save/edit/cancel, multi-day locking, payment and expense writes against authorized test records before calling the entire app production-certified.
- The website supports specialized timing and advanced inline booking controls. The native app uses a full-day reservation for new bookings, with editable times and per-day menus for up to five days. Detailed management functionality is native, but exact feature parity with every website workflow is not asserted until the acceptance checks are completed.
- Existing website deployment, production data, rules, and application signing identity are unchanged.
