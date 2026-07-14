---
name: document-project-architecture
description: Generate structured, GitHub-renderable technical documentation for an existing codebase using the 4+1 architectural view model. Framework-agnostic; reverse-engineers from source, tags evidence, and never edits application files.
---

# document-project-architecture

Generate structured, GitHub-renderable technical documentation for an existing codebase by reverse-engineering it through Kruchten's 4+1 view model. The skill is read-only on application source code and configuration; it creates or refreshes a `docs/` tree with a hub, four architecture-view spokes, and a separate scenarios spoke. All claims are tagged with evidence or uncertainty, diagrams are Mermaid-first, and depth is chosen automatically from repo size signals.

## When to use

Use this skill when you need to produce or refresh technical documentation for an existing codebase, including:

- A repository-level architecture overview that maps to the 4+1 views.
- Logical, development, process, physical, and scenario documentation derived from actual source files.
- Evidence-backed diagrams and tables that senior engineers can trust and refresh on demand.
- Onboarding documentation that links architecture, runtime behavior, build/deployment, and significant usage flows.

## Out of scope

This skill does NOT perform the following. If asked, stop and redirect:

- Greenfield design or recommendation of a target architecture.
- Editing, refactoring, or deleting application source files, tests, or CI definitions.
- Performance benchmarking, load testing, or runtime profiling.
- Security audits, vulnerability scanning, or secret rotation.
- Forward design of unimplemented features.

## Output structure

Create or refresh a single repo-wide `docs/` tree using this layout:

```
docs/
├── README.md                       # Hub: identity, docs map, stack summary, view applicability, evidence roll-up
├── ARCHITECTURE/
│   ├── README.md                   # Overview: observed architectural style, key constraints, view map
│   ├── logical-view.md             # Key abstractions, relationships, lifecycles
│   ├── development-view.md         # Modules, layers, build/CI/secrets, dependencies
│   ├── process-view.md             # Runtime units, concurrency, scheduling, failure paths
│   └── physical-view.md            # Nodes, deployable→node mapping, environments
└── SCENARIOS/
    └── README.md                   # Actors, scenario catalog, 3–7 significant scenarios
```

Omitted views do not create a file; their omission is recorded in the hub's view-applicability table with the reason and discovery evidence.

## Conventions

### Evidence tags

Attach one of the following tags to every diagram node/edge, table row, and behavioral claim:

- `[VERIFIED: path:line]` — traced to a specific file and line. The path must be relative to the repo root.
- `[INFERRED: reason]` — deduced from imports, naming, directory structure, or framework defaults; the reason must be one sentence.
- `[UNVERIFIED: check]` — suspected but not confirmed; the tag must state the single check that would resolve it.

A tag may also combine tiers: `[VERIFIED: lib/db.ts:42; INFERRED: pool size from default]`.

### Unknowns and residual markers

At the end of every view file include an **Unknowns** section listing all `[INFERRED]` and `[UNVERIFIED]` claims. Before finishing, run a hard sweep: grep the generated docs for `[TODO`, `[?]`, and `[FIXME`. The result must be zero. Any residual marker becomes an `[UNVERIFIED: …]` entry in the Unknowns section of the view where it appears; the hub reports a roll-up count. Never ship docs containing `[TODO`, `[?]`, or `[FIXME`.

### Refresh contract

When refreshing existing docs, regenerate each view from scratch, but preserve any paragraph explicitly wrapped in `<!-- HAND_EDITED --> ... <!-- /HAND_EDITED -->` blocks. Remove blocks that no longer apply; add new ones only if the source has changed. Do not preserve prose outside these blocks.

### Diagrams

Use Mermaid for all diagrams. If Mermaid cannot express a semantic (ports, multiplicities, timing, swimlanes), add a companion Markdown table or `Note over` annotation — never silently drop the information. Keep diagrams readable: prefer several small diagrams over one mega-diagram. In tables, prefer numbered steps where sequence order matters more than a diagram would show.

### Links

Every generated file must link back to `docs/README.md` and to sibling view files that exist. The hub must link back to the root `README.md`. If the root `README.md` does not link to `docs/`, append a link without overwriting existing content. Verify that every relative link points to an existing path before finishing.

### Prose style

Write in standard GitHub Markdown. Do not use Obsidian callouts, Wikilinks, or proprietary syntax. Highlight critical constraints with `> **Important:**` or `> **Warning:**` blockquotes. Keep inline code examples abstract — signatures and short snippets only, never full implementations or generated stubs. Use the repo's own terminology for domain concepts and module names rather than inventing generic labels.

### Source-file counting

When comparing the repo against depth-tier thresholds, count source files only. Exclude dependency directories, build output, generated code, vendored code, and test fixtures unless the fixtures are the primary artifact. Manifests, CI configs, and IaC files are not counted as source files but are still read for discovery.

