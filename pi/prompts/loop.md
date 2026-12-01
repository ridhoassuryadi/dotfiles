---
description: Run a bounded plan-act-verify-repair loop toward a checkable goal
argument-hint: "<goal | task | issue #>"
---
Run this with the loop protocol: $ARGUMENTS

1. If no goal was given, ask for it in one line and stop.
2. Read `~/.pi/agent/skills/loop-protocol.md` and follow it exactly.
3. Before the first edit, write the contract: goal, exit criteria as commands or observed facts, the verification command you detected and why, and `maxIterations` (default 5). Mirror each criterion into the todo list.
4. Iterate: plan → act → verify (the command, then `lens_diagnostics` on the changed files) → decide. One hypothesis per iteration, one line of history each.
5. Stop on green (with the command output), on budget exhaustion (with the exact failing output and the next untried hypothesis), or on an environmental blocker (one line of evidence, no retry).
6. Finish with: iterations used, criteria status, the evidence lines, and anything still undone.

Constraints:
- No completion claim without command output produced in this session.
- Never weaken tests, assertions, types, or checks to reach green.
- Do not poll subagents or background jobs; that is a herdr watcher's job.
- Do not exceed `maxIterations` without asking.
