import crypto from "node:crypto";
import { TIMEZONE } from "./config.js";

export function send(res, status, body) {
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(body);
}

// Returns true if the request was rejected (response already sent).
export function rejectUnless(req, res, method, { json = false } = {}) {
  if (req.method !== method) {
    res.setHeader("Allow", method);
    send(res, 405, { error: "Method not allowed." });
    return true;
  }
  if (json && !String(req.headers["content-type"] || "").includes("application/json")) {
    send(res, 415, { error: "Unsupported content type." });
    return true;
  }
  return false;
}

export function bodyOf(req) {
  return req.body && typeof req.body === "object" ? req.body : {};
}

export function str(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short");
  return s;
}

export function ipHash(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const ip = fwd || req.socket?.remoteAddress || "unknown";
  return crypto.createHash("sha256").update(ip + secret()).digest("hex").slice(0, 32);
}

export function validEmail(e) {
  return e.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

export function todayManila() {
  return new Date().toLocaleDateString("en-CA", { timeZone: TIMEZONE });
}

export function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function validIsoDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function serverError(res, e) {
  console.error(e);
  send(res, 500, { error: "Something went wrong on our side. Please try again." });
}

// Base URL used in emails. Set SITE_URL for a custom domain; on Vercel we fall back to its own URL.
// (We never trust the request's Host header here, so nobody can make our emails point to another site.)
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const h = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return h ? `https://${h}` : "";
}
