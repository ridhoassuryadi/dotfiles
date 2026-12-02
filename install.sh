#!/usr/bin/env bash
# Link pi & opencode configs from this repo into place, or pull the live ones back in.
# Safe to re-run. Existing real files are backed up to <file>.bak.<timestamp>.
#   ./install.sh              symlink (single source of truth in the repo)
#   ./install.sh --copy       one-way copy repo -> live (pi rewrites settings.json)
#   ./install.sh --sync       live -> repo, with literal credentials redacted
#   ./install.sh --dry-run    print what would happen
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"
SECRETS="$HOME/.config/dotfiles/secrets.env"
PI="$HOME/.pi/agent"
OC="$HOME/.config/opencode"
DRY_RUN=0
MODE=symlink         # symlink | copy | sync

PI_FILES=(settings.json models.json package.json herdr-agents/config.json)
PI_DIRS=(agents prompts skills extensions)
OC_FILES=(opencode.json tui.jsonc cli.json package.json package-lock.json herdr-tui-session.js)
OC_DIRS=(plugins herdr-opencode)

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --copy) MODE=copy ;;
    --sync) MODE=sync ;;
    -h|--help) sed -n '2,6p' "$0"; exit 0 ;;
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

# ---------------------------------------------------------------- push: repo -> live
push_configs() {
  echo "==> pi ($PI)"
  for f in "${PI_FILES[@]}"; do link "$ROOT/pi/$f" "$PI/$f"; done
  for d in "${PI_DIRS[@]}"; do
    for f in "$ROOT/pi/$d"/*; do
      [[ -e "$f" ]] || continue
      link "$f" "$PI/$d/$(basename "$f")"
    done
  done

  echo "==> opencode ($OC)"
  for f in "${OC_FILES[@]}"; do link "$ROOT/opencode/$f" "$OC/$f"; done
  for d in "${OC_DIRS[@]}"; do
    for f in "$ROOT/opencode/$d"/*; do
      [[ -e "$f" ]] || continue
      link "$f" "$OC/$d/$(basename "$f")"
    done
  done
}

# ---------------------------------------------------------------- pull: live -> repo
# Every source is staged and redacted first; if any credential cannot be rewritten
# the run aborts before the repo is touched, because this repo is public.
sync_configs() {
  local stage
  local -a sources=() targets=() stages=()
  stage="$(mktemp -d)"
  trap 'rm -rf "$stage"' RETURN

  # Stage every source under a unique name: pi and opencode both ship a
  # package.json / package-lock.json, and a shared basename would let one
  # silently overwrite the other.
  add_case() {
    [[ -f "$1" ]] || { echo "skip  $1 (missing)"; return; }
    sources+=("$1")
    targets+=("$2")
    stages+=("$stage/${#sources[@]}.$(basename "$1")")
  }

  add_case "$PI/settings.json" "$ROOT/pi/settings.json"
  add_case "$PI/models.json" "$ROOT/pi/models.json"
  add_case "$PI/package.json" "$ROOT/pi/package.json"
  add_case "$PI/herdr-agents/config.json" "$ROOT/pi/herdr-agents/config.json"
  for d in "${PI_DIRS[@]}"; do
    for f in "$PI/$d"/*; do
      add_case "$f" "$ROOT/pi/$d/$(basename "$f")"
    done
  done
  for f in "${OC_FILES[@]}"; do add_case "$OC/$f" "$ROOT/opencode/$f"; done
  for d in "${OC_DIRS[@]}"; do
    for f in "$OC/$d"/*; do
      add_case "$f" "$ROOT/opencode/$d/$(basename "$f")"
    done
  done

  local i staged failed=0
  for i in "${!sources[@]}"; do cp "${sources[$i]}" "${stages[$i]}"; done

  echo "==> redacting credentials"
  for i in "${!sources[@]}"; do
    python3 "$ROOT/scripts/redact-secrets.py" "${stages[$i]}" || failed=1
  done
  if [[ $failed -ne 0 ]]; then
    echo "aborted: a credential could not be redacted; nothing was copied" >&2
    return 1
  fi

  echo "==> copying into the repo"
  local target
  for i in "${!sources[@]}"; do
    target="${targets[$i]}"
    staged="${stages[$i]}"
    if [[ -f "$target" ]] && cmp -s "$staged" "$target"; then echo "ok    $target"; continue; fi
    [[ $DRY_RUN -eq 1 ]] && { echo "would sync ${sources[$i]} -> $target"; continue; }
    mkdir -p "$(dirname "$target")"
    cp "$staged" "$target"
    echo "sync  $target"
  done
}

if [[ $MODE == sync ]]; then
  sync_configs
  exit 0
fi

push_configs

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
