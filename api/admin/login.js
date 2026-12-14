import { sql } from "../../lib/db.js";
import { ensureSchema } from "../../lib/schema.js";
import { send, rejectUnless, bodyOf, ipHash, serverError } from "../../lib/http.js";
import { passwordMatches, sessionCookie } from "../../lib/auth.js";

export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "POST", { json: true })) return;
    await ensureSchema();

    const hash = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM login_attempts WHERE ip_hash = ${hash} AND created_at > now() - interval '15 minutes'`;
    if (n >= 5) return send(res, 429, { error: "Too many failed attempts. Please wait 15 minutes and try again." });

    const password = String(bodyOf(req).password ?? "");
    if (!password || !passwordMatches(password)) {
      await sql`INSERT INTO login_attempts (ip_hash) VALUES (${hash})`;
      return send(res, 401, { error: "Incorrect admin password." });
    }

    res.setHeader("Set-Cookie", sessionCookie());
    return send(res, 200, { ok: true });
  } catch (e) {
    return serverError(res, e);
  }
}
