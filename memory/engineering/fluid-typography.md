---
id: fluid-typography
category: engineering
scope_company: dg
scope_customer: null
scope_project: null
source_ref: propertymanagement
source_sha: 088d59d52bc10a1e8431bad26884483375e74b51
created: 2026-12-10
verified: null
confidence: high
validation: confirmed
sensitivity: internal
valid: true
supersedes: []
related: [standard-stack]
---

# Fluid rem-based typography — reference implementation

House requirement (global CLAUDE.md): no fixed `px` font sizes; one `clamp()` rem token
per size ramping 360px→1280px, with phone adjustments and iOS no-zoom inputs.

**Reference implementation confirmed** in `propertymanagement` @ 088d59d:
- `scripts/fluid-type.mjs` — greps the `.tsx` sources for font sizes and prints the
  `--fs-N` `clamp()` token block.
- `app/globals.css` — ~50 generated tokens `--fs-9 … --fs-90` in `:root`; the `@theme`
  block maps `--text-xs … --text-7xl` onto them; includes the iOS no-zoom input rule.

Reuse: copy both files into a new project, run the generator, map Tailwind text sizes.
Candidate for `registry/components/` as a standard reusable module. (Not independently
re-derived here — generator output vs committed tokens was not diff-verified; verify before
marking `verified`.)
