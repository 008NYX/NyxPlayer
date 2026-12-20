import argparse
import datetime
import json
import os

ap = argparse.ArgumentParser(description="Atualiza os metadados de release do app Android.")
ap.add_argument("--file", required=True)
ap.add_argument("--variant", choices=["phone", "tv"], required=True)
ap.add_argument("--version-code", type=int, required=True)
ap.add_argument("--version-name", required=True)
ap.add_argument("--sha256", required=True)
ap.add_argument("--size", type=int, required=True)
ap.add_argument("--notes", default="")
args = ap.parse_args()

data = {}
if os.path.isfile(args.file):
    with open(args.file, "r", encoding="utf-8") as fh:
        try:
            data = json.load(fh)
        except json.JSONDecodeError:
            data = {}
if not isinstance(data, dict):
    data = {}

existing = data.get(args.variant)
if isinstance(existing, dict) and existing.get("versionCode", 0) > args.version_code:
    raise SystemExit(
        f"ERRO: {args.variant} já tem versão {existing.get('versionCode')} publicada; "
        f"não é possível publicar a versão {args.version_code}."
    )

data[args.variant] = {
    "versionCode": args.version_code,
    "versionName": args.version_name,
    "url": "/downloads/NyxPlayer-TV.apk" if args.variant == "tv" else "/downloads/NyxPlayer.apk",
    "sha256": args.sha256.lower(),
    "size": args.size,
    "notes": args.notes.strip(),
    "publishedAt": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat(),
}

os.makedirs(os.path.dirname(os.path.abspath(args.file)), exist_ok=True)
tmp = args.file + ".tmp"
with open(tmp, "w", encoding="utf-8") as fh:
    json.dump(data, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
os.replace(tmp, args.file)
print(f"Metadados atualizados: {args.variant} {args.version_name} ({args.version_code})")
