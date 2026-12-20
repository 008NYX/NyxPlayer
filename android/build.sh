#!/usr/bin/env bash
# Compila e assina o APK do NyxPlayer sem Gradle.
# Uso: ./build.sh [phone|tv|all]
#   phone -> NyxPlayer.apk    (celular e tablet)
#   tv    -> NyxPlayer-TV.apk (TV Box e Android TV, navegável pelo controle)
#   all   -> compila os dois e atualiza os metadados de atualização
# Requer: JDK 17+, Python 3, Android SDK com build-tools 35.0.0 e platforms/android-34.
#
# Versão: lida de android/version.properties (VERSION_CODE, VERSION_NAME, VERSION_NOTES).
# Pode ser sobrescrita por NYX_VERSION_CODE, NYX_VERSION_NAME e NYX_RELEASE_NOTES.
# Assinatura: SEMPRE com a keystore de release (a mesma das versões publicadas).
# Configure android/keystore/release.properties (local, gitignored) ou variáveis NYX_*.
set -euo pipefail

VARIANT="${1:-phone}"
if [ "$VARIANT" = "all" ]; then
  bash "$0" phone
  bash "$0" tv
  exit 0
fi
if [ "$VARIANT" != "phone" ] && [ "$VARIANT" != "tv" ]; then
  echo "Uso: ./build.sh [phone|tv|all]" >&2
  exit 1
fi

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

# --- Versão ----------------------------------------------------------------
VERSION_CODE="${NYX_VERSION_CODE:-}"
VERSION_NAME="${NYX_VERSION_NAME:-}"
VERSION_NOTES="${NYX_RELEASE_NOTES:-}"
VERSION_FILE="$ROOT/version.properties"
if [ -f "$VERSION_FILE" ]; then
  while IFS='=' read -r k v || [ -n "$k" ]; do
    k="$(echo "$k" | tr -d '\r' | xargs)"
    v="$(echo "${v:-}" | tr -d '\r')"
    case "$k" in
      VERSION_CODE)  [ -z "$VERSION_CODE" ] && VERSION_CODE="$v" ;;
      VERSION_NAME)  [ -z "$VERSION_NAME" ] && VERSION_NAME="$v" ;;
      VERSION_NOTES) [ -z "$VERSION_NOTES" ] && VERSION_NOTES="$v" ;;
    esac
  done < "$VERSION_FILE"
fi
if ! [[ "$VERSION_CODE" =~ ^[0-9]+$ ]] || [ "$VERSION_CODE" -lt 1 ]; then
  echo "ERRO: VERSION_CODE inválido (use inteiro >= 1 em android/version.properties)." >&2
  exit 1
fi
if [ -z "$VERSION_NAME" ]; then
  echo "ERRO: VERSION_NAME ausente (android/version.properties)." >&2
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

echo "1/7 recursos"
"$BT/aapt2.exe" compile --dir "$OUT/src/res" -o "$OUT/res.zip"

echo "2/7 manifesto e recursos (versão $VERSION_NAME / código $VERSION_CODE)"
"$BT/aapt2.exe" link \
  -o "$OUT/base.apk" \
  -I "$PLATFORM" \
  --manifest "$MANIFEST" \
  -R "$OUT/res.zip" \
  --java "$OUT/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay

echo "3/7 compilando Java"
javac --release 17 -encoding UTF-8 -classpath "$PLATFORM" -d "$OUT/classes" \
  $(find "$OUT/src/java" "$OUT/gen" -name '*.java')

echo "4/7 gerando classes.dex"
"$BT/d8.bat" --lib "$PLATFORM" --min-api 24 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

python "$ROOT/tools/add_dex.py" "$OUT/base.apk" "$OUT/dex/classes.dex"

echo "5/7 alinhando"
"$BT/zipalign.exe" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

