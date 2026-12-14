import { send, rejectUnless } from "../../lib/http.js";
import { clearCookie } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (rejectUnless(req, res, "POST", { json: true })) return;
  res.setHeader("Set-Cookie", clearCookie());
  return send(res, 200, { ok: true });
}
