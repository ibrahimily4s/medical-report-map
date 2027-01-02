#!/bin/sh
# Builds preview/ and pushes only that folder to the live branch.
set -e; cd "$(dirname "$0")"; sh build-preview.sh; git fetch -q; git -C /tmp/wt checkout -q --detach origin/main; rm -rf /tmp/wt/preview; cp -r preview /tmp/wt/; cd /tmp/wt; git add -A preview
test -z "$(git diff --cached --name-only | grep -v '^preview/')"; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Preview: $1"; git push -q origin HEAD:main 2>/dev/null; git log --oneline -1; cat preview/version.txt
