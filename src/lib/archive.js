// The Archive: which mixes are shown, when they aired and in which showcase.
// evenings doesn't link a mix to its show, so slots come from the schedule.

import {
  fetchEvents,
  parseTags,
  splitTitle,
  STATION_PAGE,
  stripAudioExt,
} from "./evenings";
import { findTrack } from "./schedule";
import { brusselsDayKey } from "./time";
import { fetchTracks } from "./tracks";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Koska uses the evenings schedule since this day (first show: 28 December
 * 2026). Mixes uploaded earlier aired without a slot, so their upload date counts.
 */
export const SCHEDULE_START = new Date("2026-12-20T00:00:00Z");

/**
 * Consecutive 45-day windows (the API's maximum) from the first show to at least
 * a month ahead. The upcoming shows are needed to hide mixes that haven't aired.
 */
export function archiveWindows(now = new Date()) {
  const until = now.getTime() + 30 * DAY_MS;
  const windows = [];
  let start = SCHEDULE_START;
  do {
    const end = new Date(start.getTime() + 45 * DAY_MS);
    windows.push({ start, end });
    start = end;
  } while (start.getTime() < until);
  return windows;
}

/**
 * The published mixes that have aired, newest first. `days` are the Brussels
 * days that decide the showcase; `airedAt` is null for a mix without a slot.
 */
export function buildShows(tracks, events, now = new Date()) {
  const slotsByTrack = new Map();
  for (const event of events) {
    const id = findTrack(event, tracks)?.id;
    if (id === undefined) continue;
    slotsByTrack.set(id, [...(slotsByTrack.get(id) ?? []), event]);
  }

  return tracks
    .filter(({ published }) => published === true)
    .flatMap((track) => {
      const slots = slotsByTrack.get(track.id) ?? [];
      const aired = slots
        .filter(({ endAt }) => new Date(endAt) <= now)
        .map(({ startAt }) => startAt)
        .sort((a, b) => new Date(b) - new Date(a));
      const beforeSchedule = new Date(track.createdAt) < SCHEDULE_START;

      // Published too early: its first slot isn't over yet.
      if (slots.length && !aired.length && !beforeSchedule) return [];

      // A rerun adds a day, so a mix never leaves its original showcase.
      const dates =
        beforeSchedule || !aired.length ? [...aired, track.createdAt] : aired;
      const { show, host } = splitTitle(stripAudioExt(track.title), track.host);
      return {
        id: track.id,
        title: show,
        host,
        genres: parseTags(track.tags),
        cover: track.image,
        // Not the track's own `url`: that is often the artist's Instagram.
        link: `${STATION_PAGE}/tracks/${track.id}`,
        airedAt: aired[0] ?? null,
        date: dates[0],
        days: dates.map(brusselsDayKey),
      };
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

/** The shows that aired on a showcase's days (`from` and `to` included). */
export const showsIn = ({ from, to }, shows) =>
  shows.filter(({ days }) => days.some((day) => day >= from && day <= to));

/**
 * Gives each showcase its shows and leaves out the ones without any yet, and
 * collectives without any showcase. The most recent collective comes first.
 */
export function withShows(collectives, shows) {
  const latest = ({ showcases }) =>
    showcases.reduce((max, { from }) => (from > max ? from : max), "");
  return collectives
    .map((collective) => ({
      ...collective,
      showcases: collective.showcases
        .map((showcase) => ({ ...showcase, shows: showsIn(showcase, shows) }))
        .filter((showcase) => showcase.shows.length > 0),
    }))
    .filter(({ showcases }) => showcases.length > 0)
    .sort((a, b) => latest(b).localeCompare(latest(a)));
}

/** Loads the Archive. Fails as a whole: without slots, unaired mixes could show. */
export async function fetchShows(signal) {
  const [tracks, ...windows] = await Promise.all([
    fetchTracks(signal),
    ...archiveWindows().map((range) => fetchEvents({ ...range, signal })),
  ]);
  return buildShows(tracks, windows.flat());
}
