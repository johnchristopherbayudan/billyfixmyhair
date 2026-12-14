import { sql } from "../../lib/db.js";
import { ensureSchema } from "../../lib/schema.js";
import { send, rejectUnless, serverError } from "../../lib/http.js";
import { isAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "GET")) return;
    if (!isAdmin(req)) return send(res, 401, { error: "Not logged in." });
    await ensureSchema();
    const bookings = await sql`
      SELECT id, name, email, phone, service, notes,
             to_char(date, 'YYYY-MM-DD') AS date, to_char(time, 'HH24:MI') AS time, created_at
      FROM bookings ORDER BY date ASC, time ASC`;
    const feedback = await sql`
      SELECT id, name, email, type, rating, message, created_at
      FROM feedback ORDER BY created_at DESC`;
    return send(res, 200, { bookings, feedback });
  } catch (e) {
    return serverError(res, e);
  }
}
