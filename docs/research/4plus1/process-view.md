# Research: The Process View (Kruchten 4+1)

Reverse-engineering guidance for documenting an **existing** system's runtime/concurrency structure. Sources: [Kruchten, *Architectural Blueprints—The "4+1" View Model*, IEEE Software 12(6), 1995](https://doi.org/10.1109/52.469759); [Bass, Clements & Kazman, *Software Architecture in Practice*, ch. 2.5](https://people.ece.ubc.ca/matei/EECE417/BASS/ch02lev1sec5.html); [Visual Paradigm 4+1 UML guide](https://www.visual-paradigm.com/guide/comprehensive-guide-to-uml-architecture-the-41-view-model/); [arc42 §6 Runtime View](https://docs.arc42.org/section-6/); [Mermaid docs](https://mermaid.js.org/intro/).

## 1. Definition & stakeholder concerns

The process view is the system's **component-and-connector structure at runtime**: units are processes, threads, tasks, jobs, actors; connectors are communication, synchronization, and exclusion mechanisms (queues, RPC, events, shared memory, locks, transactions). Kruchten: it "describes the design's concurrency and synchronization aspects" and the "distribution of functionality."

Questions it answers:
- What execution units exist (processes, thread pools, workers, schedulers, event loops) and what triggers each?
- How do they interact — synchronously (RPC, in-process calls) or asynchronously (queues, pub/sub, events)?
- Where is parallelism real vs. logical; where do units contend?
- What are the timing, ordering, retry, and failure/recovery behaviors?
- Which entities have lifecycle state machines?

**Readers:** system/performance engineers, SREs, backend developers, integrators. Kruchten notes system engineers approach architecture "first from the physical view, then the process view". For reverse-engineering, its job is **discovery**: report the runtime structure that actually exists, with evidence — never the one the framework "usually" has.

## 2. Standard diagrams → Mermaid translation

| UML classic | Captures | Mermaid translation | Gaps & fallback |
|---|---|---|---|
| Sequence diagram | Message flow between runtime participants over time | `sequenceDiagram` — `->>`/`-->>` sync/async, `alt`/`opt`/`loop`/`par`/`critical`, activations, `create`/`destroy`, `Note over` | No timing constraints or guards; encode as `Note over`. No signal-vs-call distinction; name messages `«async» deliver`. |
| Communication diagram | Same interactions, topology-emphasized | **Not supported.** Fall back to `sequenceDiagram` (preferred) or `flowchart` with message-labeled edges. |
| Activity diagram | Workflows, fork/join parallelism, swimlanes | `flowchart` — decisions `{ }`, parallel branches, `subgraph` as swimlane | No native swimlanes, object flows, or fork/join bars; use subgraphs + labeled edges, depth ≤3. |
| State machine diagram | Entity/component lifecycle states | `stateDiagram-v2` — composite states, `<<choice>>`, `<<fork>>`/`<<join>>`, concurrent regions (`--`) | No inline entry/exit/do activities; put them in state descriptions (`state X : entry: connect`). |
| Timing diagram | Schedules, deadlines, durations | **Not supported.** Use `gantt` for cron windows, or a table for deadlines/timeouts. |

Rule: Mermaid first; where a construct is inexpressible, annotate with notes or fall back to a table — never silently drop semantics.

## 3. Discovery playbook for existing systems

Signal-hunting, in order:

1. **Entry points & process topology.** Find `main`/entrypoint files; process-spawning calls (`fork`, `spawn`, `Process.start`, goroutines); process managers (Procfile, systemd units, supervisor, PM2, Dockerfile `CMD`, compose services, k8s Deployments/Jobs/CronJobs). Each independently-started unit is a process-view element.
2. **Concurrency primitives.** Grep for thread/executor/pool construction, async runtimes (`asyncio`, event loops, reactor patterns), actor libraries, worker frameworks (Celery/Sidekiq/Bull-style). Record pool sizes from config.
3. **IPC & messaging.** Queue/topic/exchange names in config and client code; pub/sub subscribers; gRPC/streaming endpoints; webhooks (emitted and received); shared stores used for coordination (cache locks, DB polling).
4. **Synchronization & contention.** Locks/mutexes/semaphores/atomics, DB transactions and isolation hints, optimistic-locking version columns, distributed locks, idempotency keys. Note *what* is shared and *who* competes.
5. **Scheduling.** Cron expressions, scheduled-job registrations, retry/backoff policies, dead-letter queues, timeouts.
6. **State machines.** Explicit state enums + transition tables, workflow engines (Temporal/Camunda-style), status lifecycle fields with guarded transitions.
7. **Cross-check with runtime evidence.** Log formats (trace/correlation IDs), metrics, APM config confirm which interactions actually fire.

**Inference rules:** use three confidence tiers — *confirmed* (code/config evidence, cite `path:line`), *inferred* (framework default, e.g. "ORM implies a connection pool — unverified"), *unknown*. Every diagram edge traces to evidence or is labeled `[inferred]`. Absence of a signal ("no queue config found") is itself a finding worth stating.

## 4. Proposed skill section

**File:** `docs/ARCHITECTURE/process-view.md` (linked from hub `docs/README.md`).

- **Scope & confidence** — One paragraph: the runtime behavior covered, plus the confirmed/inferred/unknown legend.
- **Execution units inventory** — Table of every process/thread-pool/worker/scheduler: name, type, trigger (request, timer, message, boot), entry point with `path:line` evidence.
- **Process interaction map** — One Mermaid sequence or flowchart diagram of how units communicate; edges labeled with mechanism (queue name, protocol, event).
- **Key runtime scenarios** — 2–5 Mermaid `sequenceDiagram`s of the most important end-to-end flows, including at least one failure/retry path, each with evidence links.
- **Concurrency & synchronization** — Where parallelism exists, which resources are shared, which locking/transaction mechanisms protect them, and known contention risks.
- **Scheduling & background work** — Table of timers/jobs/retries: schedule or trigger, payload, failure behavior (retry, dead-letter, alerting).
- **State machines** *(conditional)* — Mermaid `stateDiagram-v2` for any entity with an explicit lifecycle; omit subsection if none found.
- **Open questions** — Inferred or unverifiable behavior, each with the evidence that would resolve it.

## 5. When to omit

Per Kruchten's tailoring principle and Bass et al. ("if there is only one process, then the process structure collapses to a single node"), omit when the system is single-process AND single-threaded, purely synchronous request/response, with no background jobs, queues, schedulers, or lifecycle state machines — e.g., a batch CLI, static-site generator, or simple CRUD monolith. **What the skill does instead:** still run the discovery checklist, then emit one paragraph in the architecture overview — "Process view assessed and omitted: execution is single-threaded/synchronous; no queues, workers, or cron configuration found (evidence: …)". Omission is a documented decision, not silence.

## 6. Pitfalls

1. **Confusing module structure with process structure.** A class/call-graph diagram is the development view; the process view is runtime units and their interactions. No threads/processes/messages → not a process view.
2. **Hallucinating the "typical" architecture.** Assuming a queue or microservice topology because the framework commonly has one. Every element needs a code/config citation or an `[inferred]` label.
3. **Missing implicit concurrency.** Event loops, web-server worker processes, connection pools, runtime-managed threads, and async I/O are process-view content even without an explicit `Thread` call.
4. **Happy-path-only diagrams.** Omitting timeouts, retries, dead-letters, and contention points removes exactly what the view exists to expose (performance, availability, deadlock risk).
5. **Wrong granularity / mega-diagrams.** Intra-process method calls (too fine) or a 40-participant mega-sequence (too coarse); scenario-level flows of 3–8 participants are the sweet spot.
