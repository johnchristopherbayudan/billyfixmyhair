import { sql } from "./db.js";

let ready;
export function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        ref TEXT NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        phone VARCHAR(40) NOT NULL,
        service VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        time TIME NOT NULL,
        notes TEXT,
        consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        ip_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (date, time)
      )`;
      await sql`CREATE TABLE IF NOT EXISTS feedback (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('Review','Complaint')),
        rating INT CHECK (rating BETWEEN 1 AND 5),
        message TEXT NOT NULL,
        consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        ip_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS login_attempts (
        id SERIAL PRIMARY KEY,
        ip_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    })().catch((e) => { ready = undefined; throw e; });
  }
  return ready;
}
