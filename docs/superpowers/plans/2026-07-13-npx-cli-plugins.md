# npx CLI + Skill/Plugin Ingestion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `octo-skills` runnable as a Node CLI (`octo-skills deploy`), ingest the `ui-ux-pro-max` and `writing-plans` skills from their on-disk sources, and add a `plugins/` capability seeded with a copy of the `superpowers` plugin.

**Architecture:** The shell deploy logic moves into `lib/deploy.js` (pure `fs`/`path`, testable functions) behind a thin `bin/cli.js` argv dispatcher, mapped via `package.json`'s `bin` field so `npm link` / `npx github:alialghanay/octo-skills` exposes an `octo-skills` command. Tests use the built-in `node:test` runner — zero npm dependencies. New skills and the plugin are copied (never moved) from `~/.kimi-code/plugins/managed/` so the live Kimi CLI install keeps working.

**Tech Stack:** Node.js v26.0.0 (verified), `node:test`, `node:assert`, plain CommonJS, no third-party packages.

## Global Constraints

- Node >= 18 (`engines` field); verified locally: node v26.0.0, npm 11.12.1.
- No npm dependencies — `fs`, `path`, `os`, `node:test`, `node:assert/strict` only.
- Never modify anything under `~/.kimi-code/plugins/managed/` — copy out of it only. It is a plugin-manager-owned directory; moving `superpowers` would break the active Kimi CLI session.
- Copy operations must exclude `.git`, `__pycache__`, and `.DS_Store`.
- Symlink targets: `~/.kimi-code/skills/` and `~/.agents/skills/` only (same as current `deploy.sh`).
- Repo conventions from AGENTS.md still apply: one folder per skill under `skills/`, repo is source of truth.
- All commits on branch `main`, remote `origin` = github.com/alialghanay/octo-skills.

## File Structure

| File | Responsibility |
|---|---|
| `package.json` | Package metadata, `bin` mapping, `test` script, `engines` |
| `lib/deploy.js` | `deploy()` / `deploySkill()` — symlink + backup logic, no argv/IO side effects beyond logging callback |
| `bin/cli.js` | Shebang entry point: argv parsing, target list, calls `lib/deploy.js` |
| `test/deploy.test.js` | `node:test` suite covering link/backup/idempotency/error paths |
| `skills/ui-ux-pro-max/` | Copied skill (SKILL.md + scripts/ + data/) |
| `skills/writing-plans/` | Copied skill (SKILL.md + reference prompt) |
| `plugins/superpowers/` | Copied plugin tree + localized `README.md` (upstream README preserved as `UPSTREAM-README.md`) |
| `README.md` | Root catalog split into Core Skills / Custom Workflows / Engine Plugins; new usage instructions |
| `AGENTS.md` | Add Node.js to requirements; replace `deploy.sh` references with `octo-skills deploy` |
| `scripts/deploy.sh` | Deleted — logic superseded by `bin/cli.js` |

---

### Task 1: package.json + deploy library with TDD

**Files:**
- Create: `package.json`
- Create: `test/deploy.test.js`
- Create: `lib/deploy.js`

**Interfaces:**
- Produces: `deploy({ skillsDir, targets, log })` → `{ linked, backedUp, skipped }`; `deploySkill({ skillDir, skillName, targetRoot })` → `{ link, action: 'linked'|'skipped', backup: string|null }`. `log` defaults to `console.log`; tests pass a no-op.

- [ ] **Step 1: Write package.json**

```json
{
  "name": "octo-skills",
  "version": "0.1.0",
  "description": "Modular, cross-platform AI skills, prompts, and automation scripts",
  "license": "MIT",
  "bin": {
    "octo-skills": "bin/cli.js"
  },
  "scripts": {
    "test": "node --test test/"
  },
  "engines": {
    "node": ">=18"
  }
}
```

- [ ] **Step 2: Write the failing test**

