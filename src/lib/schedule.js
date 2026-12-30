// Turns evenings events into the rows the Schedule page renders. Events carry
// no genres or artist link, so those come from the track the show was made from.

import {
  eventKey,
  normalizeEvent,
  parseTags,
  splitTitle,
  stripAudioExt,
} from "./evenings";
import { parseLink } from "./http";
import {
  brusselsDayKey,
  formatDayHeader,
  formatTime,
  formatTimeRange,
  nextDays,
} from "./time";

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
  const link = parseLink(url);
  if (!link || /(^|\.)evenings\.(fm|co)$/.test(link.hostname)) return {};
  const platform = ["instagram", "soundcloud", "spotify"].find((name) =>
    link.hostname.includes(name),
  );
  return { [platform ?? "website"]: link.href };
}

function toItem(event, tracks, now) {
  const track = findTrack(event, tracks);
  const { title, host, description, image, startAt, endAt } =
    normalizeEvent(event);
  const { show, host: artist } = splitTitle(stripAudioExt(title), host);
  return {
    key: eventKey(event),
    startTime: formatTime(startAt),
    time: formatTimeRange(startAt, endAt),
    // Ended shows are already gone. `status` lags, so go by the clock.
    isRunning: new Date(startAt) <= now,
    title: show,
    artist,
    description,
    image,
    genres: parseTags(track?.tags).join(", "),
    links: artistLink(track?.url),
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
    days[days.length - 1].items.push(toItem(event, tracks, now));
  }
  return days;
}

/** The next 7 days, each with the start times of its shows in `schedule`. */
export const buildWeek = (schedule, now = new Date()) =>
  nextDays(7, now).map((weekDay) => {
    const shows = schedule.find(({ day }) => day === weekDay.day);
    const startTimes = (shows?.items ?? []).map(({ startTime }) => startTime);
    return { ...weekDay, startTimes };
  });
