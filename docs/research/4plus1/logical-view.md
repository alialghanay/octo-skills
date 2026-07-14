# Logical View — Research Findings

Scope: Kruchten's Logical view, adapted for reverse-engineering documentation from an **existing** codebase (discovery, not prescription).

## 1. Definition & stakeholder concerns

Kruchten: "The logical architecture primarily supports the **functional requirements** — what the system should provide in terms of services to its users. The system is decomposed into a set of **key abstractions**, taken (mostly) from the problem domain, in the form of objects or object classes," exploiting abstraction, encapsulation, and inheritance; it also exists to identify **common mechanisms** shared across the system. For data-driven applications he explicitly permits an **E-R alternative** ([Kruchten 1995](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf)). RUP sharpens it: "the most important design classes and their organization into packages and subsystems, and the organization of these packages and subsystems into layers" ([RUP concept](https://swi.cs.vsb.cz/RUPLarge/core.base_rup/guidances/concepts/software_architecture_4269A354.html)).

Stakeholders: designers/maintainers (where does new behavior live? what is reusable?), end users/business analysts (does the model match their domain — validated via Scenarios), and **onboarding engineers**. It answers: what are the key abstractions, what does each own, what shared mechanisms exist, what lifecycles do stateful entities have? Discovery reframing: the view must answer "what abstractions does the code *actually* model?" — never "what should they be?"

## 2. Standard diagrams → Mermaid

| UML artifact | Role | Mermaid | Gaps / fallback |
|---|---|---|---|
| Class diagram (Booch-derived in the paper) | Primary blueprint: key classes + association/usage/composition/inheritance | `classDiagram` | Supports `<|--` `*--` `o--` `-->` `..>` `<|..`, multiplicity `"1" -- "0..*"`, `<<interface>>` stereotypes, generics `~T~`, namespaces (v10.2+; nesting v11.14 — renderer versions vary, so avoid nested namespaces). No n-ary associations, no association classes, weak layout control; relations must be declared outside `namespace` blocks ([limitations](https://github.com/awesome-skills/mermaid-syntax-skill/blob/main/SKILL.md)) |
| Statechart | Lifecycle of individual important objects | `stateDiagram-v2` | Only for entities with ≥3 business-meaningful states |
| Package diagram | Grouping into packages/subsystems/layers | `classDiagram` namespaces or `flowchart` subgraphs | Keep grouping about **logical containment**, never build modules (that's the Development view) |
| Object diagram | Concrete instances (rare) | none | Fallback: fenced JSON/code block |
| E-R diagram | Alternative for data-driven systems | `erDiagram` | Good cardinality/key support |
| Interaction (sequence) | RUP: use-case realization | `sequenceDiagram` | Belongs mainly to Scenarios; cross-link instead of duplicating |

Fallback: unexpressible relationships (association classes, n-ary) degrade to a labeled edge plus a note under the diagram.

## 3. Discovery playbook for existing systems

1. **Locate the domain core.** Search for `model/`, `domain/`, `entities/`, `schema/`, `types/`, ORM migrations, DDL files. If absent, use API contracts (OpenAPI/GraphQL schema/protobuf) — DTOs are often the de-facto domain model.
2. **Rank by architectural significance.** The paper targets "a few dozen classes," not hundreds. Signals: import/reference count, base types with many implementors, presence on public API surfaces. Exclude framework base classes, tests, generated code, pure DTOs.
3. **Extract relationships statically.** Inheritance/implements from declarations; composition from field/property types; dependency from imports; cardinality from collection types (`0..*`).
4. **Group into logical categories.** Cluster by namespace/module declaration *and* directory, then reconcile — divergence between the two is a finding worth surfacing, not hiding.
5. **Identify common mechanisms.** Cross-cutting services used by many abstractions (persistence, identity, logging, caching) get their own subsection, per the paper.
6. **Find stateful lifecycles.** Grep for state/status enums, transition tables, FSM libraries; promote to a diagram only if transitions carry business meaning.
7. **Validate against scenarios.** Walk 2–3 end-to-end flows; abstractions that never appear in any call path are candidates for demotion from the diagram.
8. **Mark uncertainty.** Inferred edges get a `[?]` marker and a note ("inferred from imports, unconfirmed"); gaps get `[TODO]`; every section cites its source files so the view can be re-derived on refresh.

## 4. Proposed skill section

**File:** `docs/architecture/logical-view.md` (single file; split only for very large systems).

- **Overview** — One paragraph naming the observed decomposition style (object-oriented, module/functional, or data-driven) and whether one coherent domain model spans the system.
- **Key abstractions** — Table (cap ~30 rows): name, kind, one-line responsibility, source path.
- **Primary class diagram** — One Mermaid `classDiagram` containing only key abstractions and their association/inheritance/composition edges, with multiplicities where known.
- **Relationships & common mechanisms** — Bullets on shared services/utilities and design patterns *verified in code* (never assumed from framework convention).
- **Object lifecycles** — `stateDiagram-v2` per stateful entity; omit the subsection entirely if none qualify.
- **Data model (alternative/complement)** — `erDiagram` when the schema is the most honest logical model; state explicitly which representation is primary.
- **Assumptions & provenance** — Table mapping each diagram element to the files it was derived from, plus `[TODO]`/`[?]` items.

## 5. When to omit

Per Kruchten's tailoring principle, a view that adds nothing is dropped. Omit when: (a) the system is trivial (single-script tool, static site, pure config/IaC repo) — replace with a 3–5 line "Key abstractions" paragraph in the overview doc; (b) the only meaningful logical content is already fully expressed by the Development or Data docs — cross-link, don't duplicate; (c) the code is thin glue (ETL, webhook forwarders) whose real domain model lives in an external system — document touchpoints instead. Litmus test: "does this codebase name domain concepts in its types?" If not, emit the fallback paragraph; never force a class diagram out of procedural code.

## 6. Pitfalls

1. **The 500-class dump.** One diagram per directory, or every class included, violates the paper's "architecturally significant only" rule. Mitigation: significance ranking + hard cap.
2. **Directory tree ≠ logical view.** A file tree is Development-view material; logical groupings are by domain abstraction and often cut across directories.
3. **Documenting the framework's ideal instead of the code.** Drawing canonical layered patterns the framework suggests when the actual code bypasses them. Every depicted edge must trace to source (import, call, or field type).
4. **Anemic false confidence.** Rich class diagrams drawn over DTOs when behavior actually lives in procedural service code — say so explicitly rather than implying an OO design that doesn't exist.
5. **Snapshot rot + unmarked inference.** Mixing observed and guessed elements with no provenance guarantees silent drift. Mitigation: provenance table, `[TODO]`/`[?]` markers, regeneration-from-source on refresh.

## Sources

- [Kruchten, "Architectural Blueprints—The '4+1' View Model of Software Architecture", IEEE Software 12(6), 1995](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf) (also [arXiv:2006.04975](https://arxiv.org/pdf/2006.04975))
- [RUP Concept: Software Architecture — Logical View definition](https://swi.cs.vsb.cz/RUPLarge/core.base_rup/guidances/concepts/software_architecture_4269A354.html)
- [Mermaid class-diagram namespace limitations](https://github.com/awesome-skills/mermaid-syntax-skill/blob/main/SKILL.md)
- [Mermaid namespace nesting (v11.14)](https://pub.towardsai.net/floundering-with-mermaid-1f6b2d7b6500)
