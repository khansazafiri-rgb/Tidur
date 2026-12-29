#!/usr/bin/env python3
"""Sisipkan pemanggilan strike_link ke bot discord.py yang sudah ada, tanpa mengubah perintah lama.

  patch_bot.py check  --bot-dir /opt/strike-discord [--file bot.py]
  patch_bot.py apply  --bot-dir /opt/strike-discord [--file bot.py]

Pola yang dikenali:
  * class X(commands.Bot | discord.Client), dengan atau tanpa setup_hook
  * bot = commands.Bot(...)   (dengan atau tanpa @bot.event async def setup_hook)
  * client = discord.Client(...) + tree = app_commands.CommandTree(client)
Selain itu skrip berhenti tanpa mengubah apa pun dan memberi petunjuk manual.
"""
from __future__ import annotations

import argparse
import ast
import pathlib
import sys

MARK = "strike_link.attach("
NEW_COMMANDS = {"verify", "profile", "status"}
SKIP_DIRS = {"venv", ".venv", "env", ".git", "node_modules", "__pycache__", "site-packages", "tests"}
BOT_BASES = {"Bot", "AutoShardedBot", "Client", "AutoShardedClient"}
COMMAND_DECORATORS = {"command", "hybrid_command", "group", "hybrid_group"}

MANUAL = """Pasang manual: di dalam setup_hook bot, tambahkan dua baris ini di bagian paling atas,
  import strike_link
  await strike_link.attach(self)        # atau attach(bot), atau attach(client, tree)
lalu salin strike_link.py ke folder bot."""


class PatchError(Exception):
    pass


def python_files(bot_dir: pathlib.Path):
    for path in sorted(bot_dir.rglob("*.py")):
        rel = path.relative_to(bot_dir)
        if SKIP_DIRS.intersection(rel.parts[:-1]) or path.name in {"strike_link.py", "patch_bot.py"}:
            continue
        yield path


def last_name(node: ast.expr) -> str:
    return node.attr if isinstance(node, ast.Attribute) else getattr(node, "id", "")


def command_conflicts(tree: ast.AST) -> set[str]:
    found = set()
    for node in ast.walk(tree):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        for decorator in node.decorator_list:
            call = decorator if isinstance(decorator, ast.Call) else None
            target = call.func if call else decorator
            if last_name(target) not in COMMAND_DECORATORS:
                continue
            name = node.name
            for kw in call.keywords if call else []:
                if kw.arg == "name" and isinstance(kw.value, ast.Constant):
                    name = kw.value.value
            if name in NEW_COMMANDS:
                found.add(name)
    return found


def hook_block(indent: str, args: str) -> list[str]:
    return [
        f"{indent}# >>> strike-link",
        f"{indent}try:",
        f"{indent}    import strike_link",
        f"{indent}    await strike_link.attach({args})",
        f"{indent}except Exception as strike_error:  # fitur lama bot tidak boleh ikut mati",
        f"{indent}    print(f\"[strike-link] tidak dimuat: {{strike_error}}\")",
        f"{indent}# <<< strike-link",
    ]


def into_function(func, args: str):
    body = func.body
    skip_doc = isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str)
    first = body[0]
    if first.lineno == func.lineno:
        raise PatchError("setup_hook ditulis dalam satu baris")
    indent = " " * first.col_offset
    at = first.end_lineno if skip_doc else first.lineno - 1
    # Dekorator pada pernyataan pertama berada di atas baris 'def'.
    if not skip_doc and getattr(first, "decorator_list", None):
        at = min(d.lineno for d in first.decorator_list) - 1
    return at, hook_block(indent, args)


