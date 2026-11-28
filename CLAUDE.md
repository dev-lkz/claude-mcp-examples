# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Working style, git workflow (branch naming, commits, PRs), validation and communication rules are defined in `AGENTS.md` and apply here:

@AGENTS.md

## Project

TaskBoard Lite: a small vanilla JavaScript task manager (HTML, CSS, ES modules, no framework, no build step, no runtime dependencies). It exists as a demo project for GitHub MCP workflows with Claude Code, so work is normally driven by GitHub issues in `dev-lkz/claude-mcp-examples`.

## Commands

- `npm start` (or `npm run dev`): serves the repo root with `npx serve .`. The app must be served over HTTP; opening `index.html` from disk breaks the ES module import.
- `npm test`: runs the tests in `test/` with Node's built-in test runner (`node --test`), no dependencies. Run one file with `node --test test/tasks.test.js`, or one test by name with `node --test --test-name-pattern="<name>"`.
- There is no linter or build step.

## Architecture

- `index.html` holds the static markup (add-task form, search box, status buttons, category filter, counter, hidden "No tasks match" message, empty `#task-list`) and loads `src/app.js` as a module. The category list appears twice, in `#task-category` and `#category-filter`; add a category to both.
- `src/data.js` exports `initialTasks`, the seed tasks shown when nothing is saved.
- `src/tasks.js` holds the task logic with no DOM access, so it can be tested in Node: `loadTasks`/`saveTasks` (storage is an optional argument; tests pass a fake, the app passes nothing) and the pure list functions `addTask`, `toggleTask`, `deleteTask`, `editTask` (ignores empty titles), which return a new array instead of mutating, plus `filterTasks` (status, category and search together) and `countRemaining`.
- `src/app.js` is page code only. A module-level `tasks` array is the single source of truth. Every change goes through `updateTasks(next)`, which replaces `tasks`, saves, and calls `renderTasks()`. `renderTasks()` rebuilds the whole list from scratch each time, applies `filterTasks` with the current status, category and search, and updates the counter and "No tasks match" message. Filter and search state is not saved.
- Title editing (`startEditing` in `src/app.js`) swaps the title for an input; Enter or blur saves, Escape cancels. Re-rendering removes the input, which fires `blur`, so a `finished` flag makes each edit end exactly once. Keep that guard, or Escape will save and Enter will save twice.
- Task shape: `{ id, title, category, completed }`. New tasks use `Date.now()` as `id`.
- Persistence: tasks are saved in localStorage under `taskboard-lite:tasks`. Data under the old `tasks` key is still read and is removed on the next save. All storage access is wrapped in `try/catch`, and invalid or non-array data falls back to the seed tasks. Keep these guarantees when changing loading or saving.

## Browser checks

`AGENTS.md` requires verifying UI changes in a browser; this is done with Playwright MCP against `npm start` at http://localhost:3000. `serve` reads files from disk, so a reload picks up the current branch.

- Snapshots taken with a `target` drop element refs from earlier snapshots. Target controls by CSS selector (e.g. `button[data-status="active"]`, `#task-list li:has-text("...") .delete-btn`) rather than reusing old refs.
- The Playwright browser keeps its own localStorage between sessions. Use a temporary task for checks and delete it afterwards so the list stays as it was.
- Playwright writes snapshots, logs and screenshots to `.playwright-mcp/`, which is git-ignored.
- The console's 404 for `favicon.ico` is expected; there is no favicon.

## Skills

`.claude/skills/playwright-site-investigator/` contains a skill for exploring public websites with Playwright MCP. It is not part of the app.
