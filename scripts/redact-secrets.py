#!/usr/bin/env python3
"""Rewrite literal credentials in pi/opencode JSON config into env placeholders.

Used by `install.sh --sync` before a config from the live machine is copied into
this public repo, so a key that pi or the user dropped into a config file never
reaches a commit.

    pi/models.json          providers.<id>.apiKey          -> "${<ID>_API_KEY}"
    opencode/opencode.json  provider.<id>.options.apiKey   -> "{env:<ID>_API_KEY}"

A value that already resolves at runtime ("${VAR}", "{env:VAR}", "!command",
"ollama") is left alone. A credential shape found in a file this script cannot
rewrite (anything that is not JSON) makes it exit non-zero instead of guessing.

Usage: redact-secrets.py FILE [FILE...]
Exit:  0 clean or rewritten, 3 unrewritable credential found, 2 unreadable file
"""

from __future__ import annotations

import json
import re
import sys

SECRET_KEYS = {
    "apikey",
    "api_key",
    "token",
    "accesstoken",
    "access_token",
    "secret",
    "clientsecret",
    "password",
}

# Shapes a provider key actually takes. Anything not matched is left alone, so a
# dummy literal such as "ollama" survives untouched.
SECRET_SHAPES = (
    re.compile(r"^sk-[A-Za-z0-9_-]{16,}$"),
    re.compile(r"^0x[0-9a-fA-F]{40}$"),
    re.compile(r"^ghp_[A-Za-z0-9]{20,}$"),
    re.compile(r"^[A-Za-z0-9_+/=-]{48,}$"),
)

RUNTIME_REF = re.compile(r"^\$\{?[A-Za-z_][A-Za-z0-9_]*\}?$|^\{env:[A-Za-z_][A-Za-z0-9_]*\}$|^!|^ollama$")


def is_secret(value: object) -> bool:
    if not isinstance(value, str) or not value or RUNTIME_REF.match(value):
        return False
    return any(shape.match(value) for shape in SECRET_SHAPES)


def var_name(path: list, style: str) -> str:
    """Name the variable after the provider the key belongs to."""
    for anchor in ("providers", "provider"):
        if anchor in path:
            idx = path.index(anchor)
            if idx + 1 < len(path) and isinstance(path[idx + 1], str):
                return re.sub(r"[^A-Z0-9]+", "_", path[idx + 1].upper()) + "_API_KEY"
    return "PROVIDER_API_KEY"


def walk(node: object, path: list, style: str, hits: list) -> None:
    if isinstance(node, dict):
        for key, value in list(node.items()):
            here = [*path, key]
            if isinstance(value, str) and key.lower() in SECRET_KEYS and is_secret(value):
                name = var_name(here, style)
                node[key] = f"${{{name}}}" if style == "pi" else f"{{env:{name}}}"
                hits.append((here, name))
            else:
                walk(value, here, style, hits)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            walk(value, [*path, index], style, hits)


def main(argv: list[str]) -> int:
    status = 0
    for name in argv[1:]:
        try:
            with open(name, encoding="utf-8") as handle:
                text = handle.read()
        except OSError as error:
            print(f"unreadable: {name}: {error}", file=sys.stderr)
            status = 2
            continue

        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            found = [s.pattern for s in SECRET_SHAPES if re.search(s.pattern, text)]
            if found:
                print(f"REFUSING {name}: credential-shaped value in a non-JSON file, fix by hand", file=sys.stderr)
                status = 3
            continue

        style = "opencode" if "provider" in data and "providers" not in data else "pi"
        hits: list = []
        walk(data, [], style, hits)
        if hits:
            try:
                with open(name, "w", encoding="utf-8") as handle:
                    json.dump(data, handle, indent=2)
                    handle.write("\n")
            except OSError as error:
                print(f"unwritable: {name}: {error}", file=sys.stderr)
                status = 2
                continue
            for path, var in hits:
                print(f"redacted  {name}  {'.'.join(str(p) for p in path)} -> {var}")
    return status


if __name__ == "__main__":
    sys.exit(main(sys.argv))
