# AGENTS.md

Environment contract for the `octo-skills` repository: the target CLIs, their verified versions, system requirements, and the structural configuration each one expects for skills.

## Verified local environment (this machine)

| Component | Version | Source |
|---|---|---|
| macOS | Darwin (arm64) | `uname` |
| Kimi CLI | 0.23.6 | `kimi --version` |
| OpenCode CLI | 1.14.44 | `opencode --version` |
| Claude CLI | _not installed_ | `claude --version` → not found |
| git | 2.54.0 | `git --version` |
| gh | 2.92.0 | `gh --version` (authed as `alialghanay`) |

## System requirements

- Node.js >= 18 (verified locally: v26.0.0) — required for the octo-skills CLI.
- bash only for ad-hoc commands; deployment logic is Node-native (bin/cli.js), no shell dependencies.
- `git` for version control; `gh` (authenticated) only for the initial repo creation/push.
- No other dependencies — skills are plain Markdown.

## Target platforms

### Kimi CLI (verified, 0.23.6)

- **User skills directory:** `~/.kimi-code/skills/<skill-name>/SKILL.md`
- **Project skills directory:** `.kimi-code/skills/` (project scope overrides user scope)
- **Format:** `SKILL.md` with YAML frontmatter. Observed fields: `name`, `description` (required); `whenToUse`, `type`, `disableModelInvocation` (optional).
- **Invocation:** model-dispatched via the `Skill` tool when the description matches, or explicitly by the user.

### Claude CLI (target — not locally verified)

- **User skills directory:** `~/.claude/skills/<skill-name>/SKILL.md`
- **Format:** `SKILL.md` with YAML frontmatter (`name`, `description`). Compatible with the same skill folders used here; this machine previously symlinked `~/.claude/skills/*` → `~/.agents/skills/*`.
- **Status:** conventions per public Claude Code docs; install Claude CLI and verify before claiming support.

### OpenCode CLI (target — 1.14.44 installed, skill support not locally verified)

- **Config root:** `~/.config/opencode/` (exists locally; no skill directory present yet).
- **Expected skills directory:** `~/.config/opencode/skill/<skill-name>/SKILL.md` per upstream OpenCode docs (Claude-compatible skill format).
- **Status:** verify against the installed build before deploying skills there; `bin/cli.js` does not target OpenCode until confirmed.

## Repository conventions

- One folder per skill under `skills/`, named exactly as the skill's `name` frontmatter field.
- The repo is the **source of truth**; local CLI configs contain symlinks created by `octo-skills deploy` (`bin/cli.js`), never independent copies.
- Keep skills platform-neutral: no CLI-specific tool names in skill bodies unless the skill is explicitly scoped to one platform.
- `octo-skills deploy` backs up any pre-existing real directory to `<name>.bak` before linking; it never deletes data.
