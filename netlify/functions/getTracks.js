// The station's tracks, for the Archive and Schedule pages. This runs on
// Netlify because the evenings Tracks API needs a key that must stay secret.

const axios = require("axios");

const TRACKS_URL = "https://api.evenings.co/v1/tracks";

// The only track fields sent to the browser. The API also returns audio file
// URLs (`location`, `transcodedLocation`) and undocumented internal fields, for
// unpublished tracks too, so list what's allowed rather than what's hidden.
const PUBLIC_FIELDS = [
  "id",
  "title",
  "description",
  "host",
  "tags",
  "url",
  "image",
  "duration",
  "filetype",
  "listens",
  "published",
  "publishedAt",
  "createdAt",
  "updatedAt",
];

const toPublicTrack = (track) =>
  Object.fromEntries(PUBLIC_FIELDS.map((field) => [field, track[field]]));

const reply = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

exports.handler = async () => {
  const apiKey = process.env.EVENINGS_API_KEY;
  if (!apiKey) return reply(500, { error: "API key not configured" });

  try {
    const { data } = await axios.get(TRACKS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    return reply(200, data.map(toPublicTrack));
  } catch (error) {
    // Only the message: the full error contains the API key.
    console.error("Error fetching tracks:", error.message);
    return reply(502, { error: "Could not load tracks from evenings" });
  }
};
