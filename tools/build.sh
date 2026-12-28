#!/usr/bin/env bash
set -euo pipefail

# Build the GNOME Shell extension ZIP (ESM, GNOME 45+) from src/.

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
DIST_DIR="$ROOT_DIR/dist"
SRC_DIR="$ROOT_DIR/src"

# tudo o que está em src/, menos o modelo do estilo e o que é compilado na instalação
mapfile -t FILES < <(cd "$SRC_DIR" && find . -type f ! -name '*.tpl.css' ! -name gschemas.compiled -printf '%P\n' | sort)

have() { command -v "$1" >/dev/null 2>&1; }
for cmd in zip python3 glib-compile-schemas; do
  have "$cmd" || { echo "Missing required command: $cmd" >&2; exit 1; }
done

meta() { python3 -c 'import json,sys; m=json.load(open(sys.argv[1])); print(m[sys.argv[2]] if not isinstance(m[sys.argv[2]], list) else "-".join(m[sys.argv[2]]))' "$SRC_DIR/metadata.json" "$1"; }

uuid=$(meta uuid)
version=$(meta version)

# Fail early on a broken schema (the compiled file is never shipped).
glib-compile-schemas --strict --dry-run "$SRC_DIR/schemas"

mkdir -p "$DIST_DIR"
dest="$DIST_DIR/${uuid}.v${version}.shell-extension.zip"
rm -f "$dest"
(cd "$SRC_DIR" && zip -qX "$dest" "${FILES[@]}")

echo "Built: $dest ($(meta shell-version | sed 's/-/, /g'))"
