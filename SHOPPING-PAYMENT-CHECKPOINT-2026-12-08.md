# Shopping payment checkpoint — 8 December 2026

- Company must enter actual received rupees; only exact quoted amount can be approved. Integer paise validation rejects blank, malformed, under/over, zero and exponent inputs. Eleven isolated synthetic cases passed. This is manual evidence reconciliation, not automatic bank verification.
- Quote checks active stock, current catalogue unit price, quantity limit and line amount. Candidate Firestore rules additionally revalidate the cart against current catalogue and package allowlist when issuing quote. Candidate is not published or compiler/emulator-tested.
- No live customer data, payment flags, wallet balances or production rules changed. No payment is sent. No stock reservation, cross-service payment lock or partial refund workflow is claimed. Keep new real payments OFF until reservation, actual reconciliation, refund controls and security acceptance are completed.
