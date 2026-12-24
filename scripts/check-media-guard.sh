#!/bin/sh
# check-media-guard.sh — daddymi-publications media guardrail (Worker 1435, 2026-12-24)
#
# Rule (boss-approved cleanup plan, 2026-12-24):
#   * NO media file (mp4/m4v/mov/webm/mkv, mp3/m4a/wav/flac/ogg) is ever
#     committed to this repo — media masters live in Google Drive, serving
#     copies in Tencent COS; pages resolve them via assets/site-config.js.
#   * NO single blob larger than 5 MB, on any path (tracked files included —
#     the old .gitignore could not stop tracked media; this check can).
#   * Images should stay <= 1 MB each (warning only; a few legacy masters
#     predate the rule and are grandfathered).
#
# Usage:
#   scripts/check-media-guard.sh tree [REF]     audit a whole tree (CI mode)
#   scripts/check-media-guard.sh range A B      audit files changed in A..B (hook mode)
# Exit 0 = pass, 1 = violation.
set -u
MAX_BYTES=5242880
IMG_WARN=1048576
fail=0
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

check_blob() {
  # $1=size $2=path
  # Single standing exemption: the private for-mother gift film is held in
  # the tree by the content boundary (never published to COS) pending the
  # boss's ruling + the Step 3 history purge. Remove this exemption when
  # the file leaves the tree.
  [ "$2" = "for-mother/3a65fb4b8e0c6eb8/mtv-private.mp4" ] && return
  case "$2" in
    *.mp4|*.m4v|*.mov|*.webm|*.mkv|*.mp3|*.m4a|*.wav|*.flac|*.ogg)
      echo "GUARDRAIL VIOLATION: media file not allowed in repo: $2 ($1 bytes)" >&2; fail=1 ;;
  esac
  if [ "$1" -gt "$MAX_BYTES" ]; then
    echo "GUARDRAIL VIOLATION: blob larger than 5 MB: $2 ($1 bytes)" >&2; fail=1
  fi
  case "$2" in
    *.jpg|*.jpeg|*.png|*.webp|*.gif)
      if [ "$1" -gt "$IMG_WARN" ]; then
        echo "guardrail warning: image over 1 MB (compress before adding new ones): $2 ($1 bytes)" >&2
      fi ;;
  esac
}

audit_tree() {
  git ls-tree -r -l "$1" > "$TMP"
  while IFS= read -r line; do
    size=$(printf '%s' "$line" | awk '{print $4}')
    path=$(printf '%s' "$line" | cut -f2)
    case "$size" in ''|*[!0-9]*) continue ;; esac
    check_blob "$size" "$path"
  done < "$TMP"
}

mode="${1:-tree}"
case "$mode" in
  tree) audit_tree "${2:-HEAD}" ;;
  range)
    old="$2"; new="$3"
    if [ "$old" = "0000000000000000000000000000000000000000" ]; then
      audit_tree "$new"
    else
      git diff --name-only "$old" "$new" > "$TMP"
      while IFS= read -r path; do
        [ -n "$path" ] || continue
        size=$(git cat-file -s "$new:$path" 2>/dev/null || echo 0)
        check_blob "$size" "$path"
      done < "$TMP"
    fi
    ;;
  *) echo "usage: $0 tree [REF] | range OLD NEW" >&2; exit 2 ;;
esac
[ "$fail" -eq 0 ] || exit 1
exit 0
