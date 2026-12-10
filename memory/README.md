# Corporate Engineering Memory (Phase 5)

Local-first, portable, version-controlled knowledge. Works with **no external AI memory
subscription** — plain Markdown records + JSON metadata + a local index. A modular
interface (`scripts/memory/`) lets an open-source engine (Hindsight/Cognee/…) be plugged
in later without rewriting records.

## Memory types → folders

| Folder | Type | Holds |
|--------|------|-------|
| `corporate/` | Corporate standards | conventions, security, architecture, deployment, testing standards |
| `engineering/` | Semantic | technical facts, frameworks, integration patterns, standards |
| `procedures/` | Procedural | reusable skills, runbooks, troubleshooting, dev processes |
| `decisions/` | — | architectural decision records (ADRs) |
| `projects/` | Project | requirements, architecture, decisions, status, known problems |
| `customers/` | Customer | authorized per-customer info (**git-ignored**, scope-isolated) |
| `experience/` | Experiential + Episodic | sessions, incidents, successes, failed approaches, lessons |
| `research/` | Research | tech evaluations, comparisons, validated external findings |

## Record format

One fact per Markdown file, kebab-case name, frontmatter metadata:

```markdown
---
id: <uuid-or-slug>            # unique
category: engineering|corporate|procedure|decision|project|customer|experience|research
scope_company: dg|partner|shared
scope_customer: <id|null>
scope_project: <repo-or-project|null>
source_ref: <repo/path or system>   # where it came from
source_sha: <commit-sha|null>        # pin the evidence
created: YYYY-MM-DD
verified: YYYY-MM-DD|null            # last verification
confidence: high|medium|low
validation: confirmed|assumption|proposed|verified
sensitivity: public|internal|confidential|secret-free   # never store secrets
valid: true|false                    # current validity
supersedes: [<id>...]                # knowledge this replaces
related: [<id>...]
---

<the fact. confirmed vs assumption kept explicit in prose too.>
```

## Lifecycle (scripts/memory/)

extract → retrieve → dedup → consolidate → detect-contradiction → correct →
expire/invalidate → verify-source → sync (incremental) → cross-project discover →
access-control → selective-delete.

**Rules:** never treat an AI assumption as a confirmed corporate fact; mark `verified`
only after tests / reliable source / my explicit confirmation; never store secrets.
