import { sql } from "../lib/db.js";
import { ensureSchema } from "../lib/schema.js";
import { send, rejectUnless, serverError } from "../lib/http.js";

// Public: only name, rating, message and date. Never email addresses.
export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "GET")) return;
    await ensureSchema();
    const rows = await sql`
      SELECT name, rating, message, created_at
      FROM feedback WHERE type = 'Review'
      ORDER BY created_at DESC LIMIT 12`;
    return send(res, 200, { reviews: rows });
  } catch (e) {
    return serverError(res, e);
  }
}
