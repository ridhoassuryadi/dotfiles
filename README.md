# dotfiles
🔧 Default configurations for My Workspace

## Layout

| Path           | Deploys to                | Contents                                             |
| -------------- | ------------------------- | ---------------------------------------------------- |
| `home-manager/`| nix home-manager          | packages, shell, editor, cli tooling                 |
| `wezterm/`     | `~/.config/wezterm`       | terminal config + assets                             |
| `obsidian/`    | —                         | obsidian vault settings                              |
| `pi/`          | `~/.pi/agent`             | pi settings, models, agents, prompts, skills, extensions |
| `opencode/`    | `~/.config/opencode`      | opencode config, plugins, herdr TUI session          |
| `env.example`  | `~/.config/dotfiles/secrets.env` | env vars referenced by the configs            |
| `install.sh`   | —                         | symlinks `pi/` + `opencode/`, seeds secrets file     |

## Install

```bash
git clone https://github.com/ridhoassuryadi/dotfiles.git
cd dotfiles
./setup.sh               # nix + home-manager (macOS/linux)
./install.sh --dry-run   # preview
./install.sh             # symlink pi & opencode configs
./install.sh --copy      # copy instead of symlink (pi rewrites settings.json itself)
./install.sh --sync      # pull the live configs back into this repo
```

> `pi` mutates `~/.pi/agent/settings.json` (changelog versions, packages), so with
> plain symlinks that file shows up as modified in this repo a lot. Use `--copy`
> if that bothers you, and re-run it after editing configs here.

## Secrets

**This repo is public — no credentials are committed.** Configs reference variable
names only; the values live in `~/.config/dotfiles/secrets.env` (mode 600, gitignored).

| File                     | Syntax                                        |
| ------------------------ | --------------------------------------------- |
| `pi/models.json`         | `"apiKey": "${XKIRO_API_KEY}"`                |
| `opencode/opencode.json` | `"apiKey": "{env:XKIRO_API_KEY}"` + `"env"`   |

Required variables are listed in [`env.example`](env.example). Every line uses
`export` on purpose: a sourced file without it only sets shell variables, and pi
and opencode are child processes that would never see them.

```bash
cp env.example ~/.config/dotfiles/secrets.env
chmod 600 ~/.config/dotfiles/secrets.env
$EDITOR ~/.config/dotfiles/secrets.env
```

Load them in your shell (already done in `~/.zshrc` and `home-manager/modules/zsh.nix`):

```bash
[ -f "$HOME/.config/dotfiles/secrets.env" ] && . "$HOME/.config/dotfiles/secrets.env"
```

> A missing variable is silent, not fatal: opencode substitutes an empty string,
> and pi resolves credentials in this order — `--api-key`, stored `auth.json`
> (from `/login`), `models.json` `apiKey`, then the provider's own env var. A
> machine already logged in through `/login` therefore keeps working with the
> variable unset; a fresh machine needs the variable (or `/login`). Verify with
> `pi --list-models` — if `xkiro`/`litellm` rows are missing, the credential is
> unresolved. For opencode, `"env": ["LITELLM_API_KEY"]` is only a fallback — the
> stored `opencode auth` credential still works when the variable is unset.

Not in the repo, by design:

- `~/.pi/agent/auth.json` — pi `/login` credentials
- `~/.pi/agent/models-store.json`, `sessions/`, `memory/` — runtime state
- `~/.local/share/opencode/auth.json`, `opencode.db` — opencode credentials + history

## Syncing back (`--sync`)

`./install.sh --sync` copies the live `~/.pi/agent` and `~/.config/opencode`
configs into `pi/` and `opencode/`. Because this repo is public, every staged
file passes through [`scripts/redact-secrets.py`](scripts/redact-secrets.py)
first, which rewrites a literal credential into an env placeholder:

```text
providers.xkiro.apiKey        "sk-xt-…"  ->  "${XKIRO_API_KEY}"
provider.<id>.options.apiKey  "0x…"      ->  "{env:<ID>_API_KEY}"
```

If a credential turns up in a file the script cannot rewrite, the run aborts
before anything is copied. Values already using `${VAR}` / `{env:VAR}` /
`!command` / `ollama` are left alone.

Runtime state is never synced: `auth.json`, `models-store.json`, `sessions/`,
`memory/`, `npm/`, `node_modules/`, `herdr-agents/outcomes.jsonl`.

## Loop protocol

`pi/skills/loop-protocol.md` + `pi/prompts/loop.md` turn multi-step work into a
bounded loop: contract (goal, exit criteria as commands, verification command,
`maxIterations`) → plan → act → verify (repo check + `lens_diagnostics`) →
decide. Force it with `/loop <goal>`.

It is advisory, not enforced: it stops on green, on budget exhaustion, or on an
environmental blocker, and never claims done without command output. Its stop
conditions are what keep an "iterate until it passes" loop from turning into an
unbounded retry against a blocker such as a denied command or a dead key.
