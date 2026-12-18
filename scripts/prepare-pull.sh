#!/usr/bin/env bash
# Convert an already-matted video. Keep partially encoded frames off the live path.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 3 ]]; then
  echo "Usage: $0 transparent.mov [fps=30] [output-directory]" >&2
  exit 2
fi
source_file=$1
fps=${2:-30}
root=$(cd "$(dirname "$0")/.." && pwd)
out=${3:-"$root/assets/animations/thoraj-pull"}
[[ -r $source_file ]] || { echo "Cannot read $source_file" >&2; exit 1; }
[[ $fps =~ ^[1-9][0-9]*$ ]] || { echo 'Use a positive integer frame rate.' >&2; exit 1; }
mkdir -p "$out"
work=$(mktemp -d "$out/.encode.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/desktop" "$work/mobile"

# alphaextract fails on inputs without an alpha channel.
ffmpeg -nostdin -v error -i "$source_file" -vf alphaextract -frames:v 1 -f null -
encode() {
  ffmpeg -nostdin -v error -i "$source_file" -an \
    -vf "fps=$fps,scale=-2:min(ih\\,$1):flags=lanczos,format=yuva420p" \
    -c:v libwebp -quality "$2" -compression_level 5 -start_number 1 \
    "$work/$3/frame-%04d.webp"
}
encode 1200 86 desktop
encode 720 80 mobile
frames=("$work"/desktop/frame-*.webp)
count=${#frames[@]}
if (( count < 6 )); then
  echo 'Need at least six frames for the six timeline keys.' >&2
  exit 1
fi
for frame in "${frames[@]}"; do
  [[ -s "$work/mobile/${frame##*/}" ]] || exit 1
done

# A unique directory means a conversion never overwrites a previous take.
take="take-${work##*.}"
mkdir "$out/$take"
mv "$work/desktop" "$work/mobile" "$out/$take/"
cat > "$work/frames.js" <<EOF
// Generated timing estimates. Match these keys to the poses in the take.
window.portraitFrames = {
  directory: 'assets/animations/thoraj-pull/$take/desktop/',
  mobileDirectory: 'assets/animations/thoraj-pull/$take/mobile/',
  start: 1, count: $count, final: $count,
  grab: $((1 + (count - 1) * 26 / 100)),
  pull: [$((1 + (count - 1) * 28 / 100)), $((1 + (count - 1) * 72 / 100))],
  release: $((1 + (count - 1) * 83 / 100))
};
EOF
mv "$work/frames.js" "$out/frames.js"
printf 'Prepared %s frames per size in %s/%s. Review timing in frames.js.\n' "$count" "$out" "$take"
