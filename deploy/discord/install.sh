#!/usr/bin/env bash
# Pasang integrasi Discord STRIKE di VPS. Jalankan di STAGING dulu.
#
#   sudo ./deploy/discord/install.sh check      periksa saja, tidak mengubah apa pun (bawaan)
#   sudo ./deploy/discord/install.sh apply      cadangkan lalu pasang; sinkronisasi mulai dalam DRY RUN
#   sudo ./deploy/discord/install.sh live       matikan DRY RUN: role benar-benar diubah
#   sudo ./deploy/discord/install.sh rollback   kembalikan berkas dari cadangan pemasangan terakhir
#
# Kode web baru harus sudah ada di --app-dir (git pull, npm ci, npm run build). Lihat docs/DISCORD.md.
set -euo pipefail

APP_DIR=/opt/iup
APP_ENV=""
APP_SERVICE=iup
BOT_DIR=/opt/strike-discord
BOT_SERVICE=strike-discord
BOT_FILE=""
BOT_PYTHON=""
STATE_DIR=/etc/strike
BACKUP_ROOT=/var/backups/strike-discord
SYSTEMD_DIR=/etc/systemd/system
SITE=https://strikestudy.com
HEALTH_WAIT=30
BOT_SETTLE=${BOT_SETTLE:-8}

# ID publik (bukan rahasia). Untuk staging, ganti lewat variabel lingkungan dengan ID aplikasi dan server uji.
: "${DISCORD_CLIENT_ID:=1586242138293936170}"
: "${DISCORD_GUILD_ID:=1586229854213378109}"
: "${DISCORD_ROLE_SUPER_ID:=1586263101043376140}"
: "${DISCORD_ROLE_FREE_ID:=1586263099340627968}"
: "${DISCORD_ROLE_VERIFIED_ID:=1586263097847324763}"
: "${DISCORD_ROLE_UNVERIFIED_ID:=1586263096434102324}"

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

say() { printf '%s\n' "$*"; }
die() { printf 'GAGAL: %s\n' "$*" >&2; exit 1; }
usage() { sed -n '2,10p' "${BASH_SOURCE[0]}"; printf 'Opsi: --app-dir --app-env --app-service --bot-dir --bot-service --bot-file --python --site\n'; }

MODE=check
while [ $# -gt 0 ]; do
  case "$1" in
    check|apply|live|rollback) MODE=$1 ;;
    --app-dir) APP_DIR=$2; shift ;;
    --app-env) APP_ENV=$2; shift ;;
    --app-service) APP_SERVICE=$2; shift ;;
    --bot-dir) BOT_DIR=$2; shift ;;
    --bot-service) BOT_SERVICE=$2; shift ;;
    --bot-file) BOT_FILE=$2; shift ;;
    --python) BOT_PYTHON=$2; shift ;;
    --state-dir) STATE_DIR=$2; shift ;;
    --backup-root) BACKUP_ROOT=$2; shift ;;
    --systemd-dir) SYSTEMD_DIR=$2; shift ;;
    --site) SITE=${2%/}; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "opsi tidak dikenal: $1" ;;
  esac
  shift
done
APP_ENV=${APP_ENV:-$APP_DIR/.env}
BOT_ENV=$STATE_DIR/strike-link.env
DROPIN=$SYSTEMD_DIR/$BOT_SERVICE.service.d/strike-link.conf

[ "$(id -u)" -eq 0 ] || die "jalankan dengan sudo"

