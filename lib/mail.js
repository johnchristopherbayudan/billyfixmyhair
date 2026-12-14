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
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
function fmtTime(t) {
  const [h, m] = t.split(":").map(Number);
  return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function bookingEmails(b, manageUrl = "") {
  const rows = `
    <tr><td><b>Reference</b></td><td>#${String(b.id).padStart(5, "0")}</td></tr>
    <tr><td><b>Service</b></td><td>${esc(b.service)}</td></tr>
    <tr><td><b>Date</b></td><td>${esc(fmtDate(b.date))}</td></tr>
    <tr><td><b>Time</b></td><td>${esc(fmtTime(b.time))}</td></tr>`;
  const notify = process.env.NOTIFY_EMAIL;

  const customer = sendMail({
    to: b.email,
    replyTo: notify,
    subject: `Your appointment: ${fmtDate(b.date)}, ${fmtTime(b.time)}`,
    html: `<p>Hi ${esc(b.name)},</p>
      <p>Thank you for booking with Billy Fix My Hair. Here are your details:</p>
      <table cellpadding="6">${rows}</table>
      <p>Studio Fix by Alex Carbonell, Level 4, Phase I Greenbelt 5, Makati City.</p>
      ${manageUrl ? `<p>Need to change your plans? <a href="${esc(manageUrl)}">Reschedule or cancel your appointment</a> (available until 24 hours before).</p>` : ""}
      <p>You can also reply to this email or message +63 917 868 6568.</p>`,
  });

  const staff = sendMail({
    to: notify,
    replyTo: b.email,
    subject: `New booking: ${b.service}, ${fmtDate(b.date)} ${fmtTime(b.time)}`,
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
  const when = (x) => `${fmtDate(x.date)}, ${fmtTime(x.time)}`;

  const customerHtml = kind === "cancelled"
    ? `<p>Hi ${esc(b.name)},</p><p>Your appointment (${ref}, ${esc(b.service)}) on <b>${esc(when(b))}</b> has been cancelled.</p>
       <p>You are welcome to book again anytime.</p>`
    : `<p>Hi ${esc(b.name)},</p><p>Your appointment (${ref}, ${esc(b.service)}) has been moved.</p>
       <p>Old time: ${esc(when(old))}<br><b>New time: ${esc(when(b))}</b></p>`;

  const staffHtml = kind === "cancelled"
    ? `<p>Booking ${ref} was <b>cancelled</b> by the customer.</p>
       <p>${esc(b.name)} (${esc(b.phone)}), ${esc(b.service)}, was ${esc(when(b))}.</p>`
    : `<p>Booking ${ref} was <b>rescheduled</b> by the customer.</p>
       <p>${esc(b.name)} (${esc(b.phone)}), ${esc(b.service)}.<br>Was: ${esc(when(old))}<br><b>Now: ${esc(when(b))}</b></p>`;

  return Promise.allSettled([
    sendMail({ to: b.email, replyTo: notify, subject: kind === "cancelled" ? "Your appointment was cancelled" : "Your appointment was rescheduled", html: customerHtml }),
    sendMail({ to: notify, replyTo: b.email, subject: `Booking ${ref} ${kind}`, html: staffHtml }),
  ]);
}
