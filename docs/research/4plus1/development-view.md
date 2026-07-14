# Development View — Research Findings (4+1 Redesign)

Sources: [Kruchten, *Architectural Blueprints — The "4+1" View Model*, IEEE Software 1995 (PDF)](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf) · [Software Architecture Guild: 4+1 framework](https://software-architecture-guild.com/guide/competencies/modeling/frameworks/4-plus-1/) · [RUP five-view approach (implementation view)](https://flylib.com/books/en/2.121.1/rational_unified_process_kruchten_4_1.html) · [arc42 ch.5 Building Block View (modern analog)](https://blog.hompus.nl/2026/02/10/arc42-chapter-5-building-block-view/) · [Mermaid supported diagram types](https://mermaid.js.org/intro/)

## 1. Definition & stakeholder concerns

The development view (RUP: **implementation view**) describes the **static organization of the software in its development environment**: subsystems, modules, packages, libraries, layers, and their **build-time** (import/export) dependencies. Kruchten: software is "packaged in small chunks — program libraries, or subsystems — that can be developed by one or a small number of developers," organized "in a hierarchy of layers, each layer providing a narrow and well-defined interface to the layers above it." It serves *internal* requirements — ease of development, software management, reuse, toolset/language constraints — not user-visible behavior.

**Readers:** developers and new hires, build/release engineers, project managers (work allocation, progress tracking), integrators. **Questions answered:** Where does code live and why? What may depend on what (layering rules)? What is shared/reusable vs. feature-specific? What artifacts exist and how are they built? Where are ownership boundaries (the natural home for Conway's-law mapping)? What third-party code is relied upon?

## 2. Standard diagrams → Mermaid translation

| Classic UML | Mermaid translation | Gaps / fallback |
|---|---|---|
| **Package diagram** (packages + `«import»`/`«access»` deps) | `flowchart TD`, one `subgraph` per package/layer, labeled `-->|depends on|` edges | No package diagram in Mermaid; encode `«import»` vs `«access»` as edge labels |
| **Component diagram** (provided/required interfaces, lollipop/socket) | `flowchart` with labeled edges ("implements IFoo") + a Markdown interface table | No component diagram, no interface notation; the table carries the contract. `C4Component` exists but is non-UML and flagged experimental |
| **Layer diagram** (strict stack) | `flowchart TD`, one subgraph per layer, arrows only downward | Fine; state "deps point down only" as caption |
| **Module/subsystem hierarchy** (Booch module diagram, Kruchten's original notation) | Markdown file tree (depth ≤ 3) or nested subgraphs | For existing systems the **file tree is more honest** — verifiable against the repo |
| **Build/artifact graph** (not classic UML, but essential when reverse-engineering) | `flowchart LR`: sources → build steps → artifacts | No gaps |

Rule for the skill: **one diagram per concern**, never one mega-diagram (Kruchten's own motivation for splitting views).

## 3. Discovery playbook for existing systems

1. **Find build/manifest files** — ground truth for *declared* modules and deps: `package.json` (+ workspaces), `pom.xml`, `settings.gradle`, `Cargo.toml` workspace members, `go.mod`, `pyproject.toml`, `Gemfile`, `composer.json`, `*.sln`, `pubspec.yaml`. Workspace members are candidate subsystems.
2. **Map directory topology** — top 2–3 levels; infer module boundaries from cohesive directories, not file counts.
3. **Sample the import graph** — read cross-directory imports to establish *actual* dependency directions; flag cycles and layer violations (a "domain" dir importing "infrastructure"). Declared ≠ actual.
4. **Find module markers** — `__init__.py`, barrel `index.js`, `mod.rs`, `package.go`, `internal/` dirs, namespaces, visibility modifiers: they reveal intended encapsulation.
5. **Identify the build chain** — CI config, `Makefile`, `Dockerfile`, scripts: which artifacts exist and how they are produced.
6. **Inventory third-party deps by purpose** from manifests; list vendored (`vendor/`) and generated code separately.
7. **Detect ownership boundaries** — `CODEOWNERS`, `MAINTAINERS`, per-directory `git log` authorship.
8. **Infer layering last** — cluster modules by observed dependency direction; name layers by *observed* responsibility, never framework convention.
9. **Mark uncertainty** — tag every claim `DECLARED` (manifest), `INFERRED` (imports/structure), or `UNKNOWN`; read one representative file before asserting a module's responsibility.

## 4. Proposed skill section

**File: `docs/ARCHITECTURE/development-view.md`** (hub spoke), required subsections:

- **Module map** — one Mermaid flowchart of significant modules and dependency directions; rule: ≤ ~15 nodes, group minor modules, omit files.
- **Layering & dependency rules** — one sentence per layer: responsibility + observed allowed dependencies; report violations found as warnings, don't hide them.
- **Module responsibilities table** — row per module: name, one-sentence responsibility, key directory, DECLARED/INFERRED tag; rule: responsibility must be verifiable in code, never aspirational.
- **Build & artifacts** — short flowchart + prose on how the system builds and what results, tool-agnostic; rule: describe the pipeline that exists, not a recommended one.
- **Dependency inventory** — third-party deps grouped by purpose (persistence, HTTP, auth…); rule: purpose-level grouping, not a lockfile dump.
- **Ownership boundaries** (optional) — owner per module from CODEOWNERS/git history; rule: omit for solo-maintained repos.
- **Uncertainty log** — INFERRED/UNKNOWN items with the one check that would confirm each; rule: mandatory whenever anything was inferred.

## 5. When to omit (tailoring)

- **Small single-module repos** (flat structure, one developer, conventional layout): the view degenerates to a file tree — collapse into a short "Code organization" subsection of the architecture overview.
- **Trivial script/tooling repos** with no layering: tree + one paragraph suffices.
- Auto-collapse when the module graph would have ≤ 3 meaningful nodes; **never** fabricate layers to fill the template (Kruchten's tailoring principle: omit what adds nothing).

## 6. Pitfalls (legacy systems)

1. **Template hallucination** — documenting the framework's *intended* architecture ("clean architecture", "MVC") instead of the actual structure; directory names are not evidence — imports are.
2. **View confusion** — drifting into logical-view content (domain classes) or physical-view content (deployment); this view is strictly build-time static organization.
3. **Exhaustive dumps** — full directory listings and lockfile contents that rot within weeks; document only significant modules.
4. **Trusting manifests** — declared deps miss actual import directions, cycles, violations, and dead modules that still ship.
5. **No uncertainty marking** — presenting inferred structure as verified fact destroys trust at the first error a reader finds.

**Bottom line:** the development view is the *most reverse-engineerable* of the four — its ground truth sits in manifests, imports, and the build chain — so the skill should make it the most evidence-driven section: every claim tagged DECLARED/INFERRED, one diagram per concern, mandatory uncertainty log.
