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

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

export async function fetchJson(url, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (response.ok) return response.json();

  // `error` is the only stable field in an error body; `title` may change.
  const body = await response.json().catch(() => null);
  throw new Error(body?.error || `Request failed (${response.status})`);
}

export function fetchStreamStatus(signal) {
  return fetchJson(`${API_BASE}/streams/${STATION}/public`, { signal });
}

/**
 * Public events whose START falls between two Dates, at most 45 days apart (the
 * API rejects longer ranges). Always sends full timestamps: the API reads a
 * bare date as a UTC day, which isn't a Brussels day.
 */
export function fetchEvents({ start, end, signal }) {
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
 * Fills in the text fields the API may leave empty or null (`image` can be too:
 * check it before rendering). `title` stays as sent: use stripAudioExt +
 * splitTitle for display.
 */
export const normalizeEvent = (event) => ({
  ...event,
  title: event.title?.trim() || "Untitled show",
  host: event.host?.trim() || "",
  description: event.description?.trim() || "",
});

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
