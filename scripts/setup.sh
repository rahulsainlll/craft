#!/bin/sh
# Set up a working copy of the craft kit.   sh scripts/setup.sh [work folder, default ./craft-work]
# Copies the kit, installs three.js, a headless browser and the voice model. Safe to run again: it skips what is already there.
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; WORK="${1:-./craft-work}"
mkdir -p "$WORK"; cp -Rn "$SKILL/assets/kit/." "$WORK/" 2>/dev/null || cp -R "$SKILL/assets/kit/." "$WORK/"
cd "$WORK"
command -v ffmpeg >/dev/null || echo "ffmpeg is missing: install it first (apt-get install ffmpeg, or brew install ffmpeg)"
[ -d node_modules/three ] || npm i --silent --no-fund --no-audit three@0.160.0
PIP="python3 -m pip install -q"; $PIP playwright kokoro-onnx soundfile numpy 2>/dev/null || $PIP --break-system-packages playwright kokoro-onnx soundfile numpy
python3 -m playwright install chromium >/dev/null 2>&1 || echo "could not download Chromium for Playwright; run: python3 -m playwright install chromium"
mkdir -p voice-model; BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "voice-model/$f" ] || { echo "downloading $f (the voice model, about 340 MB in all)"; curl -sSL --fail -o "voice-model/$f.part" "$BASE/$f" && mv "voice-model/$f.part" "voice-model/$f"; }; done
echo "ready: $(pwd)"
echo "try:   python3 tools/look.py characters/pip.json     (a picture of an example character)"
