import { TIMES, MAX_DAYS_AHEAD, MIN_NOTICE_HOURS } from "./config.js";
import { todayManila, addDays, validIsoDate } from "./http.js";

// Philippines has no daylight saving, so Manila is always UTC+8.
export function startsAt(date, time) {
  return new Date(`${date}T${time}:00+08:00`);
}

export function canChange(date, time) {
  return startsAt(date, time).getTime() - Date.now() >= MIN_NOTICE_HOURS * 3600 * 1000;
}

// Returns an error message, or null if the date/time is bookable.
export function slotError(date, time) {
  if (!TIMES.includes(time)) return "Please choose a time from the list.";
  if (!validIsoDate(date)) return "Please choose a valid date.";
  const today = todayManila();
  if (date < today) return "Please choose a date that is today or later.";
  if (date > addDays(today, MAX_DAYS_AHEAD)) return `Bookings can be made up to ${MAX_DAYS_AHEAD} days ahead.`;
  if (startsAt(date, time) <= new Date()) return "That time has already passed. Please choose a later time.";
  return null;
}
