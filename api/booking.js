import crypto from "node:crypto";
import { sql } from "../lib/db.js";
import { ensureSchema } from "../lib/schema.js";
import { SERVICES } from "../lib/config.js";
import { send, rejectUnless, bodyOf, str, ipHash, validEmail, serverError, siteUrl } from "../lib/http.js";
import { slotError, canChange } from "../lib/validate.js";
import { bookingEmails } from "../lib/mail.js";

const PHONE_RE = /^[0-9+()\-.\s]{7,40}$/;

export default async function handler(req, res) {
  try {
    if (req.method === "GET") return await lookup(req, res);
    if (rejectUnless(req, res, "POST", { json: true })) return;
    await ensureSchema();

    const b = bodyOf(req);

    // Honeypot: real visitors never fill this in. Pretend success so bots move on.
    if (str(b.website, 100)) return send(res, 200, { ok: true, ref: "none" });

    const name = str(b.name, 100);
    const email = str(b.email, 150).toLowerCase();
    const phone = str(b.phone, 40);
    const service = str(b.service, 100);
    const date = str(b.date, 10);
    const time = str(b.time, 5);
    const notes = str(b.notes, 500);

    if (b.consent !== true) return send(res, 400, { error: "Please agree to the Privacy Notice to continue." });
    if (name.length < 2 || !email || !phone || !service || !date || !time) {
      return send(res, 400, { error: "Please fill in all required fields." });
    }
    if (!validEmail(email)) return send(res, 400, { error: "Please enter a valid email address." });
    if (!PHONE_RE.test(phone) || phone.replace(/\D/g, "").length < 7) {
      return send(res, 400, { error: "Please enter a valid phone number." });
    }
    if (!SERVICES.includes(service)) return send(res, 400, { error: "Please choose a service from the list." });
    const bad = slotError(date, time);
    if (bad) return send(res, 400, { error: bad });

    const hash = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM bookings WHERE ip_hash = ${hash} AND created_at > now() - interval '1 hour'`;
    if (n >= 5) return send(res, 429, { error: "Too many bookings from your connection. Please try again later." });

    const ref = crypto.randomBytes(16).toString("hex");
    const rows = await sql`
      INSERT INTO bookings (ref, name, email, phone, service, date, time, notes, ip_hash)
      VALUES (${ref}, ${name}, ${email}, ${phone}, ${service}, ${date}, ${time}, ${notes || null}, ${hash})
      ON CONFLICT (date, time) DO NOTHING
      RETURNING id`;
    if (!rows.length) {
      return send(res, 409, { error: "Sorry, that date and time slot is already booked. Please choose a different time or date." });
    }

    // Email is best-effort: a mail failure never cancels a saved booking.
    const base = siteUrl();
    await bookingEmails({ id: rows[0].id, name, email, phone, service, date, time, notes }, base ? `${base}/manage.html?ref=${ref}` : "");

    return send(res, 200, { ok: true, ref });
  } catch (e) {
    return serverError(res, e);
  }
}

async function lookup(req, res) {
  const ref = String(req.query?.ref || "");
  if (!/^[0-9a-f]{32}$/.test(ref)) return send(res, 404, { error: "Not found." });
  await ensureSchema();
  const rows = await sql`
    SELECT id, name, email, phone, service, notes,
           to_char(date, 'YYYY-MM-DD') AS date, to_char(time, 'HH24:MI') AS time
    FROM bookings WHERE ref = ${ref}`;
  if (!rows.length) return send(res, 404, { error: "Not found." });
  return send(res, 200, { booking: rows[0], canChange: canChange(rows[0].date, rows[0].time) });
}
