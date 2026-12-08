# Release status — 8 December 2026
- Shopping order support opens configured company WhatsApp on customer action, with order ID and status only. No automated sending, no API token, no production data changes. Four synthetic URL checks passed.
- Added source syntax checker; it must be run along with existing unit/rules acceptance scripts. Local container cannot resolve GitHub or obtain emulator dependencies. GitHub Pages deployment is not an integration test.
- No real GST invoice without verified supplier registration, tax rates, invoice series and billing facts. Payment acknowledgement remains separate. Automated WhatsApp needs owner's business API and templates. Actual financial settlement requires trusted backend with immutable verified sales, historical attribution, refunds, reviewed eligibility, and idempotent ledger. Existing rules/old wallet untouched.
- Test-only release; do not switch live payment/commission flags or publish unvalidated candidate rules.
