#!/usr/bin/env bash
# Empacotador APK do PRUMO (sem Gradle): javac + d8 + aapt2 + zipalign + apksigner.
# Uso: tools/android/build-apk.sh [saida.apk]
# Requer: JDK 17+, Android SDK (ANDROID_HOME ou ANDROID_SDK_ROOT) com
# platforms/android-34 e build-tools (aapt2, d8, zipalign, apksigner).
# Assinatura: usa $PRUMO_KEYSTORE se definido; senão gera/reusa
# tools/android/debug.keystore (chave de teste; ver README desta pasta).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${1:-$ROOT/prumo.apk}"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[ -n "$SDK" ] || { echo "Defina ANDROID_HOME (Android SDK)"; exit 1; }
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
[ -f "$ANDROID_JAR" ] || { echo "Falta $ANDROID_JAR (instale platforms;android-34)"; exit 1; }
BT="$(ls -d "$SDK"/build-tools/*/ | sort -V | tail -1)"
for tool in aapt2 d8 zipalign apksigner; do
  [ -x "$BT$tool" ] || { echo "Falta $BT$tool (instale build-tools)"; exit 1; }
done
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
VERSION_CODE="${PRUMO_VERSION_CODE:-1}"
VERSION_NAME="${PRUMO_VERSION_NAME:-4.2}"
# assets: o jogo inteiro (index, cenas, vendor/, arte/)
mkdir -p "$WORK/assets/www"
cp -R "$ROOT/prototype/." "$WORK/assets/www/"
rm -f "$WORK/assets/www/"*.test.cjs "$WORK/assets/www/balance.cjs" "$WORK/assets/www/choices.cjs"
# compila a casca
mkdir -p "$WORK/classes" "$WORK/dex"
javac -source 17 -target 17 -cp "$ANDROID_JAR" -d "$WORK/classes" \
  "$ROOT/tools/android/app/src/main/java/br/com/prumo/MainActivity.java"
"$BT/d8" --lib "$ANDROID_JAR" --output "$WORK/dex" "$WORK/classes/br/com/prumo/MainActivity.class"
# empacota manifesto + assets, injeta o dex
"$BT/aapt2" link -o "$WORK/unsigned.apk" -I "$ANDROID_JAR" \
  --manifest "$ROOT/tools/android/app/src/main/AndroidManifest.xml" \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -A "$WORK/assets"
(cd "$WORK/dex" && zip -q "$WORK/unsigned.apk" classes.dex)
"$BT/zipalign" -f 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
KEYSTORE="${PRUMO_KEYSTORE:-$ROOT/tools/android/debug.keystore}"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias prumo-debug -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=PRUMO debug,O=PRUMO,C=BR" >/dev/null
  echo "Keystore de teste gerado em $KEYSTORE (guarde: sem ele, instalar por cima falha)"
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify "$OUT"
echo "APK pronto: $OUT (versionCode=$VERSION_CODE versionName=$VERSION_NAME)"
