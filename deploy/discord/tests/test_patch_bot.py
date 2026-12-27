import asyncio
import pathlib
import sys
import tempfile
import textwrap
import unittest
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import patch_bot  # noqa: E402

try:
    import discord
except ImportError:  # pragma: no cover
    discord = None

SUBCLASS = '''
import discord
from discord.ext import commands

class StrikeBot(commands.Bot):
    async def setup_hook(self):
        """Muat perintah."""
        await self.tree.sync()

bot = StrikeBot(command_prefix="!", intents=discord.Intents.none())

@bot.tree.command(name="ping", description="ping")
async def ping(interaction):
    await interaction.response.send_message("pong")
'''

SUBCLASS_NO_HOOK = '''
import discord
from discord.ext import commands

class StrikeBot(commands.Bot):
    def __init__(self):
        super().__init__(command_prefix="!", intents=discord.Intents.none())

bot = StrikeBot()
'''

INSTANCE = '''
import discord
from discord.ext import commands

bot = commands.Bot(command_prefix="!", intents=discord.Intents.none())

@bot.tree.command(name="ticket", description="ticket")
async def ticket(interaction):
    pass
'''

INSTANCE_EVENT_HOOK = INSTANCE + '''
@bot.event
async def setup_hook():
    await bot.tree.sync()
'''

PLAIN_CLIENT = '''
import discord
from discord import app_commands

client = discord.Client(intents=discord.Intents.none())
tree = app_commands.CommandTree(client)
'''


class Patcher(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = pathlib.Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)

    def write(self, source, name="bot.py"):
        (self.dir / name).write_text(textwrap.dedent(source), encoding="utf-8")

    def run_patcher(self, mode="apply"):
        out, err = StringIO(), StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = patch_bot.main([mode, "--bot-dir", str(self.dir)])
        return code, out.getvalue() + err.getvalue()

    def assert_hook_runs(self, attribute="bot"):
        """Jalankan bot hasil patch: setup_hook harus memanggil attach tepat sekali, sebelum sync."""
        order = []
        fake = mock.MagicMock()
        fake.attach = mock.AsyncMock(side_effect=lambda *a: order.append("attach"))
        with mock.patch.dict(sys.modules, {"strike_link": fake}), \
                mock.patch.object(discord.app_commands.CommandTree, "sync", mock.AsyncMock(side_effect=lambda **k: order.append("sync"))):
            scope = {"__name__": "bot_uji"}
            exec(compile((self.dir / "bot.py").read_text(), "bot.py", "exec"), scope)
            asyncio.run(scope[attribute].setup_hook())
        self.assertEqual(order.count("attach"), 1)
        if "sync" in order:
            self.assertEqual(order[0], "attach")
        return scope

    def check_pattern(self, source, attribute="bot"):
        self.write(source)
        before = (self.dir / "bot.py").read_text()
        code, output = self.run_patcher("check")
        self.assertEqual(code, 0, output)
        self.assertEqual((self.dir / "bot.py").read_text(), before, "check tidak boleh mengubah file")
        code, output = self.run_patcher()
        self.assertEqual(code, 0, output)
        after = (self.dir / "bot.py").read_text()
        for line in before.splitlines():
            self.assertIn(line, after.splitlines(), "baris lama tidak boleh berubah")
        code, output = self.run_patcher()
        self.assertIn("SUDAH TERPASANG", output)
        self.assertEqual((self.dir / "bot.py").read_text(), after, "pemasangan ulang tidak menggandakan")
        if discord:
            self.assert_hook_runs(attribute)

    def test_subclass_dengan_setup_hook(self):
        self.check_pattern(SUBCLASS)

    def test_subclass_tanpa_setup_hook(self):
        self.check_pattern(SUBCLASS_NO_HOOK)

    def test_instance_bot(self):
        self.check_pattern(INSTANCE)

    def test_instance_dengan_event_setup_hook(self):
        self.check_pattern(INSTANCE_EVENT_HOOK)

    def test_client_biasa(self):
        self.check_pattern(PLAIN_CLIENT, "client")

    def test_gagal_impor_tidak_mematikan_bot(self):
        if not discord:
            self.skipTest("discord.py belum terpasang")
        self.write(INSTANCE)
        self.run_patcher()
        with mock.patch.dict(sys.modules, {"strike_link": None}), redirect_stdout(StringIO()) as out:
            scope = {"__name__": "bot_uji"}
            exec((self.dir / "bot.py").read_text(), scope)
            asyncio.run(scope["bot"].setup_hook())
        self.assertIn("tidak dimuat", out.getvalue())

    def assert_refused(self, expected):
        files = {p: p.read_bytes() for p in self.dir.rglob("*.py")}
        code, output = self.run_patcher()
        self.assertEqual(code, 1)
        self.assertIn(expected, output)
        self.assertIn("Pasang manual", output)
        self.assertEqual({p: p.read_bytes() for p in self.dir.rglob("*.py")}, files)

    def test_menolak_bila_tidak_dikenali(self):
        self.write("print('bukan bot')\n")
        self.assert_refused("tidak ada")

    def test_menolak_bila_ada_dua_bot(self):
        self.write(INSTANCE, "a.py")
        self.write(INSTANCE, "b.py")
        self.assert_refused("tepat satu")

    def test_menolak_bila_perintah_bentrok(self):
        self.write(INSTANCE.replace('name="ticket"', 'name="verify"'))
        self.assert_refused("/verify")

    def test_menolak_setup_hook_yang_ditugaskan_langsung(self):
        self.write(INSTANCE + "\nasync def h():\n    pass\nbot.setup_hook = h\n")
        self.assert_refused("penugasan")

    def test_crlf_dan_venv_diabaikan(self):
        (self.dir / "venv").mkdir()
        self.write(INSTANCE, "venv/lain.py")
        (self.dir / "bot.py").write_bytes(INSTANCE.replace("\n", "\r\n").encode())
        code, output = self.run_patcher()
        self.assertEqual(code, 0, output)
        data = (self.dir / "bot.py").read_bytes()
        self.assertEqual(data.count(b"\n"), data.count(b"\r\n"))


if __name__ == "__main__":
    unittest.main()