Create `test/deploy.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { deploy } = require('../lib/deploy');

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'octo-test-'));
  const skillsDir = path.join(root, 'skills');
  const target = path.join(root, 'target');
  fs.mkdirSync(path.join(skillsDir, 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(skillsDir, 'alpha', 'SKILL.md'), 'name: alpha\n');
  return { root, skillsDir, target };
}

const noop = () => {};

test('links a skill into an empty target', () => {
  const { skillsDir, target } = makeSandbox();
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 1);
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isSymbolicLink(), true);
  assert.equal(fs.readlinkSync(path.join(target, 'alpha')), path.join(skillsDir, 'alpha'));
});

test('backs up an existing real directory to <name>.bak before linking', () => {
  const { skillsDir, target } = makeSandbox();
  fs.mkdirSync(path.join(target, 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(target, 'alpha', 'old.md'), 'old\n');
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.backedUp, 1);
  assert.equal(fs.readFileSync(path.join(target, 'alpha.bak', 'old.md'), 'utf8'), 'old\n');
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isSymbolicLink(), true);
});

test('throws when both the target and its .bak already exist', () => {
  const { skillsDir, target } = makeSandbox();
  fs.mkdirSync(path.join(target, 'alpha'), { recursive: true });
  fs.mkdirSync(path.join(target, 'alpha.bak'), { recursive: true });
  assert.throws(() => deploy({ skillsDir, targets: [target], log: noop }), /resolve manually/);
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isDirectory(), true);
});

test('is idempotent: second run skips correct links', () => {
  const { skillsDir, target } = makeSandbox();
  deploy({ skillsDir, targets: [target], log: noop });
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.skipped, 1);
  assert.equal(summary.linked, 0);
});

test('replaces a symlink pointing at the wrong source', () => {
  const { root, skillsDir, target } = makeSandbox();
  fs.mkdirSync(target, { recursive: true });
  fs.symlinkSync(path.join(root, 'elsewhere'), path.join(target, 'alpha'), 'dir');
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 1);
  assert.equal(fs.readlinkSync(path.join(target, 'alpha')), path.join(skillsDir, 'alpha'));
});

test('deploys every skill directory and reports combined counts', () => {
  const { skillsDir, target } = makeSandbox();
  fs.mkdirSync(path.join(skillsDir, 'beta'));
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 2);
  assert.deepEqual(
    fs.readdirSync(target).sort(),
    ['alpha', 'beta'],
  );
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test`
Expected: FAIL with `Cannot find module '../lib/deploy'`

- [ ] **Step 4: Write lib/deploy.js**

```js
'use strict';

const fs = require('fs');
const path = require('path');

function deploySkill({ skillDir, skillName, targetRoot }) {
  const link = path.join(targetRoot, skillName);
  const result = { link, action: 'linked', backup: null };

  let stat = null;
  try {
    stat = fs.lstatSync(link);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  if (stat) {
    if (stat.isSymbolicLink()) {
      if (fs.readlinkSync(link) === skillDir) {
        result.action = 'skipped';
        return result;
      }
      fs.unlinkSync(link);
    } else {
      const backup = `${link}.bak`;
      if (fs.existsSync(backup)) {
        throw new Error(`${link} exists and ${backup} already exists; resolve manually.`);
      }
      fs.renameSync(link, backup);
      result.backup = backup;
    }
  }

  fs.symlinkSync(skillDir, link, 'dir');
  return result;
}

function deploy({ skillsDir, targets, log = console.log }) {
  const summary = { linked: 0, backedUp: 0, skipped: 0 };

  for (const targetRoot of targets) {
    fs.mkdirSync(targetRoot, { recursive: true });
  }

  const skillNames = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const skillName of skillNames) {
    const skillDir = path.join(skillsDir, skillName);
    for (const targetRoot of targets) {
      const result = deploySkill({ skillDir, skillName, targetRoot });
      if (result.action === 'skipped') {
        summary.skipped += 1;
      } else {
        if (result.backup) {
          summary.backedUp += 1;
          log(`backed up: ${result.link} -> ${result.backup}`);
        }
        log(`linked: ${result.link} -> ${skillDir}`);
        summary.linked += 1;
      }
    }
  }

  return summary;
}

module.exports = { deploy, deploySkill };
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test`
Expected: PASS — 6 tests, 0 failures.

