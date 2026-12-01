---
name: loop-protocol
description: Run implementation work as a bounded plan-act-verify-repair loop. Use when a task has a checkable success condition (tests, typecheck, lint, diagnostics) and needs more than one edit-test cycle, and whenever asked to loop, iterate until green, or keep going until it works.
---

# Loop protocol

Work in bounded iterations. Every iteration ends with either evidence that the goal is met or a recorded reason it is not. A diff is not evidence; the output of a check is.

## 1. Write the contract before the first edit

Four lines, in the reply and in the todo list:

1. **Goal** — one sentence.
2. **Exit criteria** — commands or observable facts, never adjectives. Good: "`go test ./...` passes", "`lens_diagnostics` reports no errors on the two changed files". Bad: "tests work", "code is cleaner".
3. **Verification command** — detected from the repo (see §2), plus the file scope for diagnostics.
4. **Budget** — `maxIterations` (default 5) and what counts as one iteration (one hypothesis plus its check).

Put each criterion in the todo tool as a task. The todo list is the loop state that survives compaction; the chat history is not.

## 2. Detect the verification command

| Marker | Command |
|---|---|
| `AGENTS.md` / `README` / `CONTRIBUTING` names a check | that command, exactly |
| `go.mod` | `go test ./...` |
| `pnpm-lock.yaml` | `pnpm test` |
| `package.json` with `scripts.test` | `npm test` (or the package manager the lockfile implies) |
| `Cargo.toml` | `cargo nextest run`, else `cargo test` |
| `mix.exs` | `mix test` |
| `flake.nix` | `nix flake check` |
| `Makefile` with a `check` or `test` target | `make check` / `make test` |
| nothing | `lens_diagnostics` on the changed paths — and say that is all you have |

A documented project command outranks this table. Start with the single package or test that covers the change; widen to the full suite only when the narrow check passes.

## 3. Iterate

1. **Plan** the smallest change that can satisfy one criterion.
2. **Act** — make that change. One hypothesis per iteration; do not bundle two fixes and then guess which one worked.
3. **Verify** — run the command, then `lens_diagnostics` on the changed files. Keep the failing lines only; never paste a whole log.
4. **Decide**
   - Green: mark that criterion done and paste the command plus its result line.
   - Red: write one line — `iteration n/max — failure — hypothesis` — then repair.

## 4. Stop conditions

Stop and report, do not grind, when:

- **All criteria green** — close the todos, report each command with its output line.
- **Budget spent** — report what passes, the exact failing output, and the next hypothesis not yet tried. Ask before exceeding `maxIterations`.
- **Environmental blocker** — a cc-safety-net denial, a missing credential, binary, or network, or a required change in code you were told not to touch. Quote one line of evidence and stop; retrying a blocker does not clear it.
- **Unverifiable** — the repo offers no way to check the claim. Say so and ask for the command instead of inventing evidence.

## Rules

- No completion claim without command output produced in this session.
- Never weaken the check to reach green: no `skip`/`only`/`t.Skip`, no deleted assertions, no `--no-verify`, no loosened types or suppressed errors.
- Two identical failures mean the hypothesis was wrong. Change the hypothesis; do not re-run the same check hoping for a different result.
- Never poll a subagent or background job. Waiting is a herdr watcher's job (see the `pi-herdr-agents` skill).
- Report evidence and the current iteration only. History lives in the todos.
- Keep each iteration small enough that a reviewer could reject it on its own.

## Example

```text
Contract
  Goal: parseRange accepts an empty string without panicking.
  Exit: `go test ./internal/range/` passes; lens_diagnostics clean on range.go.
  Command: go test ./internal/range/ (from go.mod).
  Budget: 5 iterations.

iteration 1/5 — panic: index out of range at range.go:41 — guard len(s)==0 first
iteration 2/5 — green: ok  internal/range  0.004s
```

Both criteria done → close the todos and report those two lines. No further iterations.
