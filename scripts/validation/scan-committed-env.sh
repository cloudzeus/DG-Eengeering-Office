#!/usr/bin/env bash
# Scan the whole portfolio for a committed root-level .env (secret risk).
# Lists only file NAMES via the git tree API — never downloads file contents,
# so no secret values are ever pulled. Read-only.
#
# Usage: scripts/validation/scan-committed-env.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
idx=registry/repositories/index.json
echo "repo,default_branch,committed_env_files"
found=0
while IFS=$'\t' read -r name branch; do
  [ -z "$branch" ] && branch=HEAD
  # root tree, blobs only, names only
  envs=$(gh api "repos/cloudzeus/$name/git/trees/$branch" --jq \
    '[.tree[] | select(.type=="blob") | .path
      | select(test("^\\.env($|\\.)") and (test("\\.(example|sample|template|dist)$")|not))] | join(" ")' \
    2>/dev/null || echo "")
  if [ -n "$envs" ]; then echo "$name,$branch,$envs"; found=$((found+1)); fi
done < <(jq -r '.repositories[] | [.name, (.default_branch // "HEAD")] | @tsv' "$idx")
echo "# repos with a committed root .env: $found" >&2
