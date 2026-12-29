"""Perintah STRIKE untuk bot Discord yang sudah ada: /verify, /profile, /status.

Modul ini hanya MENAMBAH tiga perintah. /ping, /help, /university, /ticket, /close, dan kode lama lain
tidak disentuh. Bot tidak mengubah role: itu tugas backend web. Data dibaca dari API internal web.

Dipasang oleh install.sh, atau manual dari setup_hook:  await strike_link.attach(bot)
(untuk discord.Client biasa:  await strike_link.attach(client, tree))

Variabel lingkungan:
  STRIKE_INTERNAL_TOKEN  wajib, sama dengan yang ada di .env web
  STRIKE_API_URL         bawaan http://127.0.0.1:8787
  STRIKE_WEBSITE_URL     bawaan https://strikestudy.com
  STRIKE_GUILD_ID        ID server, dipakai bila perintah didaftarkan per server
  STRIKE_COMMAND_SCOPE   auto (bawaan) | global | guild
  STRIKE_SYNC_COMMANDS   1 bila bot lama tidak menyinkronkan perintah sendiri saat menyala
"""
from __future__ import annotations

import asyncio
import logging
import os
from datetime import datetime

import aiohttp
import discord
from discord import app_commands

log = logging.getLogger("strike_link")

UNAVAILABLE = "Website STRIKE sedang tidak bisa dihubungi. Coba lagi sebentar."


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def website_url() -> str:
    return _env("STRIKE_WEBSITE_URL", "https://strikestudy.com").rstrip("/")


def profile_url() -> str:
    return f"{website_url()}/profil"


class BackendError(Exception):
    pass


async def _call(method: str, path: str) -> dict:
    token = _env("STRIKE_INTERNAL_TOKEN")
    if len(token) < 32:
        raise BackendError("STRIKE_INTERNAL_TOKEN belum diisi")
    url = _env("STRIKE_API_URL", "http://127.0.0.1:8787").rstrip("/") + "/api/internal/discord" + path
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=8)) as session:
            async with session.request(method, url, headers={"Authorization": f"Bearer {token}"}, allow_redirects=False) as res:
                if res.status != 200:
                    raise BackendError(f"backend menjawab {res.status}")
                return await res.json()
    except (aiohttp.ClientError, asyncio.TimeoutError, ValueError) as exc:
        raise BackendError(type(exc).__name__) from exc


async def fetch_member(discord_id: int) -> dict:
    return await _call("GET", f"/members/{int(discord_id)}")


async def request_sync(discord_id: int) -> dict:
    return await _call("POST", f"/members/{int(discord_id)}/sync")


# ------------------------------------------------------------------ teks balasan

def _date(iso: str | None) -> str:
    if not iso:
        return "-"
    stamp = int(datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp())
    return f"<t:{stamp}:D>"


def _sync_text(sync: dict | None) -> str:
    return {
        "ok": "Sudah sesuai",
        "pending": "Sedang diproses",
        "not_in_guild": "Menunggu kamu bergabung",
        "error": "Ada kendala, sistem mencoba lagi",
        "dry_run": "Mode uji coba",
    }.get((sync or {}).get("status"), "Sedang diproses")


def verify_text(data: dict) -> str:
    if not data.get("linked"):
        return ("Discord kamu belum terhubung dengan akun STRIKE.\n"
                "Masuk ke website, buka **Profil**, lalu tekan **Hubungkan Discord**.")
    if not data.get("verified"):
        return "Akun sudah terhubung, tetapi email di website belum terverifikasi. Verifikasi dulu dari halaman Profil."
    return "Akun kamu sudah terhubung dan terverifikasi. Role sedang disamakan dengan website."


def status_text(data: dict) -> str:
    if not data.get("linked"):
        return "Belum terhubung dengan akun STRIKE. Pakai /verify untuk menghubungkan."
    membership = data.get("membership") or {}
    if not data.get("verified"):
        return "Terhubung, tetapi email belum terverifikasi di website."
    if membership.get("tier") == "super":
        return f"Membership kamu: **STRIKE Super**, berlaku sampai {_date(membership.get('expires_at'))}."
    return "Membership kamu: **STRIKE Free**."


def profile_embed(data: dict) -> discord.Embed:
    membership = data.get("membership") or {}
    embed = discord.Embed(title="Profil STRIKE", color=0x3B5BDB)
    embed.add_field(name="Nama", value=discord.utils.escape_markdown(data.get("display_name") or "-")[:200], inline=False)
    embed.add_field(name="Verifikasi", value="Terverifikasi" if data.get("verified") else "Email belum terverifikasi")
    embed.add_field(name="Membership", value="STRIKE Super" if membership.get("tier") == "super" else "STRIKE Free")
    if membership.get("tier") == "super":
        embed.add_field(name="Berlaku sampai", value=_date(membership.get("expires_at")))
    embed.add_field(name="Role di server", value=_sync_text(data.get("sync")), inline=False)
    return embed


def link_view() -> discord.ui.View:
    view = discord.ui.View(timeout=None)
    view.add_item(discord.ui.Button(label="Buka Profil STRIKE", url=profile_url()))
    return view


# ------------------------------------------------------------------ perintah

