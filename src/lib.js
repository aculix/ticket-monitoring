// Small shared helpers used by providers and the alert logic.

export class CheckError extends Error {}

/**
 * Providers report showtimes in local wall-clock terms. District returns UTC
 * timestamps, so they get shifted; BookMyShow already returns local strings.
 */
export function toLocalTime(showTime, tzOffsetMinutes) {
  let s = showTime;
  if (/T\d{2}:\d{2}$/.test(s)) s += ":00";
  if (!s.endsWith("Z")) s += "Z";
  const d = new Date(Date.parse(s) + tzOffsetMinutes * 60000);
  let h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

/** YYYY-MM-DD in the configured timezone. */
export function localDate(now, tzOffsetMinutes) {
  return new Date(now.getTime() + tzOffsetMinutes * 60000).toISOString().slice(0, 10);
}

export function localMinutes(now, tzOffsetMinutes) {
  const d = new Date(now.getTime() + tzOffsetMinutes * 60000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

// Cinemas schedule by business day, so a 12:15 AM show belongs to the evening before it.
// Anything before this hour is counted as the tail end of the previous day.
const DAY_ROLLOVER_MINUTES = 5 * 60;

const rollover = (mins) => (mins < DAY_ROLLOVER_MINUTES ? mins + 24 * 60 : mins);

/** Minutes past midnight for a displayed time like "7:15 PM" or "07:45 PM", or null. */
export function showMinutes(time) {
  const m = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(String(time).trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return rollover(h * 60 + Number(m[2]));
}

/** Parse a 24-hour "HH:MM" cutoff onto the same scale as showMinutes(). */
export function parseCutoff(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm).trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return rollover(Number(m[1]) * 60 + Number(m[2]));
}

/**
 * Whether a session starts at or after SHOW_AFTER. A time that can't be read is kept:
 * an unexpected format should cost a spare alert, never a missed one.
 */
export function inShowWindow(time, cfg) {
  if (cfg.showAfter == null) return true;
  const mins = showMinutes(time);
  return mins === null || mins >= cfg.showAfter;
}