- [ ] **Step 6: Commit**

```bash
git add package.json lib/deploy.js test/deploy.test.js
git commit -m "feat: add Node deploy library with node:test coverage"
```

---

### Task 2: bin/cli.js entry point + end-to-end verification

**Files:**
- Create: `bin/cli.js`

**Interfaces:**
- Consumes: `deploy()` from `lib/deploy.js` (Task 1).
- Produces: executable `octo-skills deploy` command; exit code 0 on success/help, 1 on unknown command.

- [ ] **Step 1: Write bin/cli.js**

```js
#!/usr/bin/env node
'use strict';

const os = require('os');
const path = require('path');
const { deploy } = require('../lib/deploy');

const REPO_ROOT = path.resolve(__dirname, '..');
const TARGETS = [
  path.join(os.homedir(), '.kimi-code', 'skills'),
  path.join(os.homedir(), '.agents', 'skills'),
];

function usage() {
  console.log('Usage: octo-skills <command>\n\nCommands:\n  deploy   Symlink all skills into local CLI skill directories');
}

const command = process.argv[2];

if (command === 'deploy') {
  const summary = deploy({
    skillsDir: path.join(REPO_ROOT, 'skills'),
    targets: TARGETS,
  });
  console.log('---');
  console.log(
    `done: ${summary.linked} linked, ${summary.backedUp} backed up, ${summary.skipped} already correct`,
  );
} else {
  usage();
  process.exit(command ? 1 : 0);
}
```

- [ ] **Step 2: Make it executable and run against the live machine**

```bash
chmod +x bin/cli.js
node bin/cli.js deploy
```

Expected: `done: 0 linked, 0 backed up, 8 already correct` (4 skills × 2 targets from the existing deploy.sh run).

- [ ] **Step 3: Verify the npx-style invocation via npm link**

```bash
npm link
octo-skills deploy
```

Expected: same output as Step 2. Then verify the unknown-command path: `octo-skills bogus; echo $?` prints usage and `1`.

- [ ] **Step 4: Commit**

```bash
git add bin/cli.js
git commit -m "feat: add octo-skills CLI entry point (bin/cli.js)"
```

---

### Task 3: Retire deploy.sh and update docs references

**Files:**
- Delete: `scripts/deploy.sh`
- Modify: `AGENTS.md` (requirements + repository conventions sections)
- Modify: `README.md` (quickstart)

**Interfaces:**
- Consumes: working `bin/cli.js` from Task 2.

- [ ] **Step 1: Remove the shell script and empty scripts dir**

```bash
git rm scripts/deploy.sh
rmdir scripts
```

- [ ] **Step 2: Update AGENTS.md**

In the system-requirements list, add a line:
`- Node.js >= 18 (verified locally: v26.0.0) — required for the octo-skills CLI.`
Remove the line `POSIX shell (bash); all scripts are ...` and replace with:
`- bash only for ad-hoc commands; deployment logic is Node-native (bin/cli.js), no shell dependencies.`
In repository conventions, replace the `deploy.sh` bullet with:
`- Local CLI configs contain symlinks created by octo-skills deploy (bin/cli.js), never independent copies.`
Replace the remaining `deploy.sh` mention (`deploy.sh backs up...`) with `octo-skills deploy backs up any pre-existing real directory to <name>.bak before linking; it never deletes data.`

- [ ] **Step 3: Update README.md quickstart**

Replace the quickstart code block with:

````markdown
```bash
git clone https://github.com/alialghanay/octo-skills.git ~/repo/octo-skills
cd ~/repo/octo-skills && npm link
octo-skills deploy
```
````

Replace the paragraph after it with:
`octo-skills deploy symlinks every skill in skills/ into the supported CLI config directories (backing up any existing real directory to <name>.bak). Once published or referenced by git URL, npx octo-skills deploy / npx github:alialghanay/octo-skills deploy runs the same command with no install step.`

