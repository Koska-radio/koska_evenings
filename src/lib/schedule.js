// Turns evenings events into the rows the Schedule page renders. Events carry
// no genres or artist link, so those come from the track the show was made from.

import {
  eventKey,
  normalizeEvent,
  parseTags,
  splitTitle,
  stripAudioExt,
} from "./evenings";
import { brusselsDayKey, formatDayHeader, formatTimeRange } from "./time";

const matchTitle = (title) => stripAudioExt(title).toLowerCase();

/**
 * The API doesn't link an event to its track. A prerecorded show copies its
 * track's cover URL and title, so match on those. Live shows have no track.
 */
export const findTrack = (event, tracks) =>
  tracks.find((track) => event.image && track.image === event.image) ??
  tracks.find(
    (track) =>
      event.title && matchTitle(track.title) === matchTitle(event.title),
  );

/** { instagram: url }, or {} when the track links nowhere or back to evenings. */
export function artistLink(url) {
  if (!url) return {};
  try {
    const { href, hostname } = new URL(
      /^https?:\/\//i.test(url) ? url : `https://${url}`,
    );
    if (/(^|\.)evenings\.(fm|co)$/.test(hostname)) return {};
    const platform = ["instagram", "soundcloud", "spotify"].find((name) =>
      hostname.includes(name),
    );
    return { [platform ?? "website"]: href };
  } catch {
    return {};
  }
}

function toItem(event, tracks) {
  const track = findTrack(event, tracks);
  const { title, host, description, image, startAt, endAt, url } =
    normalizeEvent(event);
  const { show, host: artist } = splitTitle(stripAudioExt(title), host);
  return {
    key: eventKey(event),
    time: formatTimeRange(startAt, endAt),
    title: show,
    artist,
    description,
    image,
    genres: parseTags(track?.tags).join(", "),
    links: { ...artistLink(track?.url), ...(url && { rsvp: url }) },
  };
}

/** Shows that haven't ended, in start order: [{ day, header, items }]. */
export function buildSchedule(events, tracks, now = new Date()) {
  const upcoming = events
    .filter((event) => new Date(event.endAt) > now)
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

  const days = [];
  for (const event of upcoming) {
    const day = brusselsDayKey(event.startAt);
    if (days[days.length - 1]?.day !== day) {
      days.push({ day, header: formatDayHeader(event.startAt), items: [] });
    }
    days[days.length - 1].items.push(toItem(event, tracks));
  }
  return days;
}
