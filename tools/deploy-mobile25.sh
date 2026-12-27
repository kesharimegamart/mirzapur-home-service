#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
cd "$work"
git init -q
git fetch -q --depth=1 https://github.com/kesharimegamart/mirzapur-home-service.git 2e6c022d896d93d6189369ea5ffa258f4218c403
git checkout -q FETCH_HEAD -- mhs-functions/event-mobile.js mhs-functions/package.json firebase.json
printf "%s\n" "import {initializeApp} from 'firebase-admin/app';" "initializeApp();" "export {updateEventAgentMobile} from './event-mobile.js';" > mhs-functions/index.js
npm install --prefix mhs-functions --ignore-scripts --no-audit --no-fund
firebase deploy --project mirzapur-home-service --only functions:updateEventAgentMobile
