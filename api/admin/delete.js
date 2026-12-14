import { sql } from "../../lib/db.js";
import { ensureSchema } from "../../lib/schema.js";
import { send, rejectUnless, bodyOf, serverError } from "../../lib/http.js";
import { isAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "POST", { json: true })) return;
    if (!isAdmin(req)) return send(res, 401, { error: "Not logged in." });
    await ensureSchema();
    const { type, id } = bodyOf(req);
    const n = Number.parseInt(id, 10);
    if (!Number.isInteger(n) || n < 1) return send(res, 400, { error: "Invalid id." });
    if (type === "booking") await sql`DELETE FROM bookings WHERE id = ${n}`;
    else if (type === "feedback") await sql`DELETE FROM feedback WHERE id = ${n}`;
    else return send(res, 400, { error: "Invalid type." });
    return send(res, 200, { ok: true });
  } catch (e) {
    return serverError(res, e);
  }
}
