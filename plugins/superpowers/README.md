# superpowers (engine plugin)

Upstream copy of the **superpowers** plugin, vendored into octo-skills for
reference and portability. The upstream README is preserved as
[UPSTREAM-README.md](UPSTREAM-README.md).

## Source

Copied (never moved) from `~/.kimi-code/plugins/managed/superpowers/` on
2026-07-13. That directory is owned by the Kimi CLI plugin manager; this copy
is a snapshot, not a live link.

## Architecture

- `.kimi-plugin/plugin.json` — Kimi CLI plugin manifest (name, skills, hooks).
- `skills/` — 14 workflow skills (brainstorming, writing-plans,
  executing-plans, subagent-driven-development, systematic-debugging, etc.).
  Each is a self-contained `<skill>/SKILL.md` directory, the same format as
  octo-skills' own `skills/`.
- `hooks/` — session-start hook scripts that inject skill-usage instructions.
- `docs/` — harness porting guides and per-platform READMEs
  (`README.kimi.md`, `README.opencode.md`, `porting-to-a-new-harness.md`).
- `.cursor-plugin/`, `.claude-plugin/`, `.codex-plugin/`, `.opencode/`,
  `.agents/`, `.pi/` — parallel manifests letting the same plugin load under
  Cursor, Claude, Codex, OpenCode, generic agents, and pi.
- `tests/` — upstream test suites per harness.
- Root-level upstream tooling and metadata: `package.json`, `LICENSE`,
  per-harness `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`, `scripts/`, `assets/`,
  `.github/`, plus other upstream files (e.g. `CODE_OF_CONDUCT.md`,
  `RELEASE-NOTES.md`, `.pre-commit-config.yaml`).

## Relationship to octo-skills skills

Individual superpowers skills that we want to deploy standalone (e.g.
`writing-plans`) are copied into the top-level `skills/` directory. This
`plugins/superpowers/` tree is the complete upstream reference; the `skills/`
copies are what `octo-skills deploy` links into CLI configs.

## Refreshing the snapshot

```bash
rsync -a --delete --exclude .git --exclude .DS_Store --exclude __pycache__ ~/.kimi-code/plugins/managed/superpowers/ plugins/superpowers/
mv plugins/superpowers/README.md plugins/superpowers/UPSTREAM-README.md
git checkout plugins/superpowers/README.md  # restore localized README
```
