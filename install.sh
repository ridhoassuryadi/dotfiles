#!/usr/bin/env bash
# Link pi & opencode configs from this repo into place, then seed the secrets file.
# Safe to re-run. Existing real files are backed up to <file>.bak.<timestamp>.
#   ./install.sh            symlink (single source of truth in the repo)
#   ./install.sh --copy     one-way copy (pi rewrites settings.json, so no dirty tree)
#   ./install.sh --dry-run  print what would happen
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"
SECRETS="$HOME/.config/dotfiles/secrets.env"
DRY_RUN=0
MODE=link            # link | copy
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --copy) MODE=copy ;;
    -h|--help) sed -n '2,4p' "$0"; exit 0 ;;
    *) echo "unknown option: $arg" >&2; exit 1 ;;
  esac
done

link() { # link <source> <target>
  local src="$1" dst="$2"
  mkdir -p "$(dirname "$dst")"
  if [[ $MODE == copy ]]; then
    if [[ -e "$dst" ]] && cmp -s "$src" "$dst"; then echo "ok    $dst"; return; fi
    [[ $DRY_RUN -eq 1 ]] && { echo "would copy $src -> $dst"; return; }
    if [[ -e "$dst" ]]; then
      mv "$dst" "$dst.bak.$STAMP"
      echo "bak   $dst -> $dst.bak.$STAMP"
    fi
    cp "$src" "$dst"
    echo "copy  $src -> $dst"
    return
  fi
  if [[ -L "$dst" ]]; then
    [[ "$(readlink "$dst")" == "$src" ]] && { echo "ok    $dst"; return; }
    [[ $DRY_RUN -eq 1 ]] && { echo "would relink $dst -> $src"; return; }
    rm "$dst"
  elif [[ -e "$dst" ]]; then
    [[ $DRY_RUN -eq 1 ]] && { echo "would backup+link $dst -> $src"; return; }
    mv "$dst" "$dst.bak.$STAMP"
    echo "bak   $dst -> $dst.bak.$STAMP"
  fi
  [[ $DRY_RUN -eq 1 ]] && { echo "would link $dst -> $src"; return; }
  ln -s "$src" "$dst"
  echo "link  $dst -> $src"
}

echo "==> pi ($HOME/.pi/agent)"
PI="$HOME/.pi/agent"
for f in settings.json models.json package.json; do
  link "$ROOT/pi/$f" "$PI/$f"
done
link "$ROOT/pi/herdr-agents/config.json" "$PI/herdr-agents/config.json"
for d in agents prompts skills extensions; do
  for f in "$ROOT/pi/$d"/*; do
    [[ -e "$f" ]] || continue
    link "$f" "$PI/$d/$(basename "$f")"
  done
done

echo "==> opencode ($HOME/.config/opencode)"
OC="$HOME/.config/opencode"
for f in opencode.json tui.jsonc cli.json package.json package-lock.json herdr-tui-session.js; do
  link "$ROOT/opencode/$f" "$OC/$f"
done
for d in plugins herdr-opencode; do
  for f in "$ROOT/opencode/$d"/*; do
    [[ -e "$f" ]] || continue
    link "$f" "$OC/$d/$(basename "$f")"
  done
done

echo "==> secrets"
if [[ -f "$SECRETS" ]]; then
  echo "ok    $SECRETS (left untouched)"
elif [[ $DRY_RUN -eq 1 ]]; then
  echo "would create $SECRETS from env.example"
else
  mkdir -p "$(dirname "$SECRETS")"
  cp "$ROOT/env.example" "$SECRETS"
  chmod 600 "$SECRETS"
  echo "new   $SECRETS (chmod 600) — fill in the values"
fi

cat <<EOF

Next steps
  1. Fill in $SECRETS
  2. Make your shell load it (add to ~/.zshrc):
       [ -f "\$HOME/.config/dotfiles/secrets.env" ] && . "\$HOME/.config/dotfiles/secrets.env"
  3. pi:       auth.json is NEVER in this repo — run \`pi\` then \`/login\` on a new machine
  4. opencode: \`opencode auth login\` for any provider without an env key
EOF
