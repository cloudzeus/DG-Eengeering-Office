#!/usr/bin/env bash
# Non-destructively stop tracking committed env files in the given repos.
# For each "repo:branch": shallow-clone, `git rm --cached` the tracked env file(s)
# (never .example/.sample/.template/.dist), add a .gitignore rule, commit, push.
# NO history rewrite, NO force-push — safe for running production (local/server
# .env files are untouched). Idempotent: skips a repo with nothing tracked.
#
# Secrets: only untracks; never prints or commits file contents.
# Usage: scripts/validation/remove-committed-env.sh repo1:branch repo1 repo2:branch ...
set -uo pipefail
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
ok=0; skip=0; fail=0
for spec in "$@"; do
  name="${spec%%:*}"; branch="${spec##*:}"; [ "$branch" = "$name" ] && branch=""
  dest="$WORK/$name"
  if [ -n "$branch" ]; then
    git clone --depth 1 --no-tags -b "$branch" "https://github.com/cloudzeus/$name.git" "$dest" >/dev/null 2>&1
  else
    git clone --depth 1 --no-tags "https://github.com/cloudzeus/$name.git" "$dest" >/dev/null 2>&1
    branch=$(git -C "$dest" rev-parse --abbrev-ref HEAD)
  fi
  if [ ! -d "$dest/.git" ]; then echo "FAIL  $name (clone failed)"; fail=$((fail+1)); continue; fi
  mapfile -t envs < <(git -C "$dest" ls-files | grep -iE '(^|/)\.env($|\.)' | grep -ivE '\.(example|sample|template|dist)$' || true)
  if [ "${#envs[@]}" -eq 0 ]; then echo "SKIP  $name (no tracked .env)"; skip=$((skip+1)); continue; fi
  ( cd "$dest"
    git rm --cached "${envs[@]}" >/dev/null
    { echo ""; echo "# secrets (DG Engineering Office security fix)"; echo ".env"; echo ".env.*"; echo "!.env.example"; } >> .gitignore
    git add .gitignore
    git commit -q -m "security: stop tracking ${envs[*]} (rotate the exposed secrets)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
    git push origin "HEAD:$branch" >/dev/null 2>&1
  ) && { echo "OK    $name ($branch): untracked ${envs[*]}"; ok=$((ok+1)); } || { echo "FAIL  $name (commit/push failed)"; fail=$((fail+1)); }
done
echo "--- done: ok=$ok skip=$skip fail=$fail ---"
