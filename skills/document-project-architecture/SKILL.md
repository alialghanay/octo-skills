---
name: document-project-architecture
description: Generate structured, GitHub-renderable technical documentation for an existing codebase. Creates a hub-and-spoke docs structure covering architecture, code design patterns, features/caching, and CI secrets. Read-only on source code.
---

# document-project-architecture

A skill for generating structured, GitHub-renderable technical documentation for an existing codebase. The skill is read-only: it explores the project and writes docs, but never edits application source code.

## When to use

Use this skill when you need to produce or refresh technical documentation for a project, including:

- High-level architecture overview with diagrams.
- Code design patterns used in the project.
- Feature module map and onboarding checklist.
- Caching strategy and future ideas.
- CI/CD secrets and release process reference.

## Supported project types

Currently supported:

1. **Flutter** — Clean Architecture + BLoC/Cubit patterns.
2. **React / Next.js** — component-based frontend projects.
3. **Laravel** — PHP backend/API projects.
4. **Python** — backend services, APIs, or scripting apps.

If the project type cannot be detected or is unsupported, stop and report:

```
Unsupported project type. Currently supported: Flutter, React/Next.js, Laravel, Python.
```

## Output structure

Create docs in a hub-and-spoke layout:

```
docs/
├── README.md                      # Hub index
├── ARCHITECTURE/
│   └── README.md                  # High-level architecture + diagrams
├── CODE_DESIGNS/
│   └── README.md                  # Concrete code design patterns
├── FEATURES_AND_CACHING/
│   └── README.md                  # Feature map, onboarding, caching strategy
└── CI_SECRETS/                    # Only if CI config is detected
    └── README.md
```

If any of these folders/files already exist, merge and clean rather than replace blindly. Preserve content that is still accurate; rewrite or remove outdated content.

## Workflow

1. **Detect project type**
   - Look for `pubspec.yaml` → Flutter.
   - Look for `package.json` with `next` or `react` → React/Next.js.
   - Look for `composer.json` or `artisan` → Laravel.
   - Look for `pyproject.toml`, `requirements.txt`, or `*.py` → Python.
   - If ambiguous, ask the user to choose.
   - If unsupported, refuse and exit.

2. **Explore the codebase**
   - Read key config files (`pubspec.yaml`, `package.json`, `composer.json`, `pyproject.toml`, etc.).
   - Identify architecture style, state management, dependencies, entry points, CI/CD files, and storage/network clients.
   - Note existing docs and merge them if present.

3. **Generate docs**
   - Use Mermaid for architecture and data-flow diagrams. Fall back to plain text diagrams only if Mermaid is unsupported.
   - Use abstract code examples (signatures and small snippets), not full implementations.
   - Use standard GitHub Markdown. Do not use Obsidian Wikilinks or callouts.
   - Highlight important notes and warnings with `> **Important:**` or `> **Warning:**` blockquotes.

4. **Link everything**
   - Every docs file must link back to `docs/README.md` and to the other docs sections.
   - `docs/README.md` must link back to the root `README.md`.
   - If the root `README.md` does not link to `docs/`, add a link without overwriting existing content.

## Docs content by section

### `docs/README.md`
- One-line project identity.
- Docs map table linking to each section.
- Quick context bullets (stack, architecture, state, storage, flavors/deployment if applicable).
- Important and warning callouts in plain Markdown.

### `docs/ARCHITECTURE/README.md`
- One-paragraph project identity.
- Mermaid diagram: layered architecture (UI/Presentation → Domain → Data → Network → Platform Services).
- Mermaid diagram: unidirectional data flow with success and failure branches.
- Mermaid diagram or tree: directory layout.
- Layer responsibilities (Presentation, Domain, Data).
- Core/shared modules table.
- Entry points / flavors / deployment matrix if applicable.
- Docs map linking to other sections.
- Important/warning callouts for critical constraints.

### `docs/CODE_DESIGNS/README.md`
- State management pattern (e.g., GlobalCubit for Flutter, hooks/context for React, service/providers for Laravel/Python).
- UseCase / business logic pattern.
- Repository / data access pattern.
- Data source / API client pattern.
- Dependency injection pattern if used.
- Error handling pattern.
- UI binding pattern.
- Safety guards and mandatory checks.
- Pagination or list handling if applicable.

### `docs/FEATURES_AND_CACHING/README.md`
- Current feature modules table.
- Feature onboarding checklist.
- Current caching/storage approach.
- Proposed improvements table.
- Mermaid diagram for caching architecture.
- Planned / discussed ideas list.
- Decision log table.

### `docs/CI_SECRETS/README.md` (only if CI detected)
- Workflows overview.
- Required secrets table.
- Local-only secrets if any.
- Deprecated secrets if any.
- Setup instructions.
- Release process and distribution matrix.
- Build numbers / versioning notes.

## Rules

- **Read-only on source code.** Do not edit application files. If something is unclear, mark `[TODO]` or ask.
- **No Obsidian syntax.** Use standard Markdown links (`[Text](../FOLDER/)`).
- **No marketing fluff.** Write for senior engineers.
- **Keep code examples abstract.** Signatures and short snippets only.
- **Auto-include CI secrets doc only when CI is present.**
- **Always verify generated links** are relative and point to existing folders.

## Example invocation

```
Generate architecture documentation for this Flutter project.
```

The agent should then detect the project type, explore the codebase, and create the docs structure described above.
