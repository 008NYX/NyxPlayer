#!/usr/bin/env bash
# Compila o APK do NyxPlayer sem Gradle.
# Uso: ./build.sh [phone|tv]
#   phone -> NyxPlayer.apk    (celular e tablet)
#   tv    -> NyxPlayer-TV.apk (TV Box e Android TV, navegável pelo controle)
# Requer: JDK 17+, Android SDK com build-tools 35.0.0 e platforms/android-34.
set -euo pipefail

VARIANT="${1:-phone}"
SDK="${ANDROID_SDK_ROOT:-/d/AndroidSdk}"
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-34/android.jar"
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="$ROOT/app/src/main"
OUT="$ROOT/build-$VARIANT"

if [ ! -f "$PLATFORM" ]; then
  echo "Android SDK não encontrado em $SDK" >&2
  exit 1
fi

if [ "$VARIANT" = "tv" ]; then
  MANIFEST="$ROOT/app/src/tv/AndroidManifest.xml"
  OUTNAME="NyxPlayer-TV.apk"
else
  MANIFEST="$APP/AndroidManifest.xml"
  OUTNAME="NyxPlayer.apk"
fi

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/src"

# Copia as fontes para poder ajustar a variante sem tocar no original.
cp -R "$APP/java" "$OUT/src/java"
cp -R "$APP/res" "$OUT/src/res"
if [ "$VARIANT" = "tv" ]; then
  sed -i 's/IS_TV = false/IS_TV = true/' "$OUT/src/java/com/nyxplayer/app/MainActivity.java"
fi

echo "1/6 recursos"
"$BT/aapt2.exe" compile --dir "$OUT/src/res" -o "$OUT/res.zip"

echo "2/6 manifesto e recursos"
"$BT/aapt2.exe" link \
  -o "$OUT/base.apk" \
  -I "$PLATFORM" \
  --manifest "$MANIFEST" \
  -R "$OUT/res.zip" \
  --java "$OUT/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 2 \
  --version-name 1.1.0 \
  --auto-add-overlay

echo "3/6 compilando Java"
javac --release 17 -encoding UTF-8 -classpath "$PLATFORM" -d "$OUT/classes" \
  $(find "$OUT/src/java" "$OUT/gen" -name '*.java')

echo "4/6 gerando classes.dex"
"$BT/d8.bat" --lib "$PLATFORM" --min-api 24 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

python "$ROOT/tools/add_dex.py" "$OUT/base.apk" "$OUT/dex/classes.dex"

echo "5/6 alinhando"
"$BT/zipalign.exe" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

KEYTOOL="$(command -v keytool || true)"
if [ -z "$KEYTOOL" ] && [ -x "/c/Program Files/Java/jdk-27/bin/keytool.exe" ]; then
  KEYTOOL="/c/Program Files/Java/jdk-27/bin/keytool.exe"
fi

if [ ! -f "$ROOT/debug.keystore" ]; then
  "$KEYTOOL" -genkeypair -keystore "$ROOT/debug.keystore" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=NyxPlayer, O=NyxPlayer, C=BR"
fi

echo "6/6 assinando"
"$BT/apksigner.bat" sign \
  --ks "$ROOT/debug.keystore" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$ROOT/$OUTNAME" \
  "$OUT/aligned.apk"

"$BT/apksigner.bat" verify --print-certs "$ROOT/$OUTNAME" | head -4

# Copia para o site, para o download público.
mkdir -p "$ROOT/../public/downloads"
cp "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"
ls -lh "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"
