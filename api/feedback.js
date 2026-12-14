import { sql } from "../lib/db.js";
import { ensureSchema } from "../lib/schema.js";
import { send, rejectUnless, bodyOf, str, ipHash, validEmail, serverError, esc } from "../lib/http.js";
import { sendMail } from "../lib/mail.js";

export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "POST", { json: true })) return;
    await ensureSchema();

    const b = bodyOf(req);
    if (str(b.website, 100)) return send(res, 200, { ok: true }); // honeypot

    const name = str(b.name, 100);
    const email = str(b.email, 150).toLowerCase();
    const message = str(b.message, 2000);
    const type = b.type === "Complaint" ? "Complaint" : "Review";
    const rating = type === "Review" ? Math.max(1, Math.min(5, parseInt(b.rating, 10) || 5)) : null;

    if (b.consent !== true) return send(res, 400, { error: "Please agree to the Privacy Notice to continue." });
    if (name.length < 2 || !validEmail(email) || !message) {
      return send(res, 400, { error: "Please complete all required fields with a valid email before submitting." });
    }

    const hash = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM feedback WHERE ip_hash = ${hash} AND created_at > now() - interval '1 hour'`;
    if (n >= 5) return send(res, 429, { error: "Too many submissions from your connection. Please try again later." });

    await sql`INSERT INTO feedback (name, email, type, rating, message, ip_hash)
              VALUES (${name}, ${email}, ${type}, ${rating}, ${message}, ${hash})`;

    if (type === "Complaint") {
      await sendMail({
        to: process.env.NOTIFY_EMAIL,
        replyTo: email,
        subject: "New complaint received",
        html: `<p><b>${esc(name)}</b> (${esc(email)}) submitted a complaint:</p><p>${esc(message).replace(/\n/g, "<br>")}</p>`,
      });
    }

    return send(res, 200, { ok: true, type });
  } catch (e) {
    return serverError(res, e);
  }
}