def find_targets(tree: ast.Module):
    """Kembalikan daftar (nomor_baris_sisip, baris_baru, keterangan) kandidat di satu file."""
    classes = [n for n in ast.walk(tree) if isinstance(n, ast.ClassDef) and any(last_name(b) in BOT_BASES for b in n.bases)]
    if classes:
        out = []
        for cls in classes:
            hook = next((n for n in cls.body if isinstance(n, ast.AsyncFunctionDef) and n.name == "setup_hook"), None)
            if hook:
                out.append((*into_function(hook, "self"), f"setup_hook di class {cls.name}"))
            else:
                pad = " " * cls.body[0].col_offset
                lines = ["", f"{pad}# >>> strike-link", f"{pad}async def setup_hook(self):",
                         *hook_block(pad + "    ", "self")[1:-1], f"{pad}    await super().setup_hook()", f"{pad}# <<< strike-link"]
                out.append((cls.end_lineno, lines, f"setup_hook baru di class {cls.name}"))
        return out

    assigns = [n for n in ast.walk(tree) if isinstance(n, ast.Assign) and isinstance(n.value, ast.Call)
               and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name)]
    out = []
    for node in assigns:
        kind = last_name(node.value.func)
        if kind not in BOT_BASES:
            continue
        name = node.targets[0].id
        args, after = name, node
        if any(isinstance(t, ast.Attribute) and t.attr == "setup_hook" and getattr(t.value, "id", None) == name
               for n in ast.walk(tree) if isinstance(n, ast.Assign) for t in n.targets):
            raise PatchError(f"'{name}.setup_hook' sudah diisi lewat penugasan langsung")
        if kind.endswith("Client"):
            tree_node = next((a for a in assigns if last_name(a.value.func) == "CommandTree"
                              and a.value.args and getattr(a.value.args[0], "id", None) == name), None)
            if not tree_node:
                raise PatchError(f"'{name}' adalah discord.Client tanpa app_commands.CommandTree di file yang sama")
            args, after = f"{name}, {tree_node.targets[0].id}", tree_node
        existing = next((n for n in ast.walk(tree) if isinstance(n, ast.AsyncFunctionDef) and n.name == "setup_hook"
                         and any(isinstance(d, ast.Attribute) and d.attr == "event" and getattr(d.value, "id", None) == name
                                 for d in n.decorator_list)), None)
        if existing:
            out.append((*into_function(existing, args), f"@{name}.event setup_hook"))
        else:
            pad = " " * after.col_offset
            lines = ["", f"{pad}# >>> strike-link", f"{pad}_strike_previous_setup_hook = {name}.setup_hook", "",
                     f"{pad}async def _strike_setup_hook():", *hook_block(pad + "    ", args)[1:-1],
                     f"{pad}    await _strike_previous_setup_hook()", "",
                     f"{pad}{name}.setup_hook = _strike_setup_hook", f"{pad}# <<< strike-link"]
            out.append((after.end_lineno, lines, f"setelah pembuatan '{name}'"))
    return out


def plan(bot_dir: pathlib.Path, only: str | None):
    if not bot_dir.is_dir():
        raise PatchError(f"folder bot tidak ada: {bot_dir}")
    files = [bot_dir / only] if only else list(python_files(bot_dir))
    candidates, conflicts, patched = [], set(), []
    for path in python_files(bot_dir):
        source = path.read_text(encoding="utf-8-sig")
        try:
            parsed = ast.parse(source)
        except SyntaxError as exc:
            if path in files:
                raise PatchError(f"{path} tidak bisa dibaca Python: {exc}") from exc
            continue
        conflicts |= command_conflicts(parsed)
        if MARK in source:
            patched.append(path)
        elif path in files:
            candidates += [(path, *t) for t in find_targets(parsed)]
    if patched:
        return None, conflicts, patched
    if len(candidates) != 1:
        where = ", ".join(f"{c[0].name} ({c[3]})" for c in candidates) or "tidak ada"
        raise PatchError(f"perlu tepat satu tempat pemasangan, ditemukan: {where}. Coba --file <nama.py>.")
    return candidates[0], conflicts, patched


def apply_patch(path: pathlib.Path, at: int, new_lines: list[str]) -> None:
    raw = path.read_bytes()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    lines = raw.decode("utf-8-sig").splitlines()
    result = newline.join(lines[:at] + new_lines + lines[at:]) + newline
    compile(result.replace("\r\n", "\n"), str(path), "exec")  # batal bila hasilnya tidak sah
    path.write_bytes(result.encode("utf-8"))


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("mode", choices=["check", "apply"])
    parser.add_argument("--bot-dir", required=True, type=pathlib.Path)
    parser.add_argument("--file", help="file utama bot, relatif terhadap --bot-dir")
    args = parser.parse_args(argv)
    try:
        target, conflicts, patched = plan(args.bot_dir, args.file)
        if conflicts:
            raise PatchError("bot sudah punya perintah " + ", ".join("/" + c for c in sorted(conflicts))
                             + ". Ganti nama atau hapus perintah lama itu dulu supaya tidak bentrok")
        if target is None:
            print(f"SUDAH TERPASANG di {', '.join(p.name for p in patched)}")
            return 0
        path, at, new_lines, note = target
        print(f"Tempat pemasangan: {path} ({note}), setelah baris {at}")
        print("\n".join("  + " + line for line in new_lines))
        if args.mode == "apply":
            apply_patch(path, at, new_lines)
            print("TERPASANG")
        return 0
    except (PatchError, SyntaxError, UnicodeDecodeError) as exc:
        print(f"TIDAK DIUBAH: {exc}\n\n{MANUAL}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
