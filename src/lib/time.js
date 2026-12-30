// Date formatting for display. API timestamps are UTC; the station shows
// everything in Brussels time, whatever timezone the visitor is in.

const TIME_ZONE = "Europe/Brussels";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dayHeaderFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "long",
  year: "numeric",
});

const weekdayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
});

const dayKeyFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Built from parts because separators and order vary between browsers.
const getParts = (format, date) =>
  Object.fromEntries(
    format
      .formatToParts(new Date(date))
      .map(({ type, value }) => [type, value]),
  );

/** "20:00–21:30" */
export const formatTimeRange = (startAt, endAt) =>
  [startAt, endAt].map((at) => timeFormat.format(new Date(at))).join("–");

/** "Saturday 21 November" */
export function formatDayHeader(startAt) {
  const { weekday, day, month } = getParts(dayHeaderFormat, startAt);
  return `${weekday} ${day} ${month}`;
}

/** "21 November 2026" */
export function formatDate(at) {
  const { day, month, year } = getParts(dateFormat, at);
  return `${day} ${month} ${year}`;
}

/** Two days like "2027-01-31" → "1 August – 31 December 2025", or one date. */
export const formatPeriod = (from, to) =>
  dateFormat.formatRange(
    ...[from, to].map((day) => new Date(`${day}T12:00:00Z`)),
  );

/** "2026-11-21": the Brussels calendar day, for grouping shows. */
export function brusselsDayKey(startAt) {
  const { year, month, day } = getParts(dayKeyFormat, startAt);
  return `${year}-${month}-${day}`;
}

/** Today and the days after it in Brussels: [{ day, weekday, date }]. */
export function nextDays(count, now = new Date()) {
  const [year, month, date] = brusselsDayKey(now).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    // Noon, so a clock change can never shift it to another day.
    const noon = new Date(Date.UTC(year, month - 1, date + i, 12));
    return {
      day: brusselsDayKey(noon),
      weekday: weekdayFormat.format(noon),
      date: noon.getUTCDate(),
    };
  });
}

/** Seconds → "h:mm:ss" or "m:ss". The API uses 0 for an unknown duration. */
export function formatDuration(seconds) {
  if (!(seconds > 0)) return "Duration unknown";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const pad = (n) => String(n).padStart(2, "0");
  return hours
    ? `${hours}:${pad(minutes)}:${pad(total % 60)}`
    : `${minutes}:${pad(total % 60)}`;
}