async def _respond(interaction: discord.Interaction, build) -> None:
    # Selalu ephemeral: hanya pemanggil yang melihat.
    await interaction.response.defer(ephemeral=True, thinking=True)
    try:
        data = await fetch_member(interaction.user.id)
    except BackendError as exc:
        log.warning("gagal membaca status: %s", exc)
        await interaction.followup.send(UNAVAILABLE, ephemeral=True)
        return
    await build(data)


async def _verify(interaction: discord.Interaction) -> None:
    async def build(data: dict) -> None:
        if data.get("linked"):
            try:
                await request_sync(interaction.user.id)
            except BackendError as exc:
                log.warning("gagal meminta sinkronisasi: %s", exc)
        await interaction.followup.send(verify_text(data), view=link_view(), ephemeral=True)
    await _respond(interaction, build)


async def _profile(interaction: discord.Interaction) -> None:
    async def build(data: dict) -> None:
        if not data.get("linked"):
            await interaction.followup.send(verify_text(data), view=link_view(), ephemeral=True)
        else:
            await interaction.followup.send(embed=profile_embed(data), view=link_view(), ephemeral=True)
    await _respond(interaction, build)


async def _status(interaction: discord.Interaction) -> None:
    async def build(data: dict) -> None:
        await interaction.followup.send(status_text(data), ephemeral=True)
    await _respond(interaction, build)


async def _on_error(interaction: discord.Interaction, error: app_commands.AppCommandError) -> None:
    if isinstance(error, app_commands.CommandOnCooldown):
        message = f"Tunggu {error.retry_after:.0f} detik lalu coba lagi."
    else:
        log.error("perintah gagal", exc_info=error)
        message = "Terjadi kendala. Coba lagi."
    send = interaction.followup.send if interaction.response.is_done() else interaction.response.send_message
    await send(message, ephemeral=True)


def build_commands() -> list[app_commands.Command]:
    specs = (
        ("verify", "Hubungkan Discord dengan akun STRIKE", _verify),
        ("profile", "Lihat profil STRIKE kamu (hanya kamu yang melihat)", _profile),
        ("status", "Cek membership STRIKE kamu (hanya kamu yang melihat)", _status),
    )
    commands = []
    for name, description, callback in specs:
        command = app_commands.Command(name=name, description=description, callback=callback)
        app_commands.checks.cooldown(1, 5.0)(command)
        command.on_error = _on_error
        commands.append(command)
    return commands


async def _on_member_join(member: discord.Member) -> None:
    # Butuh intent "members". Tanpa itu, rekonsiliasi berkala di web tetap memberi role.
    if member.bot:
        return
    try:
        await request_sync(member.id)
    except BackendError as exc:
        log.warning("gagal meminta sinkronisasi anggota baru: %s", exc)


def _target_guild(tree: app_commands.CommandTree) -> discord.Object | None:
    """Ikuti cara bot lama mendaftarkan perintah: global, atau khusus satu server."""
    scope = _env("STRIKE_COMMAND_SCOPE", "auto").lower()
    guild_id = _env("STRIKE_GUILD_ID")
    if scope == "global" or not guild_id.isdigit():
        return None
    guild = discord.Object(id=int(guild_id))
    if scope == "guild" or (not tree.get_commands() and tree.get_commands(guild=guild)):
        return guild
    return None


async def _sync_when_ready(client: discord.Client, tree: app_commands.CommandTree, guild) -> None:
    try:
        await client.wait_until_ready()
        await tree.sync(guild=guild)
        log.info("perintah disinkronkan")
    except Exception:  # noqa: BLE001 - jangan sampai mematikan bot
        log.exception("gagal menyinkronkan perintah")


async def attach(client: discord.Client, tree: app_commands.CommandTree | None = None) -> list[str]:
    """Daftarkan perintah STRIKE. Tidak pernah menimpa perintah yang sudah ada dan tidak melempar galat."""
    added: list[str] = []
    try:
        tree = tree or client.tree
        guild = _target_guild(tree)
        for command in build_commands():
            try:
                if guild:
                    tree.add_command(command, guild=guild)
                else:
                    tree.add_command(command)
                added.append(command.name)
            except app_commands.CommandAlreadyRegistered:
                log.warning("/%s sudah ada di bot ini; versi STRIKE dilewati", command.name)
        if hasattr(client, "add_listener"):
            client.add_listener(_on_member_join, "on_member_join")
        if _env("STRIKE_SYNC_COMMANDS") == "1":
            client._strike_sync_task = asyncio.get_running_loop().create_task(_sync_when_ready(client, tree, guild))
        if len(_env("STRIKE_INTERNAL_TOKEN")) < 32:
            log.warning("STRIKE_INTERNAL_TOKEN belum diisi; /profile dan /status belum bisa membaca data")
        log.info("STRIKE link aktif: %s", ", ".join("/" + n for n in added) or "tidak ada perintah baru")
    except Exception:  # noqa: BLE001 - fitur lama bot tidak boleh ikut mati
        log.exception("STRIKE link gagal dimuat")
    return added


async def setup(bot) -> None:
    """Untuk bot.load_extension('strike_link')."""
    await attach(bot)
