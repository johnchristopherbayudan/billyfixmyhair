import { esc } from "./http.js";

// Sends through Resend. If RESEND_API_KEY is not set, email is skipped silently.
export async function sendMail({ to, subject, html, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return { skipped: true };
  const from = process.env.FROM_EMAIL || "Billy Fix My Hair <onboarding@resend.dev>";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!r.ok) console.error("Resend error", r.status, await r.text());
    return { ok: r.ok };
  } catch (e) {
    console.error("Resend failed", e);
    return { ok: false };
  }
}

function fmtDate(iso) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function fmtTime(t) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function renderTicketEmail(b, { heading, intro, manageUrl = "", oldBooking = null } = {}) {
  const ticketCode = `BFMH-${String(b.id).padStart(5, "0")}`;
  const refNumber = `#${String(b.id).padStart(5, "0")}`;
  const ticketUrl = manageUrl ? manageUrl.replace("manage.html", "confirmation.html") : "";

  return `
  <div style="background-color:#F5F0E6;padding:28px 14px;font-family:Arial,Helvetica,sans-serif;color:#292725;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background-color:#ffffff;border:2px solid #493126;border-radius:14px;overflow:hidden;">
      <!-- Top Salon Banner -->
      <tr>
        <td style="background-color:#493126;padding:20px 24px;color:#F5F0E6;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td>
                <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#B99A82;font-weight:bold;">
                  Billy Fix My Hair &middot; Official Pass
                </div>
                <div style="font-size:20px;font-weight:bold;color:#F5F0E6;margin-top:4px;">
                  ${esc(heading)}
                </div>
              </td>
              <td align="right" valign="middle">
                <span style="display:inline-block;background-color:#D97736;color:#292725;font-size:11px;font-weight:bold;letter-spacing:1px;padding:6px 12px;border-radius:20px;text-transform:uppercase;">
                  &#10004; Confirmed
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Ticket Reference Strip -->
      <tr>
        <td style="background-color:#292725;padding:16px 24px;border-bottom:2px dashed #B99A82;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td>
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#B99A82;">
                  Ticket Code (Reference ${esc(refNumber)})
                </div>
                <div style="font-family:'Courier New',Courier,monospace;font-size:24px;font-weight:bold;color:#D97736;letter-spacing:1px;margin-top:2px;">
                  ${esc(ticketCode)}
                </div>
              </td>
              <td align="right" valign="bottom">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#B99A82;">
                  Client
                </div>
                <div style="font-size:15px;font-weight:bold;color:#F5F0E6;margin-top:2px;">
                  ${esc(b.name)}
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Appointment Details -->
      <tr>
        <td style="padding:22px 24px;">
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#292725;">
            Hi <strong>${esc(b.name)}</strong>, ${esc(intro)}
          </p>

          ${
            oldBooking
              ? `<p style="margin:0 0 14px;padding:10px 12px;background-color:#F5F0E6;border-left:3px solid #B99A82;font-size:13px;color:#493126;">
                   Previous slot: <s>${esc(fmtDate(oldBooking.date))}, ${esc(fmtTime(oldBooking.time))}</s>
                 </p>`
              : ""
          }

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F0E6;border:1px solid #B99A82;border-radius:10px;padding:6px 16px;">
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #B99A82;font-size:13px;font-weight:bold;color:#493126;">Service</td>
              <td align="right" style="padding:10px 0;border-bottom:1px solid #B99A82;font-size:14px;font-weight:bold;color:#292725;">${esc(b.service)}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #B99A82;font-size:13px;font-weight:bold;color:#493126;">Date</td>
              <td align="right" style="padding:10px 0;border-bottom:1px solid #B99A82;font-size:14px;font-weight:bold;color:#292725;">${esc(fmtDate(b.date))}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;${b.notes ? "border-bottom:1px solid #B99A82;" : ""}font-size:13px;font-weight:bold;color:#493126;">Time</td>
              <td align="right" style="padding:10px 0;${b.notes ? "border-bottom:1px solid #B99A82;" : ""}font-size:14px;font-weight:bold;color:#292725;">${esc(fmtTime(b.time))}</td>
            </tr>
            ${
              b.notes
                ? `<tr>
                     <td style="padding:10px 0;font-size:13px;font-weight:bold;color:#493126;">Notes</td>
                     <td align="right" style="padding:10px 0;font-size:13px;color:#292725;">${esc(b.notes)}</td>
                   </tr>`
                : ""
            }
          </table>

          <!-- Salon Location -->
          <div style="margin-top:16px;padding:12px 14px;background-color:#F5F0E6;border-radius:8px;font-size:13px;line-height:1.5;color:#292725;">
            <strong style="color:#493126;">Salon Location:</strong><br />
            Studio Fix by Alex Carbonell, Level 4, Phase I Greenbelt 5, Makati City<br />
            <strong style="color:#493126;">Contact:</strong> +63 917 868 6568
          </div>

          <!-- Action Buttons -->
          ${
            manageUrl
              ? `<div style="margin-top:20px;text-align:center;">
                   ${
                     ticketUrl
                       ? `<a href="${esc(ticketUrl)}" style="display:inline-block;background-color:#D97736;color:#292725;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 22px;border-radius:25px;margin:4px;">
                            Open Live Ticket
                          </a>`
                       : ""
                   }
                   <a href="${esc(manageUrl)}" style="display:inline-block;background-color:#292725;color:#F5F0E6;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 22px;border-radius:25px;margin:4px;">
                     Reschedule or Cancel
                   </a>
                 </div>`
              : ""
          }
        </td>
      </tr>

      <!-- Ticket Stub Footer -->
      <tr>
        <td style="background-color:#F5F0E6;padding:14px 24px;border-top:2px dashed #B99A82;text-align:center;font-size:12px;line-height:1.5;color:#493126;">
          Please show this email or your ticket code (<strong>${esc(ticketCode)}</strong>) at the reception desk when you arrive.<br />
          Online rescheduling/cancellation is available up to 24 hours before your appointment.
        </td>
      </tr>
    </table>
  </div>`;
}

