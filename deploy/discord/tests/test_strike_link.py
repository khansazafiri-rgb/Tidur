"""Butuh discord.py (pip install discord.py) dan Node 22. Jalankan: python3 -m unittest discover deploy/discord/tests"""
import os
import pathlib
import shutil
import subprocess
import sys
import unittest
from unittest import mock

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

try:
    import discord
    from discord.ext import commands
    import strike_link
except ImportError:  # pragma: no cover
    discord = None

TOKEN = "kunci-internal-untuk-tes-0123456789abcdef"


class FakeInteraction:
    def __init__(self, user_id):
        self.user = mock.Mock(id=user_id)
        self.response = mock.Mock(is_done=mock.Mock(return_value=True))
        self.response.defer = mock.AsyncMock()
        self.followup = mock.Mock()
        self.followup.send = mock.AsyncMock()

    @property
    def sent(self):
        args, kwargs = self.followup.send.call_args
        embed = kwargs.get("embed")
        text = args[0] if args else " ".join(f"{f.name}={f.value}" for f in embed.fields)
        return text, kwargs


@unittest.skipIf(discord is None, "discord.py belum terpasang")
class Commands(unittest.IsolatedAsyncioTestCase):
    def bot(self):
        return commands.Bot(command_prefix="!", intents=discord.Intents.none())

    async def test_menambah_tiga_perintah_tanpa_mengganggu_yang_lama(self):
        bot = self.bot()
        for name in ("ping", "university", "ticket", "close"):
            @bot.tree.command(name=name, description="lama")
            async def lama(interaction):
                pass
        self.assertEqual(await strike_link.attach(bot), ["verify", "profile", "status"])
        self.assertEqual({c.name for c in bot.tree.get_commands()},
                         {"ping", "university", "ticket", "close", "verify", "profile", "status"})
        self.assertIsNotNone(bot.get_command("help"), "/help lama (prefix) tetap ada")

    async def test_bentrok_nama_tidak_menimpa_dan_tidak_melempar(self):
        bot = self.bot()

        @bot.tree.command(name="status", description="punya bot lama")
        async def status(interaction):
            pass
        self.assertEqual(await strike_link.attach(bot), ["verify", "profile"])
        self.assertEqual(bot.tree.get_command("status").description, "punya bot lama")

    async def test_tanpa_tree_tidak_mematikan_bot(self):
        self.assertEqual(await strike_link.attach(object()), [])

    async def test_mengikuti_pendaftaran_per_server(self):
        bot = self.bot()
        guild = discord.Object(id=1586229854213378109)

        @bot.tree.command(name="ticket", description="lama", guild=guild)
        async def ticket(interaction):
            pass
        with mock.patch.dict(os.environ, {"STRIKE_GUILD_ID": str(guild.id)}):
            await strike_link.attach(bot)
        self.assertEqual({c.name for c in bot.tree.get_commands(guild=guild)}, {"ticket", "verify", "profile", "status"})

    async def test_discord_client_biasa(self):
        client = discord.Client(intents=discord.Intents.none())
        tree = discord.app_commands.CommandTree(client)
        self.assertEqual(len(await strike_link.attach(client, tree)), 3)

    async def test_backend_mati_dibalas_pesan_umum_dan_privat(self):
        interaction = FakeInteraction(1)
        env = {"STRIKE_API_URL": "http://127.0.0.1:1", "STRIKE_INTERNAL_TOKEN": TOKEN}
        with mock.patch.dict(os.environ, env):
            for command in (strike_link._verify, strike_link._profile, strike_link._status):
                await command(interaction)
                text, kwargs = interaction.sent
                self.assertEqual(text, strike_link.UNAVAILABLE)
                self.assertTrue(kwargs["ephemeral"])
        interaction.response.defer.assert_awaited_with(ephemeral=True, thinking=True)


@unittest.skipIf(discord is None or not shutil.which("node"), "butuh discord.py dan node")
class ContractWithBackend(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = subprocess.Popen(
            ["node", "--disable-warning=ExperimentalWarning", str(HERE / "backend_fixture.mjs")],
            stdout=subprocess.PIPE, text=True, env={**os.environ, "FIXTURE_TOKEN": TOKEN})
        port = cls.server.stdout.readline().strip()
        cls.env = {"STRIKE_API_URL": f"http://127.0.0.1:{port}", "STRIKE_INTERNAL_TOKEN": TOKEN,
                   "STRIKE_WEBSITE_URL": "https://strikestudy.com"}

    @classmethod
    def tearDownClass(cls):
        cls.server.terminate()
        cls.server.wait(timeout=10)
        cls.server.stdout.close()

    async def run_command(self, command, user_id):
        interaction = FakeInteraction(user_id)
        with mock.patch.dict(os.environ, self.env):
            await command(interaction)
        text, kwargs = interaction.sent
        self.assertTrue(kwargs["ephemeral"], "semua balasan harus privat")
        return text, kwargs

    async def test_akun_terhubung(self):
        text, _ = await self.run_command(strike_link._status, 111111111111111111)
        self.assertIn("STRIKE Super", text)
        self.assertIn("<t:", text)
        text, kwargs = await self.run_command(strike_link._profile, 111111111111111111)
        self.assertIn("Oyen\\_Dokter", text)
        self.assertNotIn("rahasia@contoh.id", text)
        self.assertEqual(kwargs["view"].children[0].url, "https://strikestudy.com/profil")
        text, _ = await self.run_command(strike_link._verify, 111111111111111111)
        self.assertIn("sudah terhubung", text)

    async def test_belum_terhubung_diarahkan_ke_website(self):
        for command in (strike_link._verify, strike_link._profile):
            text, kwargs = await self.run_command(command, 222222222222222222)
            self.assertIn("Hubungkan Discord", text)
            self.assertEqual(kwargs["view"].children[0].url, "https://strikestudy.com/profil")

    async def test_kunci_salah_tidak_membocorkan_apa_pun(self):
        self.env = {**self.env, "STRIKE_INTERNAL_TOKEN": "x" * 40}
        text, _ = await self.run_command(strike_link._profile, 111111111111111111)
        self.assertEqual(text, strike_link.UNAVAILABLE)


if __name__ == "__main__":
    unittest.main()
