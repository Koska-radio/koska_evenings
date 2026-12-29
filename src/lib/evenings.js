// Shared client for the public evenings.fm API (streams + events), plus the
// pure helpers that interpret event and track fields.
// API reference: .github/evenings_API_docs.md.
//
// Tracks need the API key, so they are NOT fetched here: they go through
// /.netlify/functions/getTracks. Nothing in this file may read a key.

export const STATION = "koska-radio";
export const API_BASE = "https://api.evenings.co/v1";

const HOUR_MS = 60 * 60 * 1000;
const MAX_WINDOW_MS = 45 * 24 * HOUR_MS;
const DEFAULT_TIMEZONE = "Europe/Brussels";

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

/** An HTTP error response. Network failures and aborts keep their native error. */
export class EveningsApiError extends Error {
  constructor(message, { status, retryAfter = null }) {
    super(message);
    this.name = "EveningsApiError";
    this.status = status;
    // Seconds, or null if unknown. The API doesn't list Retry-After in
    // Access-Control-Expose-Headers (checked 2026-12-29), so in a browser this
    // is null even on a 429: callers need their own default delay.
    this.retryAfter = retryAfter;
  }
}

const parseRetryAfter = (header) =>
  /^\d+$/.test(header ?? "") ? Number(header) : null;

export async function fetchJson(url, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (response.ok) return response.json();

  let reason;
  try {
    // `error` is the only stable field; `title` is presentation copy.
    reason = (await response.json())?.error;
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    // Otherwise the body wasn't JSON; the status is all we know.
  }
  throw new EveningsApiError(
    reason || `Request failed with status ${response.status}`,
    {
      status: response.status,
      retryAfter: parseRetryAfter(response.headers.get("Retry-After")),
    },
  );
}

export function fetchStreamStatus(signal) {
  return fetchJson(`${API_BASE}/streams/${STATION}/public`, { signal });
}

/**
 * Public events whose START falls between two Dates, at most 45 days apart.
 * Always sends full timestamps: the API reads a bare date as a UTC day, which
 * isn't a Brussels day.
 */
export async function fetchEvents({ start, end, signal }) {
  const span = end.getTime() - start.getTime();
  if (Number.isNaN(span)) throw new RangeError("Invalid event window date");
  if (span < 0) throw new RangeError("Event window ends before it starts");
  if (span > MAX_WINDOW_MS) {
    throw new RangeError("Event window is longer than 45 days");
  }

  const params = new URLSearchParams({
    startDate: start.toISOString(),
    endDate: end.toISOString(),
  });
  return fetchJson(`${API_BASE}/stations/${STATION}/events?${params}`, {
    signal,
  });
}

/**
 * Starts 6 h ago because the API filters by start time: a show that is already
 * running would otherwise be missing. Callers still filter on `endAt > now`.
 */
export function upcomingWindow(now = new Date()) {
  const start = new Date(now.getTime() - 6 * HOUR_MS);
  return { start, end: new Date(start.getTime() + MAX_WINDOW_MS) };
}

/**
 * One event, with `attendeeCount`. For a recurring series, `startAt`/`endAt`
 * describe the first occurrence, not the one you clicked.
 */
export function fetchEvent(id, signal) {
  return fetchJson(`${API_BASE}/events/${encodeURIComponent(id)}`, { signal });
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

/** React/dedupe key. Occurrences of a recurring show share the same `id`. */
export const eventKey = ({ id, startAt, endAt }) => `${id}-${startAt}-${endAt}`;

/**
 * Documented event fields with fallbacks for empty ones. `title` stays as the
 * API sent it (trimmed): use stripAudioExt + splitTitle for display.
 */
export function normalizeEvent(event) {
  return {
    id: event.id,
    title: event.title?.trim() || "Untitled show",
    host: event.host?.trim() || "",
    description: event.description?.trim() || "",
    image: event.image || null,
    startAt: event.startAt,
    endAt: event.endAt,
    timezone: event.timezone || DEFAULT_TIMEZONE,
    recurrence: event.recurrence || "none",
    status: event.status,
    url: event.url || null,
  };
}

// ---------------------------------------------------------------------------
// Titles and tags (events and tracks)
// ---------------------------------------------------------------------------

/** Titles can be filenames, e.g. "ShowName.mp3". */
export const stripAudioExt = (title) =>
  (title ?? "")
    .trim()
    .replace(/\.(mp3|wav|aiff?|m4a|flac|ogg|webm)$/i, "")
    .trim();

/**
 * Resolves the show name and host. `host` wins when set; otherwise the host is
 * whatever follows the last " w/ " in the title. `show` never repeats the host.
 * Strip any file extension first.
 */
export function splitTitle(title, host) {
  const fullTitle = (title ?? "").trim();
  const knownHost = (host ?? "").trim();
  const splits = [...fullTitle.matchAll(/\s+w\/\s+/gi)].map((match) => ({
    show: fullTitle.slice(0, match.index),
    host: fullTitle.slice(match.index + match[0].length),
  }));

  if (!knownHost) return splits.pop() ?? { show: fullTitle, host: "" };

  // Only drop the suffix if it really is this host; a different guest name in
  // the title is information we'd otherwise lose.
  const repeated = splits.find(
    (split) => split.host.toLowerCase() === knownHost.toLowerCase(),
  );
  return { show: repeated ? repeated.show : fullTitle, host: knownHost };
}

/** Track tags arrive as one string: ["jazz #art rock"] → ["jazz", "art rock"]. */
export const parseTags = (tags) => [
  ...new Set(
    (tags ?? [])
      .flatMap((tag) => tag.split("#"))
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
];
