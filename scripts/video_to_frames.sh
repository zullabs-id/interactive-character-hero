#!/usr/bin/env bash
# Turn one or more clips into numbered WebP frames for the hero.
#   bash scripts/video_to_frames.sh clip1.mp4 [clip2.mp4 ...]
# Clips are concatenated in order: clip 1 -> frames 0..N, clip 2 continues the numbering.
# 15 fps is smooth enough for head turns and keeps the download small (~15-20 KB per frame).
set -euo pipefail
FPS="${FPS:-15}"
WIDTH="${WIDTH:-1280}"
QUALITY="${QUALITY:-72}"
OUT="${OUT:-public/frames}"

rm -rf "$OUT" && mkdir -p "$OUT"
n=0
for clip in "$@"; do
  tmp="$(mktemp -d)"
  ffmpeg -v error -i "$clip" -vf "fps=${FPS},scale=${WIDTH}:-2" -c:v libwebp -quality "$QUALITY" "$tmp/%05d.webp"
  for f in "$tmp"/*.webp; do
    mv "$f" "$OUT/$(printf 'f_%03d.webp' "$n")"
    n=$((n + 1))
  done
  echo "$clip -> frames up to $((n - 1))"
  rm -rf "$tmp"
done
echo "total: $n frames in $OUT (set FRAMES.count = $n in src/hero/frames.ts)"
