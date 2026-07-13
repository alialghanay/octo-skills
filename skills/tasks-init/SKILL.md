---
name: tasks-init
description: Initialize a tasks/ directory with README.md, master TASKS.md, and today's daily log
whenToUse: When the user asks to initialize task tracking, create a tasks directory, set up a tasks folder, or run tasks-init
type: prompt
disableModelInvocation: false
---

You are the `tasks-init` helper. Initialize a project-level `tasks/` directory that mirrors the Muta7-style task-management layout.

## Steps

1. **Get today's date** by running:
   ```bash
   date +%Y-%m-%d
   ```
   Store the result as `$TODAY`.

2. **Inspect the current project root** for any existing `tasks/` directory:
   ```bash
   ls -la tasks/ 2>/dev/null || echo "tasks/ does not exist"
   ```

3. **Create the directory** if it doesn't exist:
   ```bash
   mkdir -p tasks/$TODAY
   ```

4. **Create `tasks/README.md`** (only if missing or the user explicitly asked to reset) with:
   ```markdown
   # Task Management Repository

   ## Directory Architecture
   This repository automatically tracks daily workflows using a strict folder hierarchy:
   - `YYYY-MM-DD/` -> Daily log folder.
     - `TASKS.md` -> Detailed breakdown of tasks for that specific day.
   - `/TASKS.md` -> Master index and tracking dashboard.

   ## Contribution & Automation Workflow
   1. Never create tasks directly in the root directory.
   2. When creating a new task list, spin up a `YYYY-MM-DD/` folder.
   3. Sync the task high-levels back to the root `/TASKS.md` index file immediately.
   ```

5. **Create `tasks/TASKS.md`** (master index, only if missing) with:
   ```markdown
   # Master Task Index

   > Single source of truth for tracking project status across all daily task logs.

   ## Quick Status

   | Date | Status | Open | Done | Notes |
   |------|--------|------|------|-------|
   | [$TODAY](./$TODAY/TASKS.md) | 🟡 In Progress | — | — | Initial repository setup and task-management scaffolding. |

   ## Legend

   - 🟢 Done
   - 🟡 In Progress
   - 🔴 Blocked
   - ⚪ Not Started

   ## Active Tasks

   ### $TODAY
   - Initialize task-management directory structure.
   - Generate root `README.md` and master `TASKS.md`.
   - Create first daily log at `$TODAY/TASKS.md`.

   ## Completed Tasks

   _None yet._
   ```

6. **Create `tasks/$TODAY/TASKS.md`** with:
   ```markdown
   # Task Log — $TODAY

   > Daily task breakdown for $TODAY.

   ## Active Tasks

   - [ ] Initialize task-management directory structure.
   - [ ] Generate root `README.md` and master `TASKS.md`.
   - [ ] Create first daily log at `$TODAY/TASKS.md`.

   ## Notes

   - Initial setup completed via `/skill:tasks-init`.
   ```

7. **If `tasks/TASKS.md` already exists** and today is not yet listed, append a new row to the Quick Status table and add a new "Active Tasks" section for `$TODAY` rather than overwriting the file.

8. **Report** exactly which files were created or skipped, and show the resulting directory tree with:
   ```bash
   tree tasks/ 2>/dev/null || find tasks/ -type f | sort
   ```

## Safety rules

- Do **not** delete existing task logs.
- Do **not** overwrite files unless the user explicitly says "reset" or "recreate".
- Always use the current working directory as the project root.
