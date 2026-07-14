# Synthesis — 4+1 Redesign of `document-project-architecture`

Consolidation of the five specialists' findings: framework- and language-agnostic; documents **existing** systems by discovery, never prescription.

## 1. Canonical docs/ tree

```
docs/
├── README.md                    # Hub: identity, docs map, stack summary, view-applicability table, evidence roll-up
├── ARCHITECTURE/
│   ├── README.md                # Overview: observed style, key constraints, view map
│   ├── logical-view.md          # Key abstractions, relationships, lifecycles
│   ├── process-view.md          # Runtime units, concurrency, scheduling
│   ├── development-view.md      # Modules, layers, build/CI/secrets, deps
│   └── physical-view.md         # Nodes, deployable→node mapping, environments
└── SCENARIOS/
    └── README.md                # Actors, scenario catalog, 3–7 significant scenarios
```

Omitted views produce no file; the hub's applicability table records the omission (§4.5).

## 2. Unified conventions

- **Evidence tags** (all views): `[VERIFIED: path:line]` (traced to code/config, citation mandatory) · `[INFERRED: reason]` · `[UNVERIFIED: check needed]`. Required on every diagram node/edge, table row, and behavioral claim. Development's DECLARED ≡ VERIFIED-by-manifest.
- **Sweep rule (hard fail):** end-of-run grep for `[TODO`, `[?]`, `[FIXME` must return zero; residuals become `[UNVERIFIED: …]` in each view's mandatory **Unknowns** section; hub carries a roll-up count. Silent TODOs become impossible.
- **Linking:** every file links to hub and sibling views; hub links to root `README.md`; a `docs/` link is appended there without overwriting; relative links verified to exist.
- **Mermaid-first:** all diagrams Mermaid; inexpressible semantics (ports, multiplicities, timing) go in a companion table or `Note over` — never silently dropped. GitHub Markdown only; tables/numbered steps where Mermaid renders worse than prose.
- **Depth via caps:** ≤30 abstractions, ≤15 module nodes, 3–8 participants per sequence, 3–7 scenarios.

## 3. Per-view section spec

**Logical** — `logical-view.md`: overview (observed style: OO / functional / data-driven) → key-abstractions table capped ~30, ranked by significance, excluding framework base/generated/tests → one `classDiagram` of significant abstractions only; `erDiagram` as primary alternative for data-driven systems; `stateDiagram-v2` only for ≥3 business states → common mechanisms verified in code → provenance table + Unknowns. Omit: trivial/glue systems (litmus: "does code name domain concepts in its types?") → fallback paragraph in overview.

**Process** — `process-view.md`: scope + confidence legend → execution-units inventory (name, type, trigger, entry `path:line`) → one interaction map, edges labeled with mechanism → 2–5 runtime sequence diagrams, ≥1 failure/retry path, cross-linking Scenarios, not duplicating actor flows → concurrency + scheduling tables (retries, dead-letters, timeouts) → Unknowns. Omit: single-process, single-threaded, synchronous, no jobs/queues/state machines.

**Development** — `development-view.md`: module map (one flowchart, ≤15 nodes) → layering rules + observed violations as warnings → responsibilities table with evidence tags → build & artifacts flowchart; **CI workflows, secrets, versioning live here** (§4.2) → third-party deps grouped by purpose; ownership optional → Unknowns. Omit: ≤3 meaningful module nodes → collapse into overview.

**Physical** — `physical-view.md`: node-topology diagram (flowchart + nested subgraphs; nodes are *places*, not code) → **deployable→node mapping table, the core artifact** → communication-paths table (protocol, port, direction, sync/async) → environments matrix + external dependencies with proving file → release path linking to Development → Unknowns. Omit: single-node deploy, library/SDK, or deployment owned outside the repo.

**Scenarios** — `docs/SCENARIOS/README.md`: actors table incl. invisible actors (schedulers, brokers, webhooks) → scenario catalog (trigger `path:line`, evidence source, tag; trust order: tests/contracts > traced code > re-verified prose) → 3–7 significant scenarios, each: trigger/preconditions, numbered steps, one actor-level `sequenceDiagram` incl. failure branch → system-level scenarios (startup, auth, async, error/retry) conditional → Unknowns. Omit: catalog-only story (library/CLI/batch) or no evidence → record absence, never fabricate.

## 4. Resolutions

1. **File layout:** hub + `docs/ARCHITECTURE/` with four per-view files + `docs/SCENARIOS/README.md`. *Keeps the repo's hub-and-spoke convention while giving each view a separate, omittable, cross-linkable file — purity without folder sprawl.*
2. **CI_SECRETS:** lives in Development's Build & artifacts; Physical's Release path covers artifact→node delivery and links to it. *CI/secrets are static build-time configuration; Physical owns runtime placement — one home, one link.*
3. **Evidence tags:** `[VERIFIED: path:line]` / `[INFERRED: reason]` / `[UNVERIFIED: check]` everywhere, zero-`[TODO` sweep, mandatory Unknowns. *One vocabulary subsumes all five variants and makes silent TODOs structurally impossible.*
4. **Boundaries:** (a) Development owns where code lives and what may depend on what; Logical owns which domain abstractions exist and how they relate, even across packages. (b) Scenarios own actor-triggered externally meaningful flows; Process owns the internal execution units and async machinery those flows run on. *Both splits follow Kruchten's static/runtime and internal/external axes.*
5. **Tailoring:** every view runs discovery unconditionally; omission is decided afterwards by litmus tests, produces no file, and must appear as a hub applicability-table row: `view | documented/omitted | reason + discovery evidence`. *Omission becomes an evidence-backed decision, never silence.*

## 5. Open decisions for the human

- **Pruning aggression:** delete the framework-specific templates/detection heuristics, or keep them as an optional accelerator appendix (grep hints only, never gates)?
- **Depth interaction:** ask the user up front for target depth, or always run full discovery and let tailoring shrink output?
- **Monorepos:** one root `docs/`, or per-package `docs/` with a root hub — detect and ask?
- **SCENARIOS for small systems:** always a separate spoke, or fold into the overview below a size threshold?
- **Refresh semantics:** regenerate and overwrite, or diff and preserve hand-edits ("merge and clean" needs a concrete rule)?
