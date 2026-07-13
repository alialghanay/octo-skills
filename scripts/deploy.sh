#!/usr/bin/env bash
# deploy.sh — symlink every skill in this repo into local CLI skill directories.
#
# Source of truth is the repo; targets get symlinks. Any pre-existing real
# directory at a target path is moved to <name>.bak before linking (never
# deleted). Re-running is idempotent.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_DIR="$REPO_ROOT/skills"

# Target skill directories (add more once verified — see AGENTS.md).
TARGETS=(
  "$HOME/.kimi-code/skills"
  "$HOME/.agents/skills"
)

linked=0
backed_up=0
skipped=0

for target_root in "${TARGETS[@]}"; do
  mkdir -p "$target_root"
done

for skill_dir in "$SKILLS_DIR"/*/; do
  skill_name="$(basename "$skill_dir")"
  # Strip trailing slash for a clean symlink source path.
  src="${skill_dir%/}"

  for target_root in "${TARGETS[@]}"; do
    link="$target_root/$skill_name"

    if [ -L "$link" ]; then
      current="$(readlink "$link")"
      if [ "$current" = "$src" ]; then
        skipped=$((skipped + 1))
        continue
      fi
      rm "$link"
    elif [ -e "$link" ]; then
      backup="$link.bak"
      if [ -e "$backup" ]; then
        echo "ERROR: $link exists and $backup already exists; resolve manually." >&2
        exit 1
      fi
      mv "$link" "$backup"
      echo "backed up: $link -> $backup"
      backed_up=$((backed_up + 1))
    fi

    ln -s "$src" "$link"
    echo "linked: $link -> $src"
    linked=$((linked + 1))
  done
done

echo "---"
echo "done: $linked linked, $backed_up backed up, $skipped already correct"