# --- Assinatura (release) -------------------------------------------------
# Prioridade: variáveis de ambiente > android/keystore/release.properties (local, gitignored).
# NUNCA coloque senhas no repo. Veja android/keystore/release.properties.example.
KEYSTORE_FILE="${NYX_KEYSTORE_FILE:-}"
KEYSTORE_PASSWORD="${NYX_KEYSTORE_PASSWORD:-}"
KEY_ALIAS="${NYX_KEY_ALIAS:-}"
KEY_PASSWORD="${NYX_KEY_PASSWORD:-}"
PROPS="$ROOT/keystore/release.properties"
if [ -z "$KEYSTORE_FILE" ] && [ -f "$PROPS" ]; then
  while IFS='=' read -r k v || [ -n "$k" ]; do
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

if [ -z "$KEYSTORE_FILE" ]; then
  echo "ERRO: keystore de release não configurada. Preencha android/keystore/release.properties (veja .example) ou defina NYX_*." >&2
  exit 1
fi

# resolve caminho relativo ao diretório android/
case "$KEYSTORE_FILE" in
  /*|[A-Za-z]:/*|[A-Za-z]:\\*) ;;
  *) KEYSTORE_FILE="$ROOT/$KEYSTORE_FILE" ;;
esac

if [ ! -f "$KEYSTORE_FILE" ]; then
  echo "ERRO: keystore não encontrada: $KEYSTORE_FILE" >&2
  exit 1
fi
if [ -z "$KEYSTORE_PASSWORD" ] || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
  echo "ERRO: credenciais de assinatura ausentes (NYX_KEYSTORE_PASSWORD / NYX_KEY_ALIAS / NYX_KEY_PASSWORD)." >&2
  exit 1
fi

echo "6/7 assinando (alias: $KEY_ALIAS)"
"$BT/apksigner.bat" sign \
  --ks "$KEYSTORE_FILE" \
  --ks-pass "pass:$KEYSTORE_PASSWORD" \
  --key-pass "pass:$KEY_PASSWORD" \
  --ks-key-alias "$KEY_ALIAS" \
  --out "$ROOT/$OUTNAME" \
  "$OUT/aligned.apk"

"$BT/apksigner.bat" verify --print-certs "$ROOT/$OUTNAME" | head -4

# Impede publicar um APK com assinatura diferente da já usada pelos usuários
# (o Android só instala atualização por cima se a assinatura for a mesma).
CERT_FILE="$ROOT/release-cert.sha256"
if [ -f "$CERT_FILE" ]; then
  EXPECTED_CERT="$(tr -d '[:space:]' < "$CERT_FILE" | tr 'A-F' 'a-f')"
  ACTUAL_CERT="$("$BT/apksigner.bat" verify --print-certs "$ROOT/$OUTNAME" | grep -i 'certificate SHA-256 digest' | head -1 | sed 's/.*: *//' | tr -d '[:space:]' | tr 'A-F' 'a-f')"
  if [ -n "$EXPECTED_CERT" ] && [ "$ACTUAL_CERT" != "$EXPECTED_CERT" ]; then
    rm -f "$ROOT/$OUTNAME"
    echo "ERRO: a keystore configurada gerou um certificado diferente do certificado de release do NyxPlayer." >&2
    echo "Use a mesma keystore das versões publicadas (certificado esperado: $EXPECTED_CERT)." >&2
    exit 1
  fi
fi

# Copia para o site, para o download público.
mkdir -p "$ROOT/../public/downloads"
cp "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"
ls -lh "$ROOT/$OUTNAME" "$ROOT/../public/downloads/$OUTNAME"

echo "7/7 atualizando metadados de atualização"
APK_SHA="$(sha256sum "$ROOT/../public/downloads/$OUTNAME" | awk '{print $1}')"
APK_SIZE="$(stat -c%s "$ROOT/../public/downloads/$OUTNAME")"
python "$ROOT/tools/update_release_meta.py" \
  --file "$ROOT/../src/data/appReleases.json" \
  --variant "$VARIANT" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --sha256 "$APK_SHA" \
  --size "$APK_SIZE" \
  --notes "$VERSION_NOTES"