### Monorepo boundaries

Detect monorepo boundaries from workspace declarations in manifests, independent package manifests at multiple directory levels, or top-level package directories with their own CI, README, and entry points. When boundaries exist, produce one repo-wide `docs/` tree and add per-package subsections inside each view rather than separate `docs/` trees per package. Show cross-package dependencies in the Development and Process views.

## Depth tiering

Choose the depth tier from repo signals, then state the decision in one line in `docs/README.md` under "Depth decision". Signals, in order of weight: file count, module/package count, deploy target count, distinct runtime entry points.

| Tier | Signals | What is generated |
|---|---|---|
| **Small** | < ~50 source files, ≤2 meaningful modules, single deploy target | Hub + SCENARIOS/README.md; architecture overview with abbreviated view subsections; no separate ARCHITECTURE/*.md files unless a view has unusually rich content. Cap diagrams at ~10 nodes. |
| **Medium** | ~50–500 source files, 3–10 modules, 1–3 deploy targets | Full hub-and-spoke tree; one file per view; diagrams capped at ~15 nodes; abstractions table capped at ~20 rows; 3–5 scenarios. |
| **Large** | > ~500 source files, >10 modules, >3 deploy targets, or multi-language monorepo | Full hub-and-spoke tree; per-package subsections inside each view when monorepo boundaries are detected; diagrams capped at ~20 nodes; abstractions table capped at ~30 rows; 5–7 scenarios. |

When a view is below its tier's threshold, still run its discovery checklist and record the result in the applicability table. Do not invent content to fill caps.

## Optional multi-agent mode (Large systems only)

For **Large** repositories, you MAY offer a multi-agent run if the execution environment supports agent dispatch (e.g., Kimi CLI with the `superpowers` plugin and `superpowers:subagent-driven-development`). The default is always single-agent; only switch to multi-agent when both conditions are true and the user explicitly agrees.

If offered and accepted:

1. Dispatch five view specialists in parallel:
   - **Logical-view agent** — produces `docs/ARCHITECTURE/logical-view.md`.
   - **Development-view agent** — produces `docs/ARCHITECTURE/development-view.md`.
   - **Process-view agent** — produces `docs/ARCHITECTURE/process-view.md`.
   - **Physical-view agent** — produces `docs/ARCHITECTURE/physical-view.md`.
   - **Scenarios agent (coordinator)** — receives the four view drafts, validates cross-view consistency, produces `docs/SCENARIOS/README.md`, and flags gaps or contradictions back to the other agents.

2. Give each specialist:
   - The repo root path.
   - The depth tier and applicable caps.
   - This skill's per-view instructions for their assigned view.
   - The unified evidence-tag convention and the prohibition on `[TODO`, `[?`, `[FIXME`.
   - A request to read existing docs if refreshing and to honor `<!-- HAND_EDITED -->` blocks.

3. The Scenarios agent acts as coordinator:
   - Read the four view outputs.
   - Confirm that every scenario it documents is supported by at least one of the other views (or mark it `[UNVERIFIED]`).
   - Identify contradictions (e.g., a deployable in Physical not listed in Development, a runtime unit in Process with no logical abstraction) and request clarifications from the relevant view agent.
   - Produce the final `docs/SCENARIOS/README.md` and a cross-view consistency note in the hub.

4. If agent dispatch is unavailable, the user declines, or any specialist reports `BLOCKED`/`NEEDS_CONTEXT`, fall back immediately to the single-agent workflow below.

## Workflow

1. **Detect scope and depth, then choose execution mode**
   - Count source files, identify module/package boundaries from manifests and directory structure, and count deploy targets.
   - Announce the chosen tier in the hub in one line.
   - If the tier is **Large** and agent dispatch is available, offer the optional multi-agent mode. If the user accepts, dispatch the five specialists described above. Otherwise, continue single-agent.
   - Detect the dominant runtime framework from source files only if it helps explain observed patterns; never use framework identity to select a template.

2. **Explore the codebase**
   - Read manifests, entry points, configuration, tests, contracts, and CI/IaC files.
   - Identify module boundaries, dependency directions, runtime units, deployment nodes, and scenario triggers.
   - Note existing docs and apply the refresh contract.

3. **Generate per view**
   - Produce each view file according to its section below.
   - Tag every claim with evidence.
   - Create Mermaid diagrams and companion tables where needed.

4. **Link everything**
   - Add the required intra-docs links and verify they resolve.
   - Ensure the root `README.md` links to `docs/` without overwriting.

5. **Sweep unknowns**
   - Run a grep over `docs/` for `[TODO`, `[?]`, and `[FIXME`. Convert every hit to an `[UNVERIFIED: …]` entry in the relevant view's Unknowns section.
   - Roll up the count and list in the hub.

6. **Report depth and omissions**
   - In the hub, include a view-applicability table: view | generated/omitted | reason + evidence.
   - List any views that were collapsed due to small-repo tiering.

## Per-view instructions

### Logical view (`docs/ARCHITECTURE/logical-view.md`)

**Purpose:** document the key domain abstractions the codebase actually models, their responsibilities, relationships, and lifecycles.

**Required subsections:**

- **Overview** — one paragraph naming the observed decomposition style (object-oriented, functional/module, data-driven) and whether one coherent domain model spans the system.
- **Key abstractions** — table capped at the tier limit: name, kind, one-line responsibility, source path, evidence tag.
- **Primary diagram** — one Mermaid `classDiagram` of significant abstractions and their association/inheritance/composition edges. For data-driven systems an `erDiagram` may be primary; state which representation is primary.
- **Common mechanisms** — bullets on cross-cutting services (persistence, identity, logging, caching) verified in code, each with an evidence tag.
- **Object lifecycles** *(conditional)* — `stateDiagram-v2` only for entities with ≥3 business-meaningful states. Omit the subsection entirely if none qualify.
- **Provenance & Unknowns** — table mapping each diagram element to its source files; list all `[INFERRED]`/`[UNVERIFIED]` claims.

**Diagram mandate:** at least one `classDiagram` or `erDiagram` must appear unless the view is omitted.

**Omit rule:** omit the file when the system is a trivial script, thin glue, static config, or when no domain concepts are named in types. In that case, write a 3–5 line "Key abstractions" paragraph in `docs/ARCHITECTURE/README.md` instead.

**Boundary note:** this view owns *what* domain abstractions exist and *how they relate*. It does not own directory layout or build modules (Development) or runtime placement (Physical).

**Monorepo note:** within one repo-wide logical view, add per-package subsections only when distinct domain models are evidenced across packages. Otherwise keep a single model.

### Development view (`docs/ARCHITECTURE/development-view.md`)

**Purpose:** document the static organization of the software in its development environment: modules, layers, build-time dependencies, artifacts, and CI/secrets.

**Required subsections:**

- **Module map** — one Mermaid flowchart of significant modules and dependency directions; cap at the tier limit; group minor modules.
- **Layering & dependency rules** — one sentence per layer: responsibility + observed allowed dependencies; report any layer violations as warnings with evidence.
- **Module responsibilities table** — row per module: name, one-sentence responsibility, key directory, evidence tag.
- **Build & artifacts** — flowchart or prose describing the build pipeline and produced artifacts; include CI workflows, versioning, and secrets reference here.
- **Dependency inventory** — third-party and vendored dependencies grouped by purpose (persistence, HTTP, auth, etc.), not a lockfile dump.
- **Ownership boundaries** *(conditional)* — owner per module from `CODEOWNERS`, `MAINTAINERS`, or git history; omit for solo-maintained repos.
- **Unknowns** — mandatory list of `[INFERRED]`/`[UNVERIFIED]` structural claims.

**Diagram mandate:** at least one module/layer flowchart must appear unless the view is omitted.

**Omit rule:** omit the file when the module graph would have ≤3 meaningful nodes; collapse into a "Code organization" subsection of the architecture overview.

**Boundary note:** this view owns *where code lives and what may depend on what*. It does not own domain concepts (Logical) or runtime processes (Process).

**Monorepo note:** list each package as a top-level module, then show cross-package dependencies. If packages share a common build, describe it once and note per-package deltas.

### Process view (`docs/ARCHITECTURE/process-view.md`)

**Purpose:** document runtime execution units, their triggers, communication mechanisms, concurrency, scheduling, and failure behavior.

**Required subsections:**

- **Scope & confidence** — one paragraph covering the runtime behavior and the meaning of `[VERIFIED]`, `[INFERRED]`, and `[UNVERIFIED]` tags in this view.
- **Execution units inventory** — table of every process, thread pool, worker, scheduler, event loop: name, type, trigger, entry point with `path:line` evidence.
- **Interaction map** — one Mermaid sequence or flowchart diagram of how units communicate; edges labeled with mechanism (queue name, protocol, event).
- **Key runtime scenarios** — 2–5 Mermaid `sequenceDiagram`s of significant end-to-end flows, including at least one failure/retry path; each cross-links to SCENARIOS.
- **Concurrency & synchronization** — table of shared resources, locks, transactions, distributed locks, idempotency keys, and known contention risks.
- **Scheduling & background work** — table of timers, jobs, retries, dead-letters: schedule/trigger, payload, failure behavior.
- **State machines** *(conditional)* — `stateDiagram-v2` for entities with explicit lifecycles; omit if none.
- **Unknowns** — mandatory list of unverified runtime behavior and the evidence needed to resolve it.

**Diagram mandate:** at least one interaction map or runtime sequence diagram must appear unless the view is omitted.

**Omit rule:** omit the file when the system is single-process, single-threaded, purely synchronous, with no background jobs, queues, schedulers, or lifecycle state machines. Document the assessment in one paragraph in the architecture overview.

**Boundary note:** this view owns *internal* runtime structure and concurrency. Actor-visible flows belong in SCENARIOS; deployable placement belongs in Physical.

**Monorepo note:** if packages run as distinct processes or services, show each package's runtime units and their cross-package communication paths.

### Physical view (`docs/ARCHITECTURE/physical-view.md`)

**Purpose:** document the mapping of deployable units onto nodes and environments, plus the communication paths and external dependencies between nodes.

**Required subsections:**

- **Node topology** — one Mermaid flowchart with nested `subgraph`s representing nodes/zones; node names describe what each place *is*, not what code it should contain.
- **Deployable→node mapping** — table mapping each deployable (from Development) to the node(s) and environment(s) where it runs; this is the core artifact of the view.
- **Communication paths** — table of node-to-node and node-to-external connections: protocol, port, direction, sync/async, evidence.
- **Environments** — matrix of dev/staging/prod (or per-site) differences sourced from config and CI deploy targets; one row per evidenced environment.
- **External dependencies** — managed services and third parties outside system control, each with the repo file that proves the dependency.
- **Release path** — short prose or sequence diagram describing how an artifact reaches a node.
- **Evidence & Unknowns** — table of sources used and mandatory list of `[INFERRED]`/`[UNVERIFIED]` topology claims.

**Diagram mandate:** at least one node-topology diagram must appear unless the view is omitted.

**Omit rule:** omit the file for single-node/single-process deployments, libraries/SDKs with no deployment, or when deployment is owned outside the repo. In those cases write a 2–3 line pointer in the architecture overview.

**Boundary note:** nodes are *places*, not code. Do not draw classes or source modules inside server icons.

**Monorepo note:** show each package's deployable artifacts and where each is placed; note shared infrastructure only when evidenced.

### Scenarios view (`docs/SCENARIOS/README.md`)

**Purpose:** document the architecturally significant, actor-visible usage flows that validate the other four views. This view must stay framework- and language-free.

**Required subsections:**

- **Actors & external systems** — table: name, type (human role / external system / scheduler / event source), code evidence proving it exists.
- **Scenario catalog** — one-line table per discovered scenario: name, trigger entry point (`path:line`), primary outcome, evidence source, confidence tag.
- **Significant scenarios** — 3–7 subsections, each with trigger/preconditions, numbered flow steps, and one Mermaid `sequenceDiagram` at actor/component level including a failure branch if code has one.
- **System-level scenarios** *(conditional)* — startup/shutdown, authentication/session lifecycle, background/async processing, error/retry; include only when evidenced.
- **Unknowns** — suspected scenarios that could not be verified and the missing evidence.

**Diagram mandate:** at least one `sequenceDiagram` per significant scenario must appear unless the view is omitted.

**Omit rule:** do not omit this file. Even for small repos or libraries, produce a SCENARIOS/README.md containing at minimum the actors table, a minimal scenario catalog, and a note explaining why full scenarios are not warranted. Never fabricate flows.

**Boundary note:** this view owns *actor-triggered externally meaningful flows*. Internal concurrency mechanics belong in Process; domain concepts belong in Logical.

**Monorepo note:** tag each scenario with the package(s) it exercises; create per-package scenario subsections only when packages have disjoint actor-visible behavior.

## Tailoring rules

- Run discovery for every view unconditionally, even if you suspect the view will be omitted.
- Omitting a view is a documented decision, not silence: add a row to the hub's view-applicability table stating the view, "omitted", and the reason plus the discovery evidence that justifies omission.
- When a view is omitted, still complete its checklist and cite the negative evidence (e.g., "no queue configuration found in any file").
- Never fabricate layers, packages, patterns, nodes, or scenarios that are not evidenced.
- Never use framework identity to select a template or assume a pattern exists. Use language such as "detect the dominant runtime framework from source files" and "verify observed patterns against actual imports and calls".
- If a claim cannot be verified, mark it `[UNVERIFIED: …]` and place it in Unknowns; do not leave `[TODO`, `[?]`, or `[FIXME` in shipped docs.

## Example invocation

```
Document the architecture of this codebase using the 4+1 views. Generate a hub, the four architecture-view files, and a separate scenarios file. Use evidence tags, Mermaid diagrams, and auto-tiered depth. Do not edit any application source files.
```