# ------------------------------------------------------------ berkas .env
get_env() { # KEY BERKAS
  [ -f "$2" ] || return 0
  local line
  line=$(grep -E "^$1=" "$2" | tail -n1) || return 0
  line=${line#*=}
  line=${line%$'\r'}
  line=${line%\"}; line=${line#\"}
  printf '%s' "$line"
}

set_env() { # KEY NILAI BERKAS  (pemilik dan izin berkas dipertahankan)
  local tmp
  tmp=$(mktemp)
  { grep -vE "^$1=" "$3" || true; } > "$tmp"
  [ -s "$tmp" ] && [ -n "$(tail -c1 "$tmp")" ] && printf '\n' >> "$tmp"
  printf '%s=%s\n' "$1" "$2" >> "$tmp"
  cat "$tmp" > "$3"
  rm -f "$tmp"
}

set_if_empty() { [ -n "$(get_env "$1" "$APP_ENV")" ] || set_env "$1" "$2" "$APP_ENV"; }

need_secret() { # KEY PERTANYAAN : dari .env, lalu variabel lingkungan, lalu diketik (tidak ditampilkan)
  [ -n "$(get_env "$1" "$APP_ENV")" ] && return 0
  local value=${!1:-}
  if [ -z "$value" ]; then
    [ -r /dev/tty ] || die "$1 belum ada di $APP_ENV"
    printf '%s: ' "$2" > /dev/tty
    IFS= read -rs value < /dev/tty
    printf '\n' > /dev/tty
  fi
  [ -n "$value" ] || die "$1 kosong"
  set_env "$1" "$value" "$APP_ENV"
}

# ------------------------------------------------------------ pemeriksaan
find_python() {
  [ -n "$BOT_PYTHON" ] && return 0
  local exec_start candidate
  exec_start=$(systemctl show -p ExecStart --value "$BOT_SERVICE" 2>/dev/null || true)
  candidate=$(printf '%s' "$exec_start" | grep -oE '(path=)?/[^ ;"]*python[0-9.]*' | head -n1 | sed 's/^path=//') || true
  if [ -z "$candidate" ] || [ ! -x "$candidate" ]; then
    for candidate in "$BOT_DIR/venv/bin/python" "$BOT_DIR/.venv/bin/python" "$(command -v python3 || true)"; do
      [ -x "$candidate" ] && break
    done
  fi
  BOT_PYTHON=$candidate
}

find_bot_file() {
  [ -n "$BOT_FILE" ] && return 0
  local word
  for word in $(systemctl show -p ExecStart --value "$BOT_SERVICE" 2>/dev/null || true); do
    case "$word" in
      *.py)
        if [ -f "$BOT_DIR/${word#"$BOT_DIR"/}" ]; then BOT_FILE=${word#"$BOT_DIR"/}; return 0; fi ;;
    esac
  done
}

patcher() { # check|apply
  local args=("$1" --bot-dir "$BOT_DIR")
  [ -n "$BOT_FILE" ] && args+=(--file "$BOT_FILE")
  "$BOT_PYTHON" -I "$HERE/patch_bot.py" "${args[@]}"
}

preflight() {
  command -v node >/dev/null || die "node tidak ditemukan"
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)' || die "butuh Node 22.13 atau lebih baru"
  command -v curl >/dev/null || die "curl tidak ditemukan"
  [ -f "$APP_DIR/server/lib/discord/worker.js" ] || die "kode web baru belum ada di $APP_DIR (git pull, npm ci, npm run build dulu)"
  [ -f "$APP_ENV" ] || die "berkas env web tidak ada: $APP_ENV (pakai --app-env)"
  [ -d "$BOT_DIR" ] || die "folder bot tidak ada: $BOT_DIR (pakai --bot-dir)"
  systemctl cat "$APP_SERVICE" >/dev/null 2>&1 || die "layanan web '$APP_SERVICE' tidak ada (pakai --app-service)"
  systemctl cat "$BOT_SERVICE" >/dev/null 2>&1 || die "layanan bot '$BOT_SERVICE' tidak ada (pakai --bot-service)"
  find_python
  (cd / && "$BOT_PYTHON" -c 'import discord,sys; sys.exit(0 if discord.version_info[0] >= 2 else 1)') 2>/dev/null \
    || die "discord.py 2.x tidak ditemukan di $BOT_PYTHON (pakai --python /jalur/venv/bin/python)"
  find_bot_file
  local public
  public=$(get_env PUBLIC_URL "$APP_ENV")
  if [ "${public%/}" != "$SITE" ]; then
    say "PERINGATAN: PUBLIC_URL di $APP_ENV adalah '$public', bukan $SITE. Alamat balik OAuth mengikuti PUBLIC_URL."
  fi
  say "Python bot : $BOT_PYTHON"
  say "Berkas bot : ${BOT_FILE:-(dicari otomatis)}"
  patcher check || die "bot tidak bisa dipatch otomatis; belum ada yang diubah"
}

app_port() { local p; p=$(get_env PORT "$APP_ENV"); printf '%s' "${p:-8787}"; }

health() {
  local port token i reply
  port=$(app_port)
  for ((i = 0; i < HEALTH_WAIT; i++)); do
    curl -fsS "http://127.0.0.1:$port/api/health" >/dev/null 2>&1 && break
    sleep 1
  done
  curl -fsS "http://127.0.0.1:$port/api/health" >/dev/null || return 1
  # Kunci dikirim lewat stdin supaya tidak terlihat di daftar proses.
  token=$(get_env STRIKE_INTERNAL_TOKEN "$APP_ENV")
  reply=$(printf 'Authorization: Bearer %s\n' "$token" \
    | curl -fsS -H @- "http://127.0.0.1:$port/api/internal/discord/members/100000000000000000") || return 1
  [[ $reply == *'"linked":false'* ]]
}

# ------------------------------------------------------------ cadangan & pemulihan
backup() {
  local dir db owner
  dir=$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)
  mkdir -p "$dir/bot"
  chmod 700 "$BACKUP_ROOT" "$dir"
  cp -p "$APP_ENV" "$dir/app.env"
  (cd "$BOT_DIR" && find . \( -name venv -o -name .venv -o -name .git -o -name __pycache__ \) -prune -o -name '*.py' -print0 \
    | xargs -0 -r cp -p --parents -t "$dir/bot")
  [ -f "$BOT_ENV" ] && cp -p "$BOT_ENV" "$dir/strike-link.env"
  [ -f "$DROPIN" ] && cp -p "$DROPIN" "$dir/strike-link.conf"

  db=$(get_env DB_PATH "$APP_ENV")
  db=${db:-$APP_DIR/data/iup.db}
  if [ -f "$db" ]; then
    # Dijalankan sebagai pemilik database supaya berkas -wal/-shm tidak berubah milik root.
    owner=$(stat -c %U "$db")
    local tmp run=()
    tmp=$(mktemp -d)
    chown "$owner" "$tmp"
    [ "$owner" = root ] || run=(runuser -u "$owner" --)
    "${run[@]}" node --disable-warning=ExperimentalWarning -e \
      'const {DatabaseSync}=require("node:sqlite"); const d=new DatabaseSync(process.argv[1]); d.exec("PRAGMA busy_timeout=10000"); d.exec("VACUUM INTO \x27"+process.argv[2].replaceAll("\x27","\x27\x27")+"\x27")' \
      "$db" "$tmp/database.db" || die "cadangan database gagal"
    mv "$tmp/database.db" "$dir/database.db"
    chmod 600 "$dir/database.db"
    rmdir "$tmp"
  else
    say "PERINGATAN: database tidak ditemukan di $db, tidak ada yang dicadangkan."
  fi
  printf '%s' "$dir" > "$BACKUP_ROOT/terakhir"
  say "Cadangan: $dir"
}

