#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?Android SDK required}"
BT="$(find "$SDK/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
JAR="$SDK/platforms/android-35/android.jar"
if ! test -f "$JAR"; then sdkmanager "platforms;android-35"; fi
mkdir -p out/{gen,classes}
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java out/gen -o out/base.apk out/res.zip
javac --release 8 -encoding UTF-8 -cp "$JAR" -d out/classes Main.java "$(find out/gen -name R.java)"
jar cf out/code.jar -C out/classes .
"$BT/d8" --lib "$JAR" --min-api 24 --output out out/code.jar
cd out
zip -q base.apk classes.dex
"$BT/zipalign" -f 4 base.apk aligned.apk
KEY=$(mktemp -d)
trap 'rm -rf "$KEY"' EXIT
keytool -genkeypair -keystore "$KEY/test.jks" -storepass android -keypass android -alias preview -keyalg RSA -validity 365 -dname "CN=Mirzapur Preview"
"$BT/apksigner" sign --ks "$KEY/test.jks" --ks-pass pass:android --out Mirzapur-Catering.apk aligned.apk
"$BT/apksigner" verify --verbose Mirzapur-Catering.apk
