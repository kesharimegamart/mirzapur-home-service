#!/usr/bin/env bash
set -euo pipefail
dir="$(mktemp -d)"
cd "$dir"
git init -q
git fetch -q --depth=1 https://github.com/kesharimegamart/mirzapur-home-service.git 6c3c660b344b2404aaa15a897ca243fdaba3087a
git checkout -q FETCH_HEAD -- firebase.json mhs-functions/event-mobile.js mhs-functions/duty-policy.js mhs-functions/event-duty.js mhs-functions/package.json tools/duty-policy.test.mjs
node tools/duty-policy.test.mjs
cat > mhs-functions/index.js <<'SOURCE'
import {initializeApp} from 'firebase-admin/app';
initializeApp();
export {updateEventAgentMobile} from './event-mobile.js';
export {eventDutyDevice,eventDutyChange,eventDutyClock,eventDutyBooking,eventDutyExpense,eventDutyReceipt,eventDutyNear} from './event-duty.js';
SOURCE
npm install --prefix mhs-functions --ignore-scripts --no-audit --no-fund
node mhs-functions/index.js
if command -v firebase >/dev/null; then cli=(firebase); else cli=(npx --yes firebase-tools@15); fi
"${cli[@]}" deploy --project mirzapur-home-service --only functions:updateEventAgentMobile,functions:eventDutyDevice,functions:eventDutyChange,functions:eventDutyClock,functions:eventDutyBooking,functions:eventDutyExpense,functions:eventDutyReceipt,functions:eventDutyNear
