// Backend STRIKE sungguhan di memori untuk tes bot: satu akun terhubung dengan Super aktif.
import { openDb, setDb } from '../../../server/db.js';
import { config } from '../../../server/config.js';

const db = openDb(':memory:');
setDb(db);
Object.assign(config.discord, { internalToken: process.env.FIXTURE_TOKEN, roles: { super: '1', free: '2', verified: '3', unverified: '4' } });
const { createApp } = await import('../../../server/app.js');
const { grantByAdmin } = await import('../../../server/lib/entitlements.js');
db.prepare("INSERT INTO users(id, email, email_verified) VALUES ('u1', 'rahasia@contoh.id', 1)").run();
db.prepare("INSERT INTO profiles(user_id, display_name) VALUES ('u1', 'Oyen_Dokter')").run();
db.prepare("INSERT INTO discord_links(user_id, discord_user_id) VALUES ('u1', '111111111111111111')").run();
grantByAdmin(db, { userId: 'u1', endsAt: new Date(Date.now() + 864e5 * 30), note: 'uji', actorId: 'tes' });
const server = createApp({ serveStatic: false }).listen(0, '127.0.0.1', () => console.log(server.address().port));