- [ ] **Step 4: Verify no stale references remain**

Run: `grep -rn "deploy.sh" README.md AGENTS.md bin lib test package.json || echo clean`
Expected: `clean`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor: retire deploy.sh in favor of octo-skills CLI"
```

---

### Task 4: Ingest ui-ux-pro-max and writing-plans skills

**Files:**
- Create: `skills/ui-ux-pro-max/` (copied tree)
- Create: `skills/writing-plans/` (copied tree)

**Interfaces:**
- Produces: two new skill dirs deployable by the unchanged `deploy()` — `octo-skills deploy` will link them on the next run.

- [ ] **Step 1: Copy ui-ux-pro-max skill from its plugin source**

Source (verified on disk): `~/.kimi-code/plugins/managed/ui-ux-pro-max/.claude/skills/ui-ux-pro-max/` — contains `SKILL.md`, `scripts/` (Python), `data/` (CSVs); 1.6 MB.

```bash
cp -R ~/.kimi-code/plugins/managed/ui-ux-pro-max/.claude/skills/ui-ux-pro-max skills/
find skills/ui-ux-pro-max -name __pycache__ -type d -exec rm -rf {} +
find skills/ui-ux-pro-max -name .DS_Store -delete
```

- [ ] **Step 2: Copy writing-plans skill from the superpowers plugin**

Source (verified on disk): `~/.kimi-code/plugins/managed/superpowers/skills/writing-plans/` — contains `SKILL.md` and `plan-document-reviewer-prompt.md`.

```bash
cp -R ~/.kimi-code/plugins/managed/superpowers/skills/writing-plans skills/
find skills/writing-plans -name .DS_Store -delete
```

- [ ] **Step 3: Verify both skills are well-formed**

Run: `head -4 skills/ui-ux-pro-max/SKILL.md && head -4 skills/writing-plans/SKILL.md`
Expected: both show YAML frontmatter starting with `---` and a `name:` field matching the directory name.

- [ ] **Step 4: Deploy the new skills**

Run: `node bin/cli.js deploy`
Expected: `linked:` lines for ui-ux-pro-max and writing-plans in both targets; `done: 4 linked, 0 backed up, 8 already correct`.

- [ ] **Step 5: Commit**

```bash
git add skills/ui-ux-pro-max skills/writing-plans
git commit -m "feat: ingest ui-ux-pro-max and writing-plans skills from local plugin sources"
```

---

### Task 5: plugins/ capability with superpowers + localized README

**Files:**
- Create: `plugins/superpowers/` (copied tree, upstream README preserved as `UPSTREAM-README.md`)
- Create: `plugins/superpowers/README.md` (localized architecture doc)
- Modify: `.gitignore` (add `__pycache__/`)

**Interfaces:**
- Produces: `plugins/<name>/` convention — each plugin dir holds the full upstream tree plus a localized `README.md` documenting architecture from the octo-skills perspective.

- [ ] **Step 1: Copy the superpowers plugin (never move)**

Source (verified on disk): `~/.kimi-code/plugins/managed/superpowers/` — 1.7 MB, contains `.kimi-plugin/plugin.json`, `skills/` (14 skills), `hooks/`, `tests/`, multi-harness config dirs (`.cursor-plugin/`, `.opencode/`, `.agents/`), `docs/`. It has no `.git` directory.

```bash
mkdir -p plugins
cp -R ~/.kimi-code/plugins/managed/superpowers plugins/
find plugins/superpowers -name .DS_Store -delete
mv plugins/superpowers/README.md plugins/superpowers/UPSTREAM-README.md
```

- [ ] **Step 2: Write plugins/superpowers/README.md**

```markdown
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
```

- [ ] **Step 3: Update .gitignore**

Append one line: `__pycache__/`

- [ ] **Step 4: Verify the copy**

Run: `test -f plugins/superpowers/.kimi-plugin/plugin.json && ls plugins/superpowers/skills | wc -l`
Expected: `14`

- [ ] **Step 5: Commit**

```bash
git add plugins .gitignore
git commit -m "feat: add plugins capability, vendor superpowers snapshot"
```

---

### Task 6: Root README catalog split + final push

**Files:**
- Modify: `README.md` (skills catalog section)

**Interfaces:**
- Consumes: all skills and plugins from Tasks 4–5.

- [ ] **Step 1: Replace the catalog table with three sections**

Replace the single `## Skills catalog` table with:

