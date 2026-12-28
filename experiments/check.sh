#!/bin/sh
# All local checks: sh experiments/check.sh <forge clone> <media dir> [screenshots]
set -e
cd "$(dirname "$0")/.."
h(){ printf %s "$1" | sha256sum | cut -d' ' -f1; }
node --test tests/*.test.cjs experiments/*/*.test.cjs > /tmp/unit.log || { grep -E '^not ok' /tmp/unit.log; exit 1; }
grep '^# pass' /tmp/unit.log
LAB_USERS= LAB_KEY=0123456789abcdef LAB_OWNER=owner@example.org node experiments/media-lab/build.cjs "$1"
LAB_OWNER=owner@example.org node experiments/media-lab/browser-check.cjs "$2" $3
LAB_OWNER=owner@example.org node experiments/large-wiki/browser-check.cjs "$1" twister $3
LAB_USERS="[\"$(h owner@example.org)\",\"$(h member@example.org)\"]" LAB_KEY=0123456789abcdef node experiments/media-lab/build.cjs "$1"
node experiments/shared-wiki/browser-check.cjs "$2" "$3" "$1"
