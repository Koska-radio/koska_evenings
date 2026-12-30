# evenings.fm API Development Guide

Official API and platform reference for agents building Koska Radio integrations.

**Station slug:** `koska-radio`  
**Station page:** `https://evenings.fm/koska-radio`  
**Public schedule:** `https://evenings.fm/koska-radio/schedule`  
**Display timezone:** `Europe/Brussels`  
**API base:** `https://api.evenings.co/v1`  
**Media base:** `https://media.evenings.co`  
**Verified from official documentation:** 2026-12-28

This is a development guide, not a substitute for the official docs. If this file and the official documentation disagree, stop and report the discrepancy rather than silently choosing one.

Official sources:

- [Documentation index](https://evenings.fm/docs)
- [API quickstart](https://evenings.fm/docs/getting-started)
- [API keys](https://evenings.fm/docs/api-keys)
- [Streams API](https://evenings.fm/docs/streams-api-documentation)
- [Events API](https://evenings.fm/docs/events-api-documentation)
- [Tracks API](https://evenings.fm/docs/tracks-api-documentation)
- [How Evenings works](https://evenings.fm/docs/how-evenings-works)
- [Always On](https://evenings.fm/docs/how-to-use-the-always-on-streaming-feature)
- [Live broadcasts](https://evenings.fm/docs/how-to-schedule-a-broadcast-thats-happening-live-later-on)
- [Prerecorded shows](https://evenings.fm/docs/how-to-schedule-a-prerecorded-livestream)
- [Repeating and changed weeks](https://evenings.fm/docs/how-to-change-one-week-of-a-repeating-show)
- [Event pages and RSVPs](https://evenings.fm/docs/event-pages-rsvps-and-text-blasts)
- [Overlapping shows](https://evenings.fm/docs/what-plays-when-shows-overlap)
- [HTML audio player](https://evenings.fm/docs/how-to-build-an-html-audio-player-with-evenings)
- [SMS embed](https://evenings.fm/docs/how-to-embed-the-sms-signup-form)

## Project framework fit

The patterns in this guide are written for the site's current stack:

- **React:** React 18 with `createRoot` and `StrictMode`.
- **Routing:** `BrowserRouter`, `Routes`, and `Route` from `react-router-dom` 7.
- **Build:** Create React App (`react-scripts` 5).
- **Network:** browser `fetch` for public Streams and Events endpoints.
- **Server:** CommonJS Netlify Functions in `netlify/functions/` for key-bearing Tracks requests.
- **Current routes:** `/`, `/Gallery`, `/Archive`; the planned `/Schedule` route replaces or redirects `/Gallery`.
- **Testing:** mock `global.fetch` and `axios`; no real evenings.fm network calls.
- **Environment:** use `EVENINGS_API_KEY` in Functions; never reference a key-bearing environment variable from `src/`.

React integration recommendations:

- Use `useEffect` cleanup and `AbortController` for schedule and stream requests.
- Treat polling intervals as single shared provider state, not component-local intervals.
- In React 18 StrictMode, make event fetches and interval setup idempotent; cleanup must cancel both requests and timers.
- Use `react-router-dom` route parameters for paths such as `/Archive/:showcase`.
- Public Events and Streams data is browser-safe; only Tracks pagination and write operations belong in Functions.
- Keep route and CSS behavior unchanged unless the implementation phase explicitly changes it.

---

## 1. Core rules

1. Use `https://api.evenings.co/v1`; do not use `https://evenings.fm/v1` or the station page URL as an API base.
2. The public Streams and Events APIs need no authentication.
3. The Tracks API uses the station API key on the server only.
4. Never use `REACT_APP_*` environment variables for secrets in Create React App `src/`. CRA bundles values referenced from `src/` into the browser.
5. Server-side functions should prefer `EVENINGS_API_KEY` and `EVENINGS_API_URL`, with `REACT_APP_API_KEY` and `REACT_APP_API_URL` only as a migration fallback.
6. Read API errors from `error`, not `title`, `message`, or the raw response body.
7. Respect rate limits:
   - General `/v1` traffic: 100 requests/minute/IP.
   - Events list, Get event, and stream status: 50 requests/minute/IP.
8. Browser visitors have separate IP allowances. Server-side calls share the server IP, so cache server responses and keep call counts low.
9. Poll streams no faster than every 10 seconds. The project convention is 15 seconds.
10. Never call write or delete Tracks endpoints from a website or browser.

---

## 2. Authentication

| Access | Header | Endpoints |
|---|---|---|
| Public | None | Stream public/status, published Events |
| API key | `Authorization: Bearer <key>` | Tracks; listener count for the own station |
| Session token | `Authorization: Bearer <session-token>` | Dashboard-style access; publish/unpublish Tracks |

An API key belongs to one station and grants upload, edit, and delete access to that station's Tracks. A session token expires after about one hour and is not suitable for scripts or Netlify Functions.

Example:

```bash
curl "https://api.evenings.co/v1/tracks" \
  -H "Authorization: Bearer ${EVENINGS_API_KEY}"
```

Do not print environment variables or API keys in logs, chat, commits, test fixtures, or screenshots. If a key is exposed, deploy a new key before regenerating the old key; the old key stops working within about a minute.

---

## 3. HTTP conventions

- Requests and JSON responses use JSON.
- Track uploads use `multipart/form-data`.
- ISO timestamps in API responses are UTC timestamps, usually ending in `.000Z`.
- Error responses are JSON:

```json
{
  "title": "A short human-facing status title",
  "error": "The actionable reason"
}
```

`title` is presentation copy and may change. `error` is the only stable explanatory field.

Common statuses:

| Status | Meaning |
|---|---|
| `400` | Invalid date range, malformed parameter, or invalid body |
| `401` | Missing or invalid key/token |
| `404` | Unknown station, unpublished/unknown event, or unknown track |
| `413` | Upload too large |
| `415` | Unsupported media type |
| `429` | Rate limited; honor `Retry-After` in seconds |
| `500` | Evenings-side failure |

On `429`, wait at least `Retry-After` seconds before retrying. For `5xx`, retry briefly and preserve the upstream status or return a clear `502` from a Netlify Function.

---

## 4. Events API: dynamic schedule

The Events API returns published events for a station. It is public and requires no key.

### 4.1 List station events

```text
GET /stations/:slug/events
```

Koska Radio:

```text
https://api.evenings.co/v1/stations/koska-radio/events
```

Query parameters:

| Parameter | Type | Behavior |
|---|---|---|
| `startDate` | Optional ISO date/timestamp | Defaults to the first instant of the current UTC month |
| `endDate` | Optional ISO date/timestamp | Defaults to the final instant of the current UTC month |

Rules:

- `endDate` must be greater than or equal to `startDate`.
- A date-only value is interpreted as UTC, not the station's timezone.
- A date-only `endDate` includes the entire UTC day through `23:59:59.999`.
- `startDate` and `endDate` may be at most 45 days apart.
- The range is inclusive enough for date-only end values, but should always be checked with the returned `startAt`/`endAt` fields.
- Results are published events whose **start** falls in the range, ordered by start.
- There is no pagination.

Full ISO timestamps are preferred for dynamic windows:

```text
startDate=2026-12-28T00:00:00.000Z
endDate=2027-01-12T23:59:59.999Z
```

Do not treat bare `2026-12-28` as `Europe/Brussels` midnight. It is UTC midnight and can miss or include adjacent Brussels events.

Example:

```bash
curl "https://api.evenings.co/v1/stations/koska-radio/events?startDate=2026-12-28T00:00:00Z&endDate=2027-01-12T23:59:59Z"
```

### 4.2 Event object

```json
{
  "id": "abc123def4",
  "title": "Tuesday Sessions",
  "host": "DJ Name",
  "description": "Weekly vibes",
  "image": "https://cdn.evenings.co/img/abc.jpg",
  "startAt": "2026-07-07T20:00:00.000Z",
  "endAt": "2026-07-07T22:00:00.000Z",
  "timezone": "Europe/Brussels",
  "recurrence": "weekly",
  "status": "scheduled",
  "url": "https://evenings.fm/e/abc123def4"
}
```

| Field | Type | Development use |
|---|---|---|
| `id` | string | Public event ID and final path segment of `url` |
| `title` | string or null | Show name |
| `host` | string or null | Host/resident/guest name |
| `description` | string or null | Show description |
| `image` | string or null | Schedule/showcase cover candidate |
| `startAt` | UTC timestamp | Display start and sorting |
| `endAt` | UTC timestamp | Display end, currently on-air checks, and archive aired guard |
| `timezone` | IANA timezone string | How the station entered the event |
| `recurrence` | enum | Series recurrence |
| `status` | enum | `scheduled`, `running`, or `completed` |
| `url` | string | Public Evenings event page |

`title`, `host`, `description`, and `image` may be empty or null. UI code must provide fallbacks. The API may contain undocumented internal fields; do not depend on them.

### 4.3 Recurrence

Recurrence values are:

- `none`
- `daily`
- `weekly`
- `biweekly`
- `monthly`
- `monthly_last`
- `bimonthly`

A repeating event appears once for every occurrence in the response range. All occurrences share the same `id` and `url`, but have different `startAt` and `endAt`.

React key and dedupe key must therefore be:

```js
`${event.id}-${event.startAt}-${event.endAt}`
```

Do not dedupe recurring events by `id` alone. Doing so collapses a weekly or daily series into one row.

When one week of a repeating show is changed:

- The changed week becomes its own event.
- That standalone event has a new `id`, `recurrence: "none"`, and its own URL.
- It replaces the series occurrence for that date.
- A deleted week is omitted.

Repeating shows have these current limitations:

- A recurring event page represents the series and displays the first date.
- RSVP reminders for a repeating show currently go to the first date only.
- Later occurrence behavior should not be inferred for single-week identity or RSVP behavior.

### 4.4 Get event

```text
GET /events/:id
```

Example:

```text
https://api.evenings.co/v1/events/abc123def4
```

The response contains the event fields plus:

```json
{
  "station": {
    "name": "Sample Radio",
    "slug": "sample-radio",
    "image": "https://cdn.evenings.co/img/station.jpg"
  },
  "attendeeCount": 12
}
```

`attendeeCount` is the number of listeners who RSVP'd and verified their phone number.

For a repeating event, Get event's `startAt` and `endAt` describe the first occurrence, not an arbitrary occurrence. Use this endpoint for RSVP details or a specific event page, and use List station events for calendar occurrences.

Unknown events and unpublished events both return `404`, so an unpublished event's existence is not revealed.

The deprecated `/events/public/:id` route should not be used in new integrations.

---

## 5. Building the dynamic Koska schedule

### 5.1 Recommended browser window

For a public upcoming schedule:

1. Start from now in UTC.
2. Add a short overlap window at the beginning, for example 3-6 hours.
3. End at no more than 45 days after the adjusted start.
4. Call the Events API once per window.
5. Filter `endAt > now` in the UI.
6. Sort by `startAt`, then render one row per occurrence.

The API filters by `startAt`, so a show that began before the window but is still running may not be returned unless the window starts before it began.

Example:

```js
const now = new Date();
const start = new Date(now.getTime() - 6 * 60 * 60 * 1000);
const end = new Date(start.getTime() + 45 * 24 * 60 * 60 * 1000);

const url = new URL(
  "https://api.evenings.co/v1/stations/koska-radio/events"
);
url.searchParams.set("startDate", start.toISOString());
url.searchParams.set("endDate", end.toISOString());
```

Then:

```js
const upcoming = events
  .filter((event) => new Date(event.endAt).getTime() > now.getTime())
  .sort((a, b) =>
    new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
  );
```

Do not rely on `status === "scheduled"` alone. The timestamp guard is more explicit. `status === "running"` is useful for live/highlight styling, but `endAt > now` is still required to suppress ended events.

### 5.2 Brussels date grouping

Store and compare UTC timestamps. Format display data with `Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels" })`.

Group schedule rows by the Brussels calendar date, not the UTC date:

```js
const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Brussels",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date(event.startAt));
```

Test:

- Late March DST transition
- Late October DST transition
- A show starting before midnight Brussels and ending after UTC midnight
- A show starting before UTC midnight and displayed after Brussels midnight
- Recurring weekly shows

### 5.3 Time and timezone display

- `startAt` and `endAt` are UTC; convert for display.
- `timezone` is the IANA timezone used to schedule the station event.
- The public event page shows the listener's local timezone.
- For Koska's own schedule, display Brussels time consistently using `Europe/Brussels`.
- If intentionally displaying a visitor timezone, name the timezone in the UI.

Example:

```js
new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Brussels",
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
}).format(new Date(event.startAt));
```

### 5.4 Schedule rendering contract

Recommended normalized fields:

| UI field | Source | Fallback |
|---|---|---|
| `id` | `${event.id}-${event.startAt}-${event.endAt}` (same key as §4.3) | required |
| `title` | `event.title` | `"Untitled show"` |
| `host` | `event.host` | `""` or `"Koska Radio"` only if design requires |
| `description` | `event.description` | `""` |
| `image` | `event.image` | Site fallback |
| `startAt` | `event.startAt` | required |
| `endAt` | `event.endAt` | required |
| `timezone` | `event.timezone` | `Europe/Brussels` |
| `url` | `event.url` | No link if missing |

Do not render `w/ undefined` for an empty host. Hide or omit the host suffix instead.

`event.url` is the RSVP/event page. The Koska schedule doesn't link to it (owner decision, 2026-12-30).

### 5.5 Privacy and public status

- New scheduled shows are private.
- Private shows do not appear in the public Events API.
- A public show gets an event page and an RSVP flow.
- Making a show private removes its public page and stops new RSVPs.
- Private events must not be sent to browser code through public endpoints.

Do not query Events with a session token in browser code. Session tokens belong to dashboard/server workflows and expire.

### 5.6 Past events and the archive

The archive must show only shows that have actually ended.

Hard guard:

```js
const isAired = (event, now = new Date()) =>
  new Date(event.endAt).getTime() < now.getTime();
```

Do not include a track merely because it is published or exists in the Track Library. A prerecorded track may exist before it airs. A live broadcast recording may appear once the broadcast ends.

To retrieve all past events:

1. Define a lower bound. Use `FIRST_SHOW_DATE` when available.
2. Walk backward in overlapping 45-day windows.
3. Extend each window from 45 days to a few hours or exact timestamp bounds.
4. Defer/limit calls to avoid the 50 requests/minute events limit.
5. Use at least a small delay between server calls in a loop.
6. Deduplicate standalone recurrence occurrences and changed weeks by `id + startAt + endAt` (the §4.3 key).
7. Filter `endAt < now`.
8. Cache the result for several minutes in Netlify.

The Events API filters by start, not by overlap. If a show started before a queried window and ended inside it, it may not be returned. Overlap the requested past windows or start a window before the earliest show you need.

Do not rely on `status === "completed"` as the only aired check. Use `endAt < now`.

---

## 6. Tracks API

Tracks are station Library content: live broadcast recordings and uploaded mixes.

### 6.1 Track object

```json
{
  "id": 4821,
  "title": "Tuesday Sessions 07.07.mp3",
  "description": "Two hours of records.",
  "host": "DJ Name",
  "tags": ["ambient", "late"],
  "url": "https://example.com",
  "image": "https://cdn.evenings.co/images/1751918400000.jpg",
  "location": "https://cdn.evenings.co/tracks/1751918400000.mp3",
  "filename": "1751918400000.mp3",
  "duration": 7214,
  "filetype": "audio/mpeg",
  "stationId": 112,
  "published": true,
  "publishedAt": "2026-07-08T09:12:44.000Z",
  "createdAt": "2026-07-07T22:03:10.000Z",
  "updatedAt": "2026-07-08T09:12:44.000Z",
  "listens": 38
}
```

Notable fields:

| Field | Development use |
|---|---|
| `id` | Numeric track ID |
| `title` | Match and display |
| `description` | Display |
| `host` | Host grouping and exact host matching |
| `tags` | Tag filtering and archive match fallback |
| `url` | Listener link; may be null or have no protocol |
| `image` | Cover art; may be null |
| `location` | Uploaded file URL; do not expose it unnecessarily |
| `duration` | Seconds, not milliseconds; `0` means unknown |
| `listens` | Listener/play count |
| `published` | Published to Explore; not "currently on air" |
| `publishedAt`, `createdAt`, `updatedAt` | UTC timestamps |

The live broadcast recording appears after the broadcast ends. A scheduled live recording inherits the show title, cover, tags, and description. The first recording made during the slot takes the show details; a second recording gets broadcast details.

Prerecorded shows are prefilled from the track title, description, and cover, but those event fields can be changed. The event and track may therefore drift.

### 6.2 List tracks and pagination

```text
GET /tracks?page=0&limit=100&tags=ambient,late
```

Parameters:

- `page`: zero-based, defaults to `0`.
- `limit`: tracks per page, defaults to `100`.
- `tags`: comma-separated; returns tracks matching any listed tag.

Response headers:

- `x-page`
- `x-page-size`
- `x-total`

The documented maximum page size is not fixed in the official reference. Do not assume 100 is the maximum or a safe batch size. Read `x-page-size` and use tested page sizes.

For server-side pagination:

1. Start at page `0`.
2. Read the JSON array.
3. Read `x-total`.
4. Increment pages until `page * effectivePageSize >= total`.
5. Stop if `effectivePageSize` is `0` or a page repeats.
6. Add a short delay between API pages.
7. Cache and never silently truncate.

Example:

```js
const first = await fetch(
  "https://api.evenings.co/v1/tracks?page=0&limit=100",
  { headers: { Authorization: `Bearer ${process.env.EVENINGS_API_KEY}` } }
);

const total = Number(first.headers.get("x-total") || 0);
const pageSize = Number(first.headers.get("x-page-size") || 100);
```

### 6.3 Publishing is not the archive aired guard

`published` means visible on Evenings Explore. It does not mean the track has aired as part of a scheduled show. Always On uses published and unpublished tracks, subject to tags.

The archive should use the events list to prove that a show aired. Tracks only enrich aired events or appear in "All mixes" according to the selected published-track policy.

Track matching is not guaranteed:

- Match live-slot recordings by exact/normalized title.
- Use host plus date proximity.
- Use tags as a fallback.
- A prerecord event can have changed title, description, host, or cover from its source track.
- Unmatched tracks remain "All mixes" only if they satisfy the site publishing policy.

Duration display:

```js
const formatDuration = (seconds) => {
  if (!seconds) return "Duration unknown";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
};
```

### 6.4 Track write operations

The server may use these authenticated operations, but new website code must not expose write access:

| Operation | Method | Path |
|---|---|---|
| Upload | `POST` | `/tracks` |
| Get | `GET` | `/tracks/:id` |
| Update | `PATCH` | `/tracks/:id` |
| Add image | `POST` | `/tracks/:id/images` |
| Delete image | `DELETE` | `/tracks/:id/images` |
| Delete track | `DELETE` | `/tracks/:id` |

Publish/unpublish currently require a session token, not an API key:

| Operation | Method | Path |
|---|---|---|
| Publish | `POST` | `/tracks/:id/publish` |
| Unpublish | `DELETE` | `/tracks/:id/publish` |

Update track:

- Optional fields: `title`, `description`, `host`, `tags`, `url`.
- `title` cannot be empty.
- `tags` replaces the entire array.
- `url` is prefixed with `https://` if it has no protocol.
- Sending `published` is accepted but ignored.
- Unknown fields return `400`.

The image limit is 20 MB; audio upload limit is 12 GB. Accepted audio types are MP3, WAV, AIFF/AIF, M4A, FLAC, WebM, and Ogg. Accepted image types are JPG/JPEG, PNG, GIF, and WebP.

---

## 7. Streams API and the live player

### 7.1 Get stream

```text
GET /streams/koska-radio/public
```

Return:

```json
{
  "id": "k9Xp2mQr",
  "name": "Tuesday Sessions",
  "host": "DJ Name",
  "url": "https://example.com",
  "description": "Weekly vibes",
  "image": "https://cdn.evenings.co/img/abc.jpg",
  "streamUrl": "https://media.evenings.co/s/k9Xp2mQr",
  "online": true,
  "listeners": 12
}
```

Important details:

- `streamUrl` is a 160 kbps MP3 stream.
- `online` means live broadcast, scheduled prerecorded/live show, or Always On is playing.
- `listeners` may lag up to about 30 seconds.
- When offline, text fields can remain stale; gate display text and player state with `online === true`.
- The stream URL's channel ID is `id`.
- `url` is the listener link; during Always On it comes from the track, otherwise from the station's live broadcast details, even during a scheduled show.
- Responses are cached publicly for 10 seconds and the server may cache for up to 30 seconds.

### 7.2 What's on air

The API details come from:

| State | Details source |
|---|---|
| Scheduled show or live broadcast during it | The show |
| Always On | The currently selected track |
| Unscheduled live broadcast | Broadcast details plus station photo |
| Offline | The unscheduled-live fallback with `online: false` |

The shared audio output is one station stream. A new listener joins at the current live position, not at the beginning of a track.

### 7.3 Get stream status and listener count

Light status:

```text
GET /streams/:channelId/status
```

Returns `{ "online": true, "listeners": 12 }`. An unknown channel ID returns `{ "online": false, "listeners": 0 }`, not `404`.

Authenticated listener count:

```text
GET /streams/koska-radio/listeners
Authorization: Bearer <EVENINGS_API_KEY>
```

Koska does not need this endpoint because public stream info already includes `listeners`.

### 7.4 Player implementation requirements

Use one shared now-playing provider for the SPA.

- Poll every 15 seconds.
- Pause polling while the tab is hidden.
- Fetch once immediately and resume when visible.
- Clean up intervals and abort requests.
- Check `online` before enabling or reconnecting the player.
- Use the API's `streamUrl`, never a hardcoded media URL.
- Set `<audio>.src` only when `streamUrl` changes.
- Do not reset `src` on every poll; doing so restarts and cuts playback.
- For live radio, stop/disconnect instead of pause.
- On stop, clear/remove `src`, call `load()` if appropriate, and reset UI state.
- Playback starts inside a user gesture.
- On `ended` or `error` while playing, wait a few seconds, check `online`, and reconnect; wait longer each time and give up after a few tries (Koska decision, 2026-12-30; the evenings example player just stops).
- Do not repeatedly retry immediately if the stream is offline.
- Preserve existing PlayButton behavior while migrating state.

Correct stop pattern:

```js
audio.pause();
audio.removeAttribute("src");
audio.load();
```

For a new play:

```js
if (audio.src !== streamUrl) {
  audio.src = streamUrl;
}
await audio.play();
```

Recreating or setting the same `<audio>.src` cuts the live point; status updates must not touch it.

### 7.5 Overlap behavior

Only one source wins when live and scheduled content overlap:

- Live broadcast or scheduled prerecorded show takes priority over Always On.
- If a live broadcast and scheduled show overlap, the station dashboard setting decides:
  - `Newest wins`: whichever starts last wins.
  - `Scheduled wins`: the scheduled show wins and live software is delayed.
  - `Live wins`: live broadcasting wins and a scheduled show waits or ends if its slot has passed.
- The setting applies at the next show start.
- Always On resumes only when no live/scheduled source is playing.

The public API may briefly lag behind an overlap handoff; UI highlights should tolerate `scheduled` and `running` inconsistencies.

---

## 8. SMS signup embed

The iframe version is safest for a CRA SPA because it avoids script reinitialization problems:

```html
<iframe
  src="https://evenings.fm/embed/koska-radio/sms"
  title="Subscribe via SMS"
  width="100%"
  height="190"
  style="border:0; max-width:420px; display:block"
  loading="lazy"
></iframe>
```

Script embed:

```html
<div data-evenings-sms="koska-radio"></div>
<script async src="https://evenings.fm/embed/sms.js"></script>
```

Both the script and iframe can be customized. Invalid values fall back to defaults. The script may pick up every `data-evenings-sms` element on a page.

For new pages, use `data-theme="light"` unless the embedding section is dark. "Powered by Evenings.fm" cannot be hidden.

Station subscribers:

- Sign up with phone verification.
- Receive a station-going-live text at most once per day.
- Do not receive Always On start texts.
- Reply `S` to unsubscribe.
- Subscribers are separate from event RSVPs.

Event RSVPs:

- Require a name and phone number plus a 6-digit confirmation.
- Confirm immediately.
- Get a reminder 15 minutes before start; no reminder for RSVPs made in the final 15 minutes.
- For repeating shows, reminders currently only go to the series' first date.
- A public show exposes `attendeeCount` through Get event.

Do not send or store listener phone numbers in this repository or the website.

---

## 9. Netlify integration patterns

Keep API calls in Netlify Functions only when authentication or pagination is needed.

Recommended functions:

| Function | Input | Behavior |
|---|---|---|
| `getTracks` | `page`, `limit`, `tags` | Paginate and cache Tracks responses |
| `getPastEvents` | optional lower bound | Walk 45-day windows, return aired events |
| `getContent` | none | Serve the local content store |

The public schedule and stream status can be fetched directly in the browser.

Function response conventions:

- Return a JSON body.
- Set explicit CDN cache headers.
- Do not allow a silent truncated track/event list.
- Preserve upstream `429`/`Retry-After` behavior or return `502` for an evenings-side failure.
- Read `error` and never return a raw key-bearing upstream object.

Suggested cache durations:

- Public stream data: follow the API's 10-second cache; SPA polling 15 seconds.
- Schedule: several minutes, but shorter around a show start/end.
- Tracks and past events: several minutes.

Never expose `EVENINGS_API_KEY`, `REACT_APP_API_KEY`, or `location` as browser-visible response fields unless intentionally required.

---

## 10. Implementation checklist

Before merging an Events API integration:

- [ ] Uses `https://api.evenings.co/v1/stations/koska-radio/events`.
- [ ] Uses full ISO UTC timestamps for query windows.
- [ ] Keeps each date range within 45 days.
- [ ] Adds an overlap window for running shows.
- [ ] Filters by `endAt > now` for upcoming schedule.
- [ ] Filters by `endAt < now` for archive/archive-only results.
- [ ] Groups display dates by `Europe/Brussels`.
- [ ] Keys recurring occurrences by `id + startAt + endAt`.
- [ ] Handles standalone changed weeks and deleted weeks.
- [ ] Handles title/host/description/image null or empty values.
- [ ] Links public events to `url`.
- [ ] Does not expose private events or session tokens.
- [ ] Uses `error` for API failures.
- [ ] Honors `Retry-After` on `429`.
- [ ] Uses no real-network tests.

Before merging a Tracks integration:

- [ ] Reads pagination headers.
- [ ] Detects and stops repeated pages.
- [ ] Formats duration as seconds, not milliseconds.
- [ ] Treats `0` duration as unknown.
- [ ] Handles null `url` and `image`.
- [ ] Keeps API key server-side.
- [ ] Never calls publish/unpublish with an API key.
- [ ] Does not use `published` as proof of airing.

Before merging a player integration:

- [ ] Uses public stream `streamUrl`.
- [ ] Polls no more often than every 10-15 seconds.
- [ ] Pauses polling in hidden tabs.
- [ ] Only changes `<audio>.src` when the URL changes.
- [ ] Stops/disconnects instead of simply pausing.
- [ ] Handles offline/error state without endless loading.
- [ ] Contains no hardcoded stream URL.
- [ ] Shows listeners from public stream data.
