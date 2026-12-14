import crypto from "node:crypto";
import { secret } from "./http.js";
import { SESSION_HOURS } from "./config.js";

const COOKIE = "bfmh_admin";

function sign(payload) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

function sha(s) {
  return crypto.createHash("sha256").update(String(s)).digest();
}

export function passwordMatches(input) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) throw new Error("ADMIN_PASSWORD is not set");
  return crypto.timingSafeEqual(sha(input), sha(real));
}

export function sessionCookie() {
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const token = `${exp}.${sign(String(exp))}`;
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}`;
}

export function clearCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export function isAdmin(req) {
  const raw = String(req.headers.cookie || "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(COOKIE + "="));
  if (!raw) return false;
  const [exp, mac] = raw.slice(COOKIE.length + 1).split(".");
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  if (mac.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}
