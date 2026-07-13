# octo-skills

Modular, cross-platform AI skills, prompts, and automation scripts — one repo as the source of truth, deployed into local CLI/agent configurations via symlinks.

## Quickstart

```bash
git clone https://github.com/alialghanay/octo-skills.git ~/repo/octo-skills
cd ~/repo/octo-skills && npm link
octo-skills deploy
```

`octo-skills deploy` symlinks every skill in `skills/` into the supported CLI config directories (backing up any existing real directory to `<name>.bak`). Once published or referenced by git URL, `npx octo-skills deploy` / `npx github:alialghanay/octo-skills deploy` runs the same command with no install step.

## Skills catalog

| Skill | Purpose | Compatibility |
|---|---|---|
| [document-project-architecture](skills/document-project-architecture/SKILL.md) | Generate structured, GitHub-renderable technical documentation for a codebase (hub-and-spoke docs: architecture, patterns, features, CI secrets). Read-only on source. | Kimi CLI · Claude · OpenCode |
| [grill-me](skills/grill-me/SKILL.md) | Interview the user relentlessly about a plan or design until every branch of the decision tree is resolved. | Kimi CLI · Claude · OpenCode |
| [improve](skills/improve/SKILL.md) | Senior-advisor codebase audit producing prioritized, self-contained implementation plans for other agents to execute. Strictly read-only. | Kimi CLI · Claude · OpenCode |
| [tasks-init](skills/tasks-init/SKILL.md) | Initialize a `tasks/` directory with README.md, master TASKS.md, and today's daily log. | Kimi CLI · Claude · OpenCode |

## Repository layout

```
octo-skills/
├── README.md            # This file
├── AGENTS.md            # Platform matrix: versions, requirements, skill formats
├── skills/              # One self-contained folder per skill
│   └── <skill-name>/
│       ├── SKILL.md     # Skill card (YAML frontmatter + instructions)
│       └── ...          # Optional references/, scripts/, examples/
├── bin/
│   └── cli.js           # `octo-skills` CLI entry point
├── lib/
│   └── deploy.js        # Symlink skills into local CLI config dirs
├── package.json         # CLI manifest (`bin: octo-skills`)
├── test/
│   └── deploy.test.js   # Node test-runner suite for deploy logic
└── templates/
    └── SKILL.template.md  # Boilerplate for authoring new skills
```

## Adding a new skill

1. `cp templates/SKILL.template.md skills/<skill-name>/SKILL.md`
2. Fill in the frontmatter (`name`, `description`) and the body.
3. `octo-skills deploy` to link it into your local CLIs.
4. Commit and push.

See `AGENTS.md` for per-platform format and versioning details.
