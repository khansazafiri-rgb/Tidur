"""Uji install.sh dari ujung ke ujung dengan systemctl tiruan dan web sungguhan. Butuh root, node, dan discord.py."""
import os
import pathlib
import shutil
import socket
import stat
import subprocess
import sys
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parents[2]
INSTALL = HERE.parent / "install.sh"

try:
    import discord  # noqa: F401
    HAS_DISCORD = True
except ImportError:  # pragma: no cover
    HAS_DISCORD = False

BOT = '''import discord
from discord.ext import commands

bot = commands.Bot(command_prefix="!", intents=discord.Intents.none())

@bot.tree.command(name="ping", description="ping")
async def ping(interaction):
    pass
'''

SYSTEMCTL = r'''#!/usr/bin/env bash
case "$1" in
  cat) [ "$2" = iup ] || [ "$2" = strike-discord ] ;;
  show) if [ "$3" = NRestarts ]; then echo 0; else echo "{ path=$T_PY ; argv[]=$T_PY $T_DIR/bot/bot.py ; }"; fi ;;
  daemon-reload) ;;
  is-active) [ ! -f "$T_DIR/bot-rusak" ] ;;
  restart)
    echo "restart $2" >> "$T_DIR/systemctl.log"
    if [ "$2" = iup ]; then
      [ -f "$T_DIR/app.pid" ] && kill "$(cat "$T_DIR/app.pid")" 2>/dev/null
      sleep 0.3
      (cd "$T_REPO"; set -a; . "$T_DIR/app.env"; set +a
       nohup node --disable-warning=ExperimentalWarning server/index.js > "$T_DIR/app.log" 2>&1 & echo $! > "$T_DIR/app.pid")
    fi ;;
esac
'''


@unittest.skipUnless(HAS_DISCORD and shutil.which("node") and hasattr(os, "geteuid") and os.geteuid() == 0,
                     "butuh root, node, dan discord.py")
class Installer(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.t = pathlib.Path(self.tmp.name)
        for d in ("bin", "bot", "state", "backup", "systemd"):
            (self.t / d).mkdir()
        (self.t / "bot" / "bot.py").write_text(BOT)
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            self.port = s.getsockname()[1]
        (self.t / "app.env").write_text(
            f"PORT={self.port}\nDB_PATH={self.t}/web.db\nPUBLIC_URL=https://strikestudy.com\n")
        stub = self.t / "bin" / "systemctl"
        stub.write_text(SYSTEMCTL)
        stub.chmod(stub.stat().st_mode | stat.S_IEXEC)
        self.env = {**os.environ, "PATH": f"{self.t}/bin:{os.environ['PATH']}", "T_DIR": str(self.t),
                    "T_REPO": str(REPO), "T_PY": sys.executable, "BOT_SETTLE": "1",
                    "DISCORD_CLIENT_SECRET": "rahasia-klien-uji", "DISCORD_BOT_TOKEN": "token-bot-uji"}
        subprocess.run(["systemctl", "restart", "iup"], env=self.env, check=True)
        self.addCleanup(self.stop)
        self.wait_healthy()

    def wait_healthy(self):
        subprocess.run(["curl", "-fsS", "--retry", "40", "--retry-connrefused", "--retry-delay", "1",
                        "--noproxy", "*", f"http://127.0.0.1:{self.port}/api/health"], check=True, capture_output=True)

    def stop(self):
        pid = self.t / "app.pid"
        if pid.exists():
            subprocess.run(["kill", pid.read_text().strip()], check=False)
        self.tmp.cleanup()

    def install(self, mode, expect=0):
        out = subprocess.run(
            ["bash", str(INSTALL), mode, "--app-dir", str(REPO), "--app-env", str(self.t / "app.env"),
             "--bot-dir", str(self.t / "bot"), "--state-dir", str(self.t / "state"),
             "--backup-root", str(self.t / "backup"), "--systemd-dir", str(self.t / "systemd")],
            env={**self.env, "no_proxy": "127.0.0.1", "NO_PROXY": "127.0.0.1"},
            capture_output=True, text=True, timeout=120, start_new_session=False)
        self.assertEqual(out.returncode, expect, out.stdout + out.stderr)
        return out.stdout + out.stderr

    def snapshot(self):
        return {str(p.relative_to(self.t)): p.read_bytes() for d in ("bot", "state", "systemd")
                for p in (self.t / d).rglob("*") if p.is_file() and "__pycache__" not in p.parts} | {
                    "app.env": (self.t / "app.env").read_bytes()}

    def test_check_apply_live_rollback(self):
        original = self.snapshot()
        self.assertIn("Belum ada yang diubah", self.install("check"))
        self.assertEqual(self.snapshot(), original)

        output = self.install("apply")
        self.assertIn("TERPASANG (DRY RUN=1)", output)
        for secret in ("rahasia-klien-uji", "token-bot-uji"):
            self.assertNotIn(secret, output, "rahasia tidak boleh tercetak")
        env = (self.t / "app.env").read_text()
        for line in ("DISCORD_CLIENT_ID=1586242138293936170", "DISCORD_GUILD_ID=1586229854213378109",
                     "DISCORD_ROLE_UNVERIFIED_ID=1586263096434102324", "DISCORD_SYNC_DRY_RUN=1",
                     "DISCORD_CLIENT_SECRET=rahasia-klien-uji", "PUBLIC_URL=https://strikestudy.com"):
            self.assertIn(line + "\n", env)
        token = env.split("STRIKE_INTERNAL_TOKEN=")[1].split()[0]
        self.assertGreaterEqual(len(token), 32)
        self.assertNotIn(token, output)
        bot_env = self.t / "state" / "strike-link.env"
        self.assertIn(token, bot_env.read_text())
        self.assertNotIn("token-bot-uji", bot_env.read_text())
        self.assertEqual(bot_env.stat().st_mode & 0o077, 0)
        self.assertEqual((self.t / "app.env").stat().st_mode & 0o007, 0)
        self.assertIn("strike_link.attach", (self.t / "bot" / "bot.py").read_text())
        self.assertTrue((self.t / "bot" / "strike_link.py").exists())
        self.assertTrue(list((self.t / "backup").glob("*/database.db")))

        self.install("live")
        self.assertIn("DISCORD_SYNC_DRY_RUN=0\n", (self.t / "app.env").read_text())

        # Pemasangan ulang aman dan tidak menimpa pilihan yang sudah ada.
        import time
        time.sleep(1.1)  # nama folder cadangan per detik
        self.assertIn("SUDAH TERPASANG", self.install("apply"))
        self.assertIn("DISCORD_SYNC_DRY_RUN=0\n", (self.t / "app.env").read_text())
        self.assertEqual((self.t / "app.env").read_text().count("STRIKE_INTERNAL_TOKEN="), 1)

    def test_rollback_manual_dan_otomatis(self):
        original = self.snapshot()
        self.install("apply")
        self.install("rollback")
        self.assertEqual(self.snapshot(), original)

        (self.t / "bot-rusak").touch()
        import time
        time.sleep(1.1)
        output = self.install("apply", expect=1)
        self.assertIn("mengembalikan cadangan", output)
        self.assertEqual(self.snapshot(), original)


if __name__ == "__main__":
    unittest.main()
