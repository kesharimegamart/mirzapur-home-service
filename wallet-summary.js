// One read-only calculation for the existing verified referral ledger.
// Do not include test records, projected commissions or unapproved new credit types.
export function walletPaise(d){if(typeof d.amount!=='number'||!Number.isFinite(d.amount)||d.amount<0)throw Error('Invalid ledger amount');const p=Math.round(d.amount*100);if(!Number.isSafeInteger(p))throw Error('Invalid ledger paise');return p}
export function walletSum(rows){let n=0;for(const d of rows){n+=walletPaise(d);if(!Number.isSafeInteger(n))throw Error('Ledger total out of range')}return n}
export function walletSummary(ledger,requests){const credits=ledger.filter(d=>d.type==='referral_credit'),withdrawals=requests.filter(d=>['pending','approved','paid'].includes(d.status));const earned=walletSum(credits),reserved=walletSum(withdrawals);return {credits,withdrawals,earned,reserved,balance:earned-reserved}}