restore() {
  local dir
  [ -f "$BACKUP_ROOT/terakhir" ] || die "belum ada cadangan"
  dir=$(cat "$BACKUP_ROOT/terakhir")
  [ -d "$dir/bot" ] || die "cadangan tidak lengkap: $dir"
  [ -f "$dir/bot/strike_link.py" ] || rm -f "$BOT_DIR/strike_link.py"
  cp -Rp "$dir/bot/." "$BOT_DIR/"
  cat "$dir/app.env" > "$APP_ENV"
  if [ -f "$dir/strike-link.env" ]; then cp -p "$dir/strike-link.env" "$BOT_ENV"; else rm -f "$BOT_ENV"; fi
  if [ -f "$dir/strike-link.conf" ]; then cp -p "$dir/strike-link.conf" "$DROPIN"; else rm -f "$DROPIN"; fi
  systemctl daemon-reload
  systemctl restart "$APP_SERVICE"
  systemctl restart "$BOT_SERVICE"
  say "Berkas dikembalikan dari $dir. Database tidak disentuh (salinannya ada di folder itu)."
}

# ------------------------------------------------------------ pemasangan
configure() {
  chmod o-rwx "$APP_ENV" # berkas ini memuat rahasia
  set_if_empty DISCORD_CLIENT_ID "$DISCORD_CLIENT_ID"
  set_if_empty DISCORD_GUILD_ID "$DISCORD_GUILD_ID"
  set_if_empty DISCORD_ROLE_SUPER_ID "$DISCORD_ROLE_SUPER_ID"
  set_if_empty DISCORD_ROLE_FREE_ID "$DISCORD_ROLE_FREE_ID"
  set_if_empty DISCORD_ROLE_VERIFIED_ID "$DISCORD_ROLE_VERIFIED_ID"
  set_if_empty DISCORD_ROLE_UNVERIFIED_ID "$DISCORD_ROLE_UNVERIFIED_ID"
  set_if_empty DISCORD_SYNC_DRY_RUN 1
  need_secret DISCORD_CLIENT_SECRET "Client secret aplikasi Discord (Developer Portal > OAuth2)"
  need_secret DISCORD_BOT_TOKEN "Token bot Discord (yang dipakai bot sekarang)"
  local token
  token=$(get_env STRIKE_INTERNAL_TOKEN "$APP_ENV")
  if [ ${#token} -lt 32 ]; then
    token=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
    set_env STRIKE_INTERNAL_TOKEN "$token" "$APP_ENV"
  fi

  mkdir -p "$STATE_DIR" "$(dirname "$DROPIN")"
  (
    umask 077
    [ -f "$BOT_ENV" ] || : > "$BOT_ENV"
  )
  set_env STRIKE_API_URL "http://127.0.0.1:$(app_port)" "$BOT_ENV"
  set_env STRIKE_INTERNAL_TOKEN "$token" "$BOT_ENV"
  set_env STRIKE_WEBSITE_URL "$SITE" "$BOT_ENV"
  set_env STRIKE_GUILD_ID "$(get_env DISCORD_GUILD_ID "$APP_ENV")" "$BOT_ENV"
  printf '[Service]\nEnvironmentFile=%s\n' "$BOT_ENV" > "$DROPIN"
}

install_bot() {
  local owner
  owner=$(stat -c %U:%G "$BOT_DIR")
  install -m 644 "$HERE/strike_link.py" "$BOT_DIR/strike_link.py"
  chown "$owner" "$BOT_DIR/strike_link.py"
  patcher apply
}

on_apply_exit() {
  local code=$?
  trap - EXIT
  if [ "$code" -ne 0 ]; then
    say "Pemasangan gagal, mengembalikan cadangan."
    restore
  fi
  exit "$code"
}

bot_restarts() { systemctl show -p NRestarts --value "$BOT_SERVICE" 2>/dev/null || true; }

apply() {
  preflight
  backup
  # Sejak titik ini kegagalan apa pun (termasuk Ctrl+C) mengembalikan cadangan.
  trap on_apply_exit EXIT
  configure
  install_bot
  systemctl daemon-reload
  systemctl restart "$APP_SERVICE"
  health || die "web tidak sehat; periksa journalctl -u $APP_SERVICE"
  systemctl restart "$BOT_SERVICE"
  local restarts
  restarts=$(bot_restarts)
  sleep "$BOT_SETTLE"
  systemctl is-active --quiet "$BOT_SERVICE" || die "bot tidak menyala; periksa journalctl -u $BOT_SERVICE"
  [ "$(bot_restarts)" = "$restarts" ] || die "bot menyala lalu mati berulang; periksa journalctl -u $BOT_SERVICE"
  trap - EXIT
  say ""
  say "TERPASANG (DRY RUN=$(get_env DISCORD_SYNC_DRY_RUN "$APP_ENV"))."
  say "Lanjutkan dengan daftar periksa di docs/DISCORD.md, lalu: sudo $0 live"
  say "Log bot : journalctl -u $BOT_SERVICE -n 50"
}

live() {
  [ -n "$(get_env DISCORD_BOT_TOKEN "$APP_ENV")" ] || die "jalankan 'apply' dulu"
  set_env DISCORD_SYNC_DRY_RUN 0 "$APP_ENV"
  systemctl restart "$APP_SERVICE"
  health || die "web tidak sehat; periksa journalctl -u $APP_SERVICE"
  say "DRY RUN dimatikan. Role sekarang diubah mengikuti data web."
}

case "$MODE" in
  check) preflight; say ""; say "Pemeriksaan lolos. Belum ada yang diubah. Lanjutkan: sudo $0 apply" ;;
  apply) apply ;;
  live) live ;;
  rollback) restore ;;
esac
