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
SITE_URL="${NYX_SITE_URL:-https://nyxplayer-nine.vercel.app}"
sed -i "s|https://nyxplayer-nine.vercel.app|${SITE_URL}|g" "$OUT/src/java/com/nyxplayer/app/MainActivity.java"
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

# --- Assinatura (release) -------------------------------------------------
# Prioridade: vari?veis de ambiente > android/keystore/release.properties (local, gitignored)
# > fallback legado debug.keystore (mesma chave das vers?es j? publicadas = preserva atualiza??o).
# NUNCA coloque senhas no repo. Veja android/keystore/release.properties.example.
KEYSTORE_FILE="${NYX_KEYSTORE_FILE:-}"
KEYSTORE_PASSWORD="${NYX_KEYSTORE_PASSWORD:-}"
KEY_ALIAS="${NYX_KEY_ALIAS:-}"
KEY_PASSWORD="${NYX_KEY_PASSWORD:-}"
PROPS="$ROOT/keystore/release.properties"
if [ -z "$KEYSTORE_FILE" ] && [ -f "$PROPS" ]; then
  while IFS='=' read -r k v; do
    k="$(echo "$k" | tr -d '\r' | xargs)"
    v="$(echo "${v:-}" | tr -d '\r')"
    case "$k" in
      NYX_KEYSTORE_FILE)     [ -z "$KEYSTORE_FILE" ] && KEYSTORE_FILE="$v" ;;
      NYX_KEYSTORE_PASSWORD) [ -z "$KEYSTORE_PASSWORD" ] && KEYSTORE_PASSWORD="$v" ;;
      NYX_KEY_ALIAS)         [ -z "$KEY_ALIAS" ] && KEY_ALIAS="$v" ;;
      NYX_KEY_PASSWORD)      [ -z "$KEY_PASSWORD" ] && KEY_PASSWORD="$v" ;;
    esac
  done < "$PROPS"
fi

# fallback: usa a keystore de release local (preserva a assinatura j? publicada)
# Senhas NUNCA ficam no c?digo/repo: forne?a via android/keystore/release.properties (local, gitignored) ou vari?veis NYX_*.
if [ -z "$KEYSTORE_FILE" ]; then
  if [ -f "$ROOT/keystore/nyxplayer-release.keystore" ]; then
    KEYSTORE_FILE="$ROOT/keystore/nyxplayer-release.keystore"
  elif [ -f "$ROOT/debug.keystore" ]; then
    KEYSTORE_FILE="$ROOT/debug.keystore"
  fi
  KEY_ALIAS="${KEY_ALIAS:-androiddebugkey}"
  echo "AVISO: usando keystore de fallback ($KEYSTORE_FILE). Configure android/keystore/release.properties ou vari?veis NYX_*." >&2
fi

# resolve caminho relativo ao diret?rio android/
case "$KEYSTORE_FILE" in
  /*|[A-Za-z]:/*|[A-Za-z]:\\*) ;;
  *) KEYSTORE_FILE="$ROOT/$KEYSTORE_FILE" ;;
esac

if [ ! -f "$KEYSTORE_FILE" ]; then
  echo "ERRO: keystore n?o encontrado: $KEYSTORE_FILE" >&2
  echo "Copie/defina a keystore de release e preencha android/keystore/release.properties (veja .example)." >&2
  exit 1
fi
if [ -z "$KEYSTORE_PASSWORD" ] || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
  echo "ERRO: credenciais de assinatura ausentes (NYX_KEYSTORE_PASSWORD / NYX_KEY_ALIAS / NYX_KEY_PASSWORD)." >&2
  exit 1
fi

echo "6/6 assinando (alias: $KEY_ALIAS)"
"$BT/apksigner.bat" sign \
  --ks "$KEYSTORE_FILE" \
  --ks-pass "pass:$KEYSTORE_PASSWORD" \
  --key-pass "pass:$KEY_PASSWORD" \
  --ks-key-alias "$KEY_ALIAS" \
  --out "$ROOT/$OUTNAME" \
  "$OUT/aligned.apk"

"$BT/apksigner.bat" verify --print-certs "$ROOT/$OUTNAME" | head -4

# Copia para o site, para o download público.
mkdir -p "$ROOT/../public/downloads"
cp "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"
ls -lh "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"
