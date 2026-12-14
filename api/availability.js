import { sql } from "../lib/db.js";
import { ensureSchema } from "../lib/schema.js";
import { send, rejectUnless, validIsoDate, serverError } from "../lib/http.js";
import { TIMES } from "../lib/config.js";
import { startsAt } from "../lib/validate.js";

export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "GET")) return;
    const date = String(req.query?.date || "");
    if (!validIsoDate(date)) return send(res, 400, { error: "Invalid date." });
    await ensureSchema();
    const rows = await sql`SELECT to_char(time, 'HH24:MI') AS time FROM bookings WHERE date = ${date}`;
    const past = TIMES.filter((t) => startsAt(date, t) <= new Date());
    return send(res, 200, { taken: rows.map((r) => r.time), past });
  } catch (e) {
    return serverError(res, e);
  }
}
