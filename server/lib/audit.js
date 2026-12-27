// Catatan audit untuk tindakan yang mengubah akses. Jangan pernah mengisi `detail` dengan token atau rahasia.
export function audit(db, { actorType, actorId = null, action, userId = null, discordId = null, detail = {} }) {
  db.prepare('INSERT INTO audit_log(actor_type, actor_id, action, target_user_id, discord_user_id, detail) VALUES (?, ?, ?, ?, ?, ?)')
    .run(actorType, actorId, action, userId, discordId, JSON.stringify(detail));
}
