// Tracks (mixes) from the station's evenings library. They need the API key, so
// they come through our own Netlify function and never straight from evenings.

import { fetchJson } from "./http";

/** Every track as the function returns it, including unpublished ones. */
export async function fetchTracks(signal) {
  const tracks = await fetchJson("/.netlify/functions/getTracks", { signal });
  if (!Array.isArray(tracks)) throw new Error("Expected a list of tracks");
  return tracks;
}
