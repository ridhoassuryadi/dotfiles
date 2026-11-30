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
```

> `pi` mutates `~/.pi/agent/settings.json` (changelog versions, packages), so with
> plain symlinks that file shows up as modified in this repo a lot. Use `--copy`
> if that bothers you, and re-run it after editing configs here.

## Secrets

**This repo is public — no credentials are committed.** Configs reference variable
names only; the values live in `~/.config/dotfiles/secrets.env` (mode 600, gitignored).

| File                     | Syntax                          |
| ------------------------ | ------------------------------- |
| `pi/models.json`         | `"apiKey": "${XKIRO_API_KEY}"`  |
| `opencode/opencode.json` | `"apiKey": "{env:XKIRO_API_KEY}"` |

Required variables are listed in [`env.example`](env.example):

```bash
cp env.example ~/.config/dotfiles/secrets.env
chmod 600 ~/.config/dotfiles/secrets.env
$EDITOR ~/.config/dotfiles/secrets.env
```

Load them in your shell (`~/.zshrc`, and `home-manager/modules/zsh.nix` does the same):

```bash
[ -f "$HOME/.config/dotfiles/secrets.env" ] && . "$HOME/.config/dotfiles/secrets.env"
```

Not in the repo, by design:

- `~/.pi/agent/auth.json` — pi `/login` credentials
- `~/.pi/agent/models-store.json`, `sessions/`, `memory/` — runtime state
- `~/.local/share/opencode/auth.json`, `opencode.db` — opencode credentials + history
