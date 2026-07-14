# Physical view — research findings

Scope: Kruchten's **Physical view** (a.k.a. Deployment view), re-framed for *reverse-engineering* documentation from an existing codebase.

## 1. Definition & stakeholder concerns

Kruchten (1995): the physical view *"describes the mapping(s) of the software onto the hardware and reflects its distributed aspect"* ([paper, UBC mirror](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf)). It exists primarily to address **non-functional requirements**: availability, reliability/fault-tolerance, performance/throughput, scalability. Elements: processing **nodes**, **networks** connecting them, and the **mapping** of processes/tasks/objects onto nodes. Kruchten explicitly expects *multiple configurations* (development/test topologies vs. deployed topologies per site or customer) — a point that maps cleanly onto modern dev/staging/prod environments.

- **Readers:** system engineers, SREs/DevOps, administrators, and (secondarily) developers who must reason about where code runs. Per [arc42 §7](https://docs.arc42.org/section-7/), capture only infrastructure elements *needed to show the deployment of your building blocks* — not a data-center inventory.
- **Questions answered:** What runs where? Which deployable unit lives on which node? How do nodes communicate (protocol, direction, sync/async)? What lies outside our control (managed services, third parties)? How does software reach the nodes (provisioning, release)? How do environments differ?

## 2. Standard diagrams & Mermaid translation

**UML deployment diagram** — canonical notation: nodes as 3D boxes with «device» / «execution environment» stereotypes (nestable), deployed **artifacts** inside them, and **communication paths** annotated with protocol and multiplicity. Kruchten notes large systems need *two* diagrams: one topology-only, one with the process→node mapping overlaid.

Mermaid translations, in order of practicality:

1. **Flowchart with nested `subgraph`s (recommended default).** Subgraphs = nodes/zones (networks, hosts, containers); nodes inside = deployables; labeled edges = protocols/ports (`-->|HTTPS 443|`). Universally rendered on GitHub; only option that labels connections.
2. **`C4Deployment`** ([Mermaid C4 docs](https://mermaid.js.org/syntax/c4.html)) — `Deployment_Node` nesting + `Container`/`ContainerDb` + `Rel(label, techn)`. Closest expressive match to UML deployment. Caveats: explicitly *experimental*, fixed styling, layout driven by statement order, PlantUML-flavored syntax.
3. **`architecture-beta`** ([Mermaid architecture docs](https://mermaid.ai/open-source/syntax/architecture.html)) — groups (nestable), services, directional edges, junctions; built-in icons limited to `cloud/database/disk/internet/server` (iconify packs need JS registration unavailable in GitHub-rendered Markdown); force-directed layout; **edges cannot carry labels** — protocol/port info is inexpressible. Use only for high-level cloud-typology sketches.

**What Mermaid cannot express:** communication-path multiplicity/capacity, artifact stereotypes, icon vocab beyond the defaults, precise geographic/zone layout. Fallback rule for the skill: **flowchart+subgraphs as the canonical diagram; put protocol, port, multiplicity, and capacity facts in a companion table** rather than fighting the notation.

## 3. Discovery playbook (existing systems)

Goal: assert only what the repo *evidences*; everything else is marked inferred.

1. **Find deployable boundaries.** Multiple entry points (multiple `main`s / `bin` entries, multiple Dockerfiles, Procfile, worker vs. server processes) → the units that can be placed on nodes.
2. **Read infrastructure-as-code** (strongest evidence): `Dockerfile*`, `docker-compose*.yml`, k8s manifests/Helm/Kustomize, Terraform/Pulumi/CDK, Ansible, serverless configs. These literally encode the topology.
3. **Read CI/CD definitions** (`.github/workflows`, `.gitlab-ci.yml`, `Jenkinsfile`, …): deploy steps reveal target environments and the release path — and may *contradict* IaC (e.g., k8s manifests exist but CI rsyncs to a single VM). Note conflicts explicitly.
4. **Mine environment config**: `.env.example`, `application.yml`, config dirs → environment list (dev/staging/prod), ports, external endpoints, connection strings.
5. **Trace network clients in code**: HTTP/gRPC clients, DB drivers, queue producers/consumers, service-discovery config, reverse-proxy configs (nginx) → edges between nodes and external dependencies.
6. **Catalog external dependencies**: cloud SDK imports, third-party API calls, managed service endpoints → nodes outside the system's control.
7. **Mark uncertainty**: tag each claim `[VERIFIED: <file>]`, `[INFERRED: <reasoning>]`, or `[UNVERIFIED — needs ops confirmation]`. Never invent topology to make a diagram symmetrical. Record the discovery date — deployment docs rot faster than any other view because topology changes without code changes.

## 4. Proposed skill section

`docs/ARCHITECTURE/PHYSICAL.md` (spoke file; links back to `docs/README.md` and sibling views).

- **Node topology** — one Mermaid diagram (flowchart+subgraphs) of nodes and zones; text names what each node *is*, not what it should be.
- **Deployable units & mapping** — table mapping each deployable (from the Development view) to the node(s) where it runs; the physical view's core deliverable.
- **Communication paths** — table of node-to-node and node-to-external connections: protocol, port, direction, sync/async.
- **Environments** — matrix of dev/staging/prod (or per-site) differences, sourced from config and CI deploy targets; one row per environment actually evidenced.
- **External dependencies** — list of managed services and third parties outside system control, each with the repo file that proves the dependency.
- **Release path** — short sequence: how an artifact reaches a node (CI pipeline, IaC apply, manual step); one diagram only if non-obvious.
- **Evidence & uncertainty** — table of sources used and a list of `[INFERRED]`/`[UNVERIFIED]` claims with owners to confirm.

## 5. When to omit

Kruchten's tailoring: views are concurrent, not mandatory. Omit (or collapse to 2–3 lines in the hub README) when:

- **Single-node, single-process deployment** — one artifact, one run command (`docker compose up`, one VM, one static host). A topology diagram of one box adds nothing; link the run command instead.
- **The project is a library/SDK** with no deployment of its own — document only the artifact contract.
- **Deployment is owned outside the codebase** (deployed by another team, no IaC or deploy config in-repo) — write one pointer paragraph marked `[UNVERIFIED]` rather than inventing infrastructure.

## 6. Pitfalls

1. **Logical view in disguise** — drawing components/services with server icons. Kruchten opened his paper on exactly this failure: boxes that are simultaneously "running programs, chunks of source code, and physical computers." Nodes must be *places*, not code.
2. **Aspirational topology** — documenting the intended k8s/microservice design while evidence (CI, compose) shows something else. Discovery discipline beats template-filling.
3. **Topology without mapping** — a hardware/cloud diagram that never states which deployable runs where; the mapping *is* the view (Kruchten; arc42 "Mapping" subsection).
4. **Boundary creep** — documenting the provider's entire network instead of "only those infrastructure elements needed to show deployment" (arc42).
5. **No decay strategy** — no evidence citations or verification date, so the doc silently lies after the next infra change.

## Sources

- Kruchten, P. (1995). [*Architectural Blueprints — The "4+1" View Model of Software Architecture*](https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf), IEEE Software 12(6).
- [4+1 architectural view model — Wikipedia](https://en.wikipedia.org/wiki/4%2B1_architectural_view_model) (stakeholder = system engineer; UML deployment diagram).
- [arc42 §7 Deployment view](https://docs.arc42.org/section-7/).
- [Mermaid Architecture diagrams](https://mermaid.ai/open-source/syntax/architecture.html); [Mermaid C4 diagrams](https://mermaid.js.org/syntax/c4.html).
