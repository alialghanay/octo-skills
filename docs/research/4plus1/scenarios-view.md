# Scenarios View (the "+1") — Research Findings

Scope: Kruchten's scenarios (use-case) view, re-read for **reverse-engineering** documentation from an existing codebase rather than forward design.

Sources: [Kruchten, "The 4+1 View Model of Architecture", IEEE Software 1995 (PDF mirror)](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf) · [Wikipedia: 4+1 architectural view model](https://en.wikipedia.org/wiki/4%2B1_architectural_view_model) · [arc42 §6 Runtime View](https://docs.arc42.org/section-6/) · [Mermaid sequence diagrams](https://mermaid.js.org/syntax/sequenceDiagram.html)

## 1. Definition & stakeholder concerns

The scenarios view is a small set of **architecturally significant use cases/scenarios** — the important usages of the system, each a partial ordering of interactions between actors and components. It is redundant with the other four views (hence "+1"); Kruchten gives it two jobs: a **driver** that discovers architectural elements during design, and a **validation/illustration** artifact afterwards. In reverse engineering only the second survives: scenarios are the observed, actor-visible behavior that proves the other four views describe something real.

Stakeholders are deliberately broad — end users, analysts, testers, anyone who cannot parse static structure diagrams (arc42 §6 agrees). Questions answered: *What does this system actually do, for whom? How do the pieces come together to serve a user? Which flows are architecturally significant?*

## 2. Standard diagrams & Mermaid translation

| UML original | Mermaid translation | Notes / fallback |
|---|---|---|
| **Use case diagram** (actors, use cases, system boundary) | No native Mermaid equivalent | Fallback A: `flowchart LR` with actor→use-case nodes and a `subgraph` as system boundary. Fallback B (preferred): **actors × scenarios table** — greppable and GitHub-safe. |
| **Sequence diagram** (per scenario) | `sequenceDiagram` — first-class | Supports `alt/else`, `opt`, `loop`, `par`, `break`, notes, activations. Participants at actor/component granularity, never per-method. |
| **Activity diagram** (branching workflows) | `flowchart TD` with diamond decisions | No swimlanes; encode the actor in edge labels if essential. |
| **State machine** (e.g. order lifecycle) | `stateDiagram-v2` — first-class | Use only when state, not interaction order, is the story. |
| **Collaboration/communication diagram** | No equivalent | Fallback: numbered prose steps — arc42 explicitly blesses them as a valid scenario notation. |

Skill rule of thumb: **table + one sequence diagram per significant scenario + numbered steps**; skip anything Mermaid renders worse than prose.

## 3. Discovery playbook for existing systems

Ordered, tool-agnostic steps for an AI agent in an unknown codebase:

1. **Enumerate entry points** — routes/controllers, CLI parsers, queue/topic consumers, cron registrations, webhook receivers, UI navigation maps, plugin hooks. Each is a scenario trigger.
2. **Read machine-readable contracts** — OpenAPI/Swagger, GraphQL schema, protobuf/AsyncAPI; operation names are candidate scenario titles.
3. **Mine the test suites** — E2E/acceptance/integration tests are the gold mine: names are scenarios in domain language, assertions are the flow. Feature-level tests outrank unit tests.
4. **Mine prose artifacts** — README usage sections, guides, changelogs, runbooks; then **verify each claim against code** — prose drifts.
5. **Identify actors, including invisible ones** — auth roles/permissions, seed data, IAM config, external API clients (each external system is an actor), schedulers and brokers (time and events are actors too).
6. **Select, don't enumerate** — pick 3–7 scenarios by architectural significance (cross-tier, external-facing, async, failure-bearing, or the system's raison d'être), never by endpoint count (arc42: "representative selection").
7. **Trace end-to-end at component granularity** — trigger → boundary service(s) → domain → persistence → external calls, including the failure/empty/async branches actually in code.
8. **Mark uncertainty everywhere** — tag each catalog row with evidence source and confidence (`verified via tests` / `inferred from naming` / `[TODO: verify]`). Reconstructed flows must never read as confirmed fact.

## 4. Proposed skill section

`docs/SCENARIOS/README.md` (filename for architect reconciliation with the other views' sections):

- **Actors & external systems** — one table row per actor: name, type (human role / external system / scheduler / event source), and the code evidence proving it exists.
- **Scenario catalog** — one-line table per discovered scenario: name, trigger entry point (`path:line`), primary outcome, evidence source, confidence tag.
- **Significant scenarios (3–7)** — one subsection each: trigger and preconditions in prose, numbered flow steps, one Mermaid `sequenceDiagram` at actor/component level including the failure branch if code has one.
- **System-level scenarios** — startup/shutdown, authentication/session lifecycle, background and async processing, error-and-retry behavior (arc42's runtime categories beyond user features).
- **Unknowns & gaps** — suspected scenarios that could not be verified and the missing evidence, so readers never mistake silence for absence.

## 5. When to omit

Kruchten's own framing: scenarios are the "+1" because they are redundant once the four views are complete. Omit or shrink when:

- **The catalog is the whole story** — libraries, SDKs, single-command tools, pure batch pipelines; fold the table into the logical view's entry-point list and skip the section.
- **No evidence exists** — no tests, contracts, or discoverable entry points; do not fabricate flows — record the absence in Unknowns and defer to the user interview.
- **Other views already carry the behavior** — a tiny system whose entry-point table fully answers "what does it do" gets a one-line pointer, not a section.

## 6. Pitfalls (legacy documentation)

1. **Prescription dressed as discovery** — copying intended flows from README/marketing instead of tracing code; the doc describes the promised system, not the running one.
2. **Endpoint dump** — every route listed as a "scenario"; over-enumeration destroys architectural significance and guarantees staleness.
3. **Wrong granularity** — method-level call graphs in sequence diagrams burying the actor→component story under stack frames.
4. **Missing invisible actors** — cron jobs, queue consumers, webhook receivers, ops flows, startup/shutdown, failure paths: where legacy systems hide their real behavior.
5. **False certainty** — no confidence markers, merged "should be" and "is", and conflating this view with the process view (internal concurrency flows belong to the process specialist, not here).
