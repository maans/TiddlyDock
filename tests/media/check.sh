#!/bin/sh
# All browser checks of the media part, against the real release build.
# sh tests/media/check.sh <Forge clone> <dir with .png .wav .mp4 .pdf> [screenshots]
# Needs Chrome and playwright (NODE_PATH). Not run on GitHub.
set -e
cd "$(dirname "$0")/../.."
RELEASE_COMMIT=$(git rev-parse HEAD) node scripts/release/build.cjs
node tests/media/browser-check.cjs "$2" "$3" "$1/core/empty.html" "$1"
node tests/media/sharing-check.cjs "$2" "$3" "$1/core/empty.html"
node tests/media/together-check.cjs "$1/core/empty.html" "$3"
node tests/media/merge-check.cjs "$1/core/empty.html" "$3"
node tests/media/comments-check.cjs "$1/core/empty.html" "$1" "$3"
node tests/media/link-check.cjs "$2" "$3" "$1/core/empty.html"
node tests/media/publisher-check.cjs "$2" "$3" "$1/core/empty.html" "$1"
node tests/media/pack-check.cjs "$2" "$3" "$1/core/empty.html" "$1"
DOCK_MEDIA=off node tests/media/off-check.cjs "$1/core/empty.html"
