#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/{src,assets}
cp DutyVoice.java TeamPush.java Duty.java AppUpdates.java Ops.java Desk.java Quotes.java Alerts.java PartyBoard.java Main.java Catalogue.java TeamActivity.java OwnerTools.java BookingOptions.java out/src/
cp ../{banquet.webp,party-evening.webp,feast-mobile.webp,catering-mobile.webp,catering-model.mjs,events-model.mjs,meal-schedule.mjs,venue-packages.mjs,master-services.mjs,generator-policy.mjs,catering-customer-services.mjs} engine.mjs booking-rate.mjs out/assets/
echo '<!doctype html><meta charset="utf-8"><script type="module" src="./engine.mjs"></script>' >out/assets/start.html
node quotes-test.mjs
gradle --no-daemon assembleRelease assembleDebug
cp build/outputs/apk/release/*unsigned.apk out/unsigned.apk
cp build/outputs/apk/debug/*.apk out/Mirzapur-Catering.apk
cp "$ANDROID_HOME/build-tools/35.0.0/lib/apksigner.jar" out/



