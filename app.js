// Shared helpers used by every page.
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}
function escBr(s) { return esc(s).replace(/\n/g, "<br>"); }
function pad(n, len) { return String(n).padStart(len, "0"); }
function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }
function fmtDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
function fmtTime(t) {
  const [h, m] = t.split(":").map(Number);
  return ((h % 12) || 12) + ":" + pad(m, 2) + " " + (h >= 12 ? "PM" : "AM");
}
function fmtShort(ts) {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

// Calls our own serverless API. Always resolves to { ok, status, data }.
async function api(path, { method = "GET", body } = {}) {
  try {
    const opts = { method, credentials: "same-origin" };
    if (method !== "GET") {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(body || {});
    }
    const r = await fetch(path, opts);
    let data = {};
    try { data = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: "Network error. Please check your connection and try again." } };
  }
}

const yr = document.getElementById("yr");
if (yr) yr.textContent = new Date().getFullYear();
