import { sql } from "../lib/db.js";
import { ensureSchema } from "../lib/schema.js";
import { MIN_NOTICE_HOURS, SALON_PHONE } from "../lib/config.js";
import { send, rejectUnless, bodyOf, str, serverError } from "../lib/http.js";
import { slotError, canChange } from "../lib/validate.js";
import { changeEmails } from "../lib/mail.js";

// Customer self-service: cancel or reschedule using the secret link from their confirmation email.
export default async function handler(req, res) {
  try {
    if (rejectUnless(req, res, "POST", { json: true })) return;
    await ensureSchema();

    const b = bodyOf(req);
    const ref = str(b.ref, 64);
    if (!/^[0-9a-f]{32}$/.test(ref)) return send(res, 404, { error: "Booking not found." });

    const rows = await sql`
      SELECT id, name, email, phone, service, notes,
             to_char(date, 'YYYY-MM-DD') AS date, to_char(time, 'HH24:MI') AS time
      FROM bookings WHERE ref = ${ref}`;
    if (!rows.length) return send(res, 404, { error: "Booking not found. It may already have been cancelled." });
    const cur = rows[0];

    if (!canChange(cur.date, cur.time)) {
      return send(res, 403, {
        error: `Online changes close ${MIN_NOTICE_HOURS} hours before your appointment. Please call or message us at ${SALON_PHONE}.`,
      });
    }

    if (b.action === "cancel") {
      await sql`DELETE FROM bookings WHERE ref = ${ref}`;
      await changeEmails("cancelled", cur);
      return send(res, 200, { ok: true, action: "cancel" });
    }

    if (b.action === "reschedule") {
      const date = str(b.date, 10);
      const time = str(b.time, 5);
      const bad = slotError(date, time);
      if (bad) return send(res, 400, { error: bad });
      if (date === cur.date && time === cur.time) {
        return send(res, 400, { error: "That is already your appointment time. Please pick a different one." });
      }
      try {
        await sql`UPDATE bookings SET date = ${date}, time = ${time} WHERE ref = ${ref}`;
      } catch (e) {
        if (e && e.code === "23505") {
          return send(res, 409, { error: "Sorry, that date and time slot is already booked. Please choose a different time or date." });
        }
        throw e;
      }
      await changeEmails("rescheduled", { ...cur, date, time }, cur);
      return send(res, 200, { ok: true, action: "reschedule" });
    }

    return send(res, 400, { error: "Unknown action." });
  } catch (e) {
    return serverError(res, e);
  }
}