```markdown
## Catalog

### Core Skills

| Skill | Purpose | Compatibility |
|---|---|---|
| [document-project-architecture](skills/document-project-architecture/SKILL.md) | Generate structured, GitHub-renderable technical documentation for a codebase. Read-only on source. | Kimi CLI · Claude · OpenCode |
| [improve](skills/improve/SKILL.md) | Senior-advisor codebase audit producing prioritized, self-contained implementation plans. Strictly read-only. | Kimi CLI · Claude · OpenCode |
| [tasks-init](skills/tasks-init/SKILL.md) | Initialize a `tasks/` directory with README.md, master TASKS.md, and today's daily log. | Kimi CLI · Claude · OpenCode |
| [ui-ux-pro-max](skills/ui-ux-pro-max/SKILL.md) | UI/UX design intelligence: 50+ styles, palettes, font pairings, UX guidelines, chart types across 10 stacks. Ships with scripts + data. | Kimi CLI · Claude · OpenCode |

### Custom Workflows

| Skill | Purpose | Compatibility |
|---|---|---|
| [grill-me](skills/grill-me/SKILL.md) | Interview the user relentlessly about a plan until every decision branch is resolved. | Kimi CLI · Claude · OpenCode |
| [writing-plans](skills/writing-plans/SKILL.md) | Turn a spec into a comprehensive, bite-sized implementation plan for zero-context engineers. | Kimi CLI · Claude · OpenCode |

### Engine Plugins

| Plugin | Purpose | Source |
|---|---|---|
| [superpowers](plugins/superpowers/README.md) | Complete workflow-skills engine: 14 skills, session hooks, multi-harness manifests (Kimi, Cursor, OpenCode, agents). Vendored snapshot. | `~/.kimi-code/plugins/managed/superpowers/` |
```

Also update the repository-layout block: remove `scripts/deploy.sh`, add `bin/cli.js`, `lib/deploy.js`, `test/`, `plugins/`, and change the "Adding a new skill" step 3 from `scripts/deploy.sh` to `octo-skills deploy`.

- [ ] **Step 2: Verify README renders and links resolve**

Run: `for p in $(grep -o '](skills/[^)]*' README.md | tr -d ']('); do test -f "$p" || echo "BROKEN: $p"; done; echo done`
Expected: `done` with no BROKEN lines.

- [ ] **Step 3: Commit and push**

```bash
git add README.md
git commit -m "docs: split catalog into Core Skills, Custom Workflows, Engine Plugins"
git push
```

- [ ] **Step 4: Final end-to-end check**

Run: `npm test && octo-skills deploy`
Expected: 6 passing tests; `done: 0 linked, 0 backed up, 12 already correct` (6 skills × 2 targets).

---

## Self-Review

- **Spec coverage:** Task #1 (npx pattern) → Tasks 1–3 (package.json, bin mapping, Node port of symlink/backup logic, deploy.sh retired). Task #2 (locate + ingest, no generation) → Task 4, both sources verified on disk before planning. Task #3 (plugins capability, superpowers, localized README, catalog split) → Tasks 5–6. The "move" in the spec is deliberately implemented as **copy** — moving a plugin-manager-owned directory would break the live Kimi CLI session (noted in Global Constraints and Task 5 Step 1).
- **Placeholder scan:** no TBDs; every code step has complete content.
- **Type consistency:** `deploy()` / `deploySkill()` signatures identical in Tasks 1–2; summary fields (`linked`, `backedUp`, `skipped`) used consistently in tests, library, and CLI output.
