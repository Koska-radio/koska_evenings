// Tracks (mixes) from the station's evenings library. They need the API key, so
// they come through our own Netlify function and never straight from evenings.

import { STATION_PAGE } from "./evenings";
import { fetchJson } from "./http";

/** Every track as the function returns it, including unpublished ones. */
export async function fetchTracks(signal) {
  const tracks = await fetchJson("/.netlify/functions/getTracks", { signal });
  if (!Array.isArray(tracks)) throw new Error("Expected a list of tracks");
  return tracks;
}

/** The published tracks, as the cards on the Archive page. */
export const toMixes = (tracks) =>
  tracks
    .filter(({ published }) => published !== false)
    .map(({ id, title, listens, image }) => ({
      id,
      title,
      listens,
      cover: image,
      // Not the track's own `url`: that is often the artist's Instagram.
      link: `${STATION_PAGE}/tracks/${id}`,
    }));