export function bookingEmails(b, manageUrl = "") {
  const rows = `
    <tr><td><b>Reference</b></td><td>#${String(b.id).padStart(5, "0")}</td></tr>
    <tr><td><b>Service</b></td><td>${esc(b.service)}</td></tr>
    <tr><td><b>Date</b></td><td>${esc(fmtDate(b.date))}</td></tr>
    <tr><td><b>Time</b></td><td>${esc(fmtTime(b.time))}</td></tr>`;
  const notify = process.env.NOTIFY_EMAIL;
  const ticketCode = `BFMH-${String(b.id).padStart(5, "0")}`;

  const customer = sendMail({
    to: b.email,
    replyTo: notify,
    subject: `Booking Ticket ${ticketCode} — ${fmtDate(b.date)}, ${fmtTime(b.time)}`,
    html: renderTicketEmail(b, {
      heading: "Salon Appointment Ticket",
      intro: "your appointment with Billy Fix My Hair is confirmed. Keep this email as your official salon pass.",
      manageUrl,
    }),
  });

  const staff = sendMail({
    to: notify,
    replyTo: b.email,
    subject: `New booking (${ticketCode}): ${b.service}, ${fmtDate(b.date)} ${fmtTime(b.time)}`,
    html: `<p>New booking received.</p>
      <table cellpadding="6">${rows}
        <tr><td><b>Name</b></td><td>${esc(b.name)}</td></tr>
        <tr><td><b>Phone</b></td><td>${esc(b.phone)}</td></tr>
        <tr><td><b>Email</b></td><td>${esc(b.email)}</td></tr>
        <tr><td><b>Notes</b></td><td>${esc(b.notes || "-")}</td></tr>
      </table>`,
  });

  return Promise.allSettled([customer, staff]);
}

// kind: "cancelled" | "rescheduled". For a reschedule, `b` is the new booking and `old` the previous one.
export function changeEmails(kind, b, old) {
  const notify = process.env.NOTIFY_EMAIL;
  const ref = `#${String(b.id).padStart(5, "0")}`;
  const ticketCode = `BFMH-${String(b.id).padStart(5, "0")}`;
  const when = (x) => `${fmtDate(x.date)}, ${fmtTime(x.time)}`;

  const customerHtml =
    kind === "cancelled"
      ? `<p>Hi ${esc(b.name)},</p><p>Your appointment (${ticketCode}, ${esc(b.service)}) on <b>${esc(when(b))}</b> has been cancelled.</p>
         <p>You are welcome to book again anytime.</p>`
      : renderTicketEmail(b, {
          heading: "Updated Appointment Ticket",
          intro: "your appointment has been rescheduled. Here is your updated salon pass.",
          oldBooking: old,
        });

  const staffHtml =
    kind === "cancelled"
      ? `<p>Booking ${ref} (${ticketCode}) was <b>cancelled</b> by the customer.</p>
         <p>${esc(b.name)} (${esc(b.phone)}), ${esc(b.service)}, was ${esc(when(b))}.</p>`
      : `<p>Booking ${ref} (${ticketCode}) was <b>rescheduled</b> by the customer.</p>
         <p>${esc(b.name)} (${esc(b.phone)}), ${esc(b.service)}.<br>Was: ${esc(when(old))}<br><b>Now: ${esc(when(b))}</b></p>`;

  return Promise.allSettled([
    sendMail({
      to: b.email,
      replyTo: notify,
      subject:
        kind === "cancelled"
          ? `Appointment Cancelled (${ticketCode})`
          : `Updated Ticket ${ticketCode} — ${fmtDate(b.date)}, ${fmtTime(b.time)}`,
      html: customerHtml,
    }),
    sendMail({ to: notify, replyTo: b.email, subject: `Booking ${ref} ${kind}`, html: staffHtml }),
  ]);
}
