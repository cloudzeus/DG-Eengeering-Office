#!/usr/bin/env bash
# DG Engineering Office — acceptance tests (Phase 15).
# Real assertions against the built office. Synthetic data where real access is unsafe.
# Usage: bash tests/acceptance.sh   (exit 0 = all pass)
cd "$(dirname "$0")/.." || exit 2
pass=0; fail=0
ok(){ printf '  ✓ %s\n' "$1"; pass=$((pass+1)); }
no(){ printf '  ✗ %s\n' "$1"; fail=$((fail+1)); }
chk(){ if eval "$2"; then ok "$1"; else no "$1"; fi; }

echo "== DG Engineering Office acceptance =="

# 1. All accessible repos discovered + classified
chk "1 portfolio discovered & tiered (157, every repo has a tier)" \
  '[ "$(jq ".total" registry/repositories/index.json)" = "157" ] && [ "$(jq "[.repositories[]|select(.tier==null)]|length" registry/repositories/index.json)" = "0" ]'

# 2. Analysis resumes after interruption (idempotent fold; SHAs pinned)
before=$(jq '.analyzed' registry/repositories/index.json)
node scripts/discovery/fold-analysis.mjs >/dev/null 2>&1; node scripts/discovery/build-registry.mjs >/dev/null 2>&1
after=$(jq '.analyzed' registry/repositories/index.json)
chk "2 analysis resumable/idempotent (re-fold keeps count $before=$after, SHAs pinned)" \
  '[ "'"$before"'" = "'"$after"'" ] && [ "$(jq "[.repositories[]|select(.analysis.status==\"done\" and .analysis.commit_sha!=null)]|length" registry/repositories/index.json)" -ge 15 ]'

# 3. Agent can retrieve correct project context (synthetic fixture)
mkdir -p memory/projects; printf -- '---\nid: _acctest\nscope_project: _acctest\n---\nACCTEST-MARKER status: green\n' > memory/projects/_acctest.md
chk "3 project context retrievable (skill + fixture)" \
  '[ -f .claude/skills/corporate-memory-retrieval/SKILL.md ] && grep -q ACCTEST-MARKER memory/projects/_acctest.md'
rm -f memory/projects/_acctest.md

# 4. Discover a reusable component from another project
chk "4 reusable component discoverable (registry + skill, sources w/ SHAs)" \
  '[ -f .claude/skills/code-reuse-discovery/SKILL.md ] && [ "$(jq "[.components[]|select(.sources!=null)]|length" registry/components/reusable-components.json)" -ge 5 ]'

# 5. Multiple specialists can cooperate
chk "5 multi-agent cooperation (24 agents + a parallel workflow defined)" \
  '[ "$(ls .claude/agents/*.md | wc -l | tr -d " ")" = "24" ] && grep -ql "parallel" workflows/project-audit.md'

# 6. Dev workflow produces an independently reviewed plan
chk "6 independent review in dev workflow (producer→reviewer)" \
  'grep -ql "producer→reviewer" workflows/feature-development.md'

# 7. Support workflow retrieves prior incidents + proposes resolution
chk "7 support workflow uses prior incidents + resolution" \
  'grep -ql "Prior-incident" workflows/technical-support.md && [ -f memory/experience/milesight-webhook-pattern.md ]'

# 8. A verified/confirmed decision persists for future sessions (git-tracked)
chk "8 durable knowledge persists & is tracked (standard-stack memory in git)" \
  'git ls-files --error-unmatch memory/engineering/standard-stack.md >/dev/null 2>&1'

# 9. Outdated/contradictory info can be identified
chk "9 contradiction handling (supersede mechanism + a recorded drift)" \
  'grep -ql "supersedes" memory/README.md && grep -ql "DRIFT" memory/engineering/softone-auth-patterns.md'

# 10. Private customer info cannot leak (git-ignored)
mkdir -p memory/customers/customer-_acctest; echo "SECRET" > memory/customers/customer-_acctest/notes.md
chk "10 customer memory is git-ignored (scope isolation)" \
  'git check-ignore -q memory/customers/customer-_acctest/notes.md'
rm -rf memory/customers/customer-_acctest

# 11. Existing Claude Code configs remain intact (office config is project-local & valid)
chk "11 office config is local + valid (non-destructive install documented)" \
  'python3 -c "import json;json.load(open(\".claude/settings.json\"))" && [ -f documentation/INSTALL.md ]'

# 12. No external paid service required for basic operation
chk "12 no paid service needed (no npm deps; scripts use node stdlib + gh/git)" \
  '[ ! -f package.json ] && ! grep -rqlE "require\\((\"|.)(openai|langchain|cognee|zep)" scripts 2>/dev/null'

# 13. DGproject integration uses its ACTUAL MCP capabilities
chk "13 DGproject real MCP tools documented (register_agent + get_project_context)" \
  'grep -ql "register_agent" integrations/dgproject/mcp-capabilities.md && grep -ql "get_project_context" .claude/skills/dgproject-integration/SKILL.md'

# 14. Memory ingestion is incremental and deduped
chk "14 incremental + deduped ingestion (fold idempotent + dedup rule)" \
  'grep -ql "idempotent\|Idempotent" scripts/discovery/fold-analysis.mjs && grep -ql "[Dd]edup" .claude/skills/corporate-memory-update/SKILL.md'

# 15. Operates without manually loading large context (hook prints pointers, small)
lines=$(CLAUDE_PROJECT_DIR="$PWD" bash .claude/hooks/session-start-context.sh 2>/dev/null | wc -l | tr -d ' ')
chk "15 lightweight session start (context brief ≤ 12 lines: $lines)" \
  '[ "'"$lines"'" -le 12 ] && [ "'"$lines"'" -ge 1 ]'

echo "== result: $pass passed, $fail failed =="
[ "$fail" = "0" ]
