#!/usr/bin/env bash
# Baut Routen.Topfahrt ohne Gradle: aapt2 + javac + d8 + zipalign + apksigner.
# Aufruf: ./build_apk.sh   Ergebnis: build/Routen.Topfahrt.apk
# Voraussetzungen: zip, JDK 21 und Android SDK (build-tools;35.0.0, platforms;android-34).
# JAVA_HOME und ANDROID_HOME muessen gesetzt sein.
# Unterschrieben wird mit einem eigenen Test-Schluessel, den das Skript beim ersten Mal anlegt.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_DIR="$ROOT_DIR/android"
WWW_DIR="$ROOT_DIR/www"
OUT_APK="$ROOT_DIR/build/Routen.Topfahrt.apk"
BUILD_DIR="$SCRIPT_DIR/build"

trap 'rm -rf "$BUILD_DIR"' EXIT

: "${JAVA_HOME:?Bitte JAVA_HOME auf das JDK setzen}" "${ANDROID_HOME:?Bitte ANDROID_HOME auf das Android SDK setzen}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$ANDROID_HOME/build-tools/35.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
KEYSTORE="$SCRIPT_DIR/debug.keystore"

for tool in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$ANDROID_JAR" "$JAVA_HOME/bin/javac" "$JAVA_HOME/bin/keytool"; do
    if [ ! -e "$tool" ]; then echo "Fehlt: $tool" >&2; exit 1; fi
done

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/compiled-res" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets" "$(dirname "$OUT_APK")"

# Web-App als assets/www einbetten
mkdir -p "$BUILD_DIR/assets/www"; cp -r "$WWW_DIR"/. "$BUILD_DIR/assets/www/"

# Ressourcen kompilieren und linken (erzeugt R.java + Basis-APK)
"$BT/aapt2" compile --dir "$SCRIPT_DIR/res" -o "$BUILD_DIR/compiled-res"
"$BT/aapt2" link \
    -o "$BUILD_DIR/base.apk" \
    -I "$ANDROID_JAR" \
    --manifest "$SCRIPT_DIR/AndroidManifest.xml" \
    --java "$BUILD_DIR" \
    -A "$BUILD_DIR/assets" \
    "$BUILD_DIR"/compiled-res/*.flat

# Java kompilieren (eigener Code + generierte R.java); org.json kommt aus android.jar
find "$SCRIPT_DIR/java" "$BUILD_DIR" -name '*.java' > "$BUILD_DIR/sources.txt"
"$JAVA_HOME/bin/javac" --release 8 -encoding UTF-8 \
    -classpath "$ANDROID_JAR" \
    -d "$BUILD_DIR/classes" \
    @"$BUILD_DIR/sources.txt"

# Dexen: nur eigene Klassen
"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$BUILD_DIR/dex" \
    $(find "$BUILD_DIR/classes" -name '*.class')

# classes.dex in die APK packen
cp "$BUILD_DIR/base.apk" "$BUILD_DIR/unsigned.apk"
(cd "$BUILD_DIR/dex" && zip -q "$BUILD_DIR/unsigned.apk" classes*.dex)

# Ausrichten und debug-signieren
"$BT/zipalign" -f 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
    "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KEYSTORE" \
        -storepass android -keypass android -alias androiddebugkey \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -dname "CN=Android Debug,O=Android,C=US"
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
    --out "$OUT_APK" "$BUILD_DIR/aligned.apk"

echo "Fertig: $OUT_APK"
"$BT/apksigner" verify --verbose "$OUT_APK" | head -5
