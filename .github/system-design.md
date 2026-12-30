# Koska Radio — Site Architecture

**Status:** Agreed direction, pre-implementation
**Last updated:** 2026-11-14 (API corrections from `.github/evenings_API_docs.md`, 2026-12-28)
**Scope:** koskaradio.net (this repository), deployed on Netlify

This document records the decisions made so far on making the site dynamic and easy to manage. It describes *what* we are building and *why*. Implementation details (code, component APIs) follow once this is agreed.

---

## 1. Principles

1. **No content in git.** The repository holds code only. Media, show data and copy live in managed services.
2. **evenings.fm is the source of truth for shows.** The team already schedules, uploads and describes shows there. The site reads that data instead of duplicating it.
3. **Free tiers only.** Every service used must have a free plan that covers our usage.
4. **Content changes should not need a redeploy.** Editing a description or swapping a video must not require a commit or a Netlify build.
5. **Don't break what works.** The live stream, player and current archive grid keep working throughout the migration.

---

## 2. Current state (as of 2026-11-14)

| Area | Today | Problem |
|---|---|---|
| Media | ~32 MB of videos/images in `public/videos` and `src/images` | Bloats the repo; every media change is a deploy |
| Build output | `build/` (~38 MB) committed | Netlify builds it anyway — dead weight |
| Schedule | Hand-written in `src/scheduleData.js`, shown on `/Gallery` | Manual, goes stale, needs a deploy per edit |
| Collective feature | SYSTM text hardcoded in `ArtistInfo.jsx` | Same |
| Now playing | `ArtistImage`, `Setlist` (every 15s) and `KoskaRadioMarquee` (every 30s) each poll the Streams API separately; `PlayButton` hardcodes the stream URL | Duplicate requests, inconsistent state, brittle |
| Archive | `getTracks` function → Tracks API, first page only | Silently drops mixes beyond 100; no caching; no descriptions/hosts shown |

---

## 3. Target architecture

```mermaid
flowchart LR
    subgraph Editors
        EV[evenings.fm dashboard<br/>shows, mixes, descriptions]
        GD[Google Drive<br/>media master archive]
        CS[Content store<br/>showcases, artist links, copy]
    end

    GD -- import / sync --> CL[Cloudinary<br/>images & video CDN]

    subgraph Netlify
        FN[Functions<br/>getTracks · getPastEvents · getContent<br/>cached]
        SITE[React SPA<br/>koskaradio.net]
    end

    EV -- Streams / Events API<br/>public --> SITE
    EV -- Tracks API / past Events<br/>API key, server-side --> FN
    CS --> FN
    FN --> SITE
    CL -- media URLs --> SITE
```

### Responsibilities

| Service | Owns | Why |
|---|---|---|
| **evenings.fm** | Live stream, schedule (events), mixes (tracks), show descriptions, hosts, cover art, listener counts, SMS subscribers | Already the team's daily tool; its API exposes all of this |
| **Cloudinary** (free plan) | Site visuals and video: hero video, backgrounds, showcase imagery | CDN delivery, automatic compression, upload UI, no deploy needed. Fed from a dedicated `Website/` folder in Google Drive |
| **Content store** | What evenings.fm has no field for: showcase definitions, artist social links, collective copy, site settings | Small, structured data. Starts as a single JSON document (see §5) |
| **Netlify** | Hosting the SPA, serverless functions that hold the API key and cache responses | Existing setup |

### Free-tier budget notes

- **Cloudinary:** 25 credits/month (≈1 GB storage, bandwidth or 1,000 transforms per credit). Max 10 MB per image, 100 MB per video (40 MB for transformed video). Overage leads to warnings, then the account is disabled, never billed. Only the `Website/` subset of Drive is uploaded.
- **Netlify:** if the account is on the credit model (created after 2025-09-04), production deploys cost credits and overage pauses the whole site. Moving content out of git and caching functions both reduce usage. *Action: confirm which plan model the account is on.*
- **evenings.fm API:** 100 requests/min per IP (50/min for events and stream status). Browser calls count against each visitor's IP. Calls from our functions share one IP, so they must be cached.

---

## 4. Feature decisions (in priority order)

### 4.1 Schedule tab (replaces Gallery) — Priority 1

- Route `/Gallery` is renamed to **`/Schedule`**. `/Gallery` redirects to `/Schedule` so old links keep working.
- Data comes from the **Events API**: `GET /v1/stations/koska-radio/events?startDate=<now−6h>&endDate=<start+45d>`, with **full ISO UTC timestamps**. A bare date is read as a UTC day, not a Brussels day. It's public and needs no key, so it can be called from the browser. The API caps one request at a 45-day window and filters by **start** time, so the window starts 6 h back to include shows already on air.
- Only events whose `endAt` is in the future are shown, ordered by `startAt`. Every occurrence of a recurring show is its own row. Occurrences share `id`, so rows are keyed by `id + startAt + endAt`.
- Extra evenings data shown per show:
  - the event `image`, when present.
- A **week overview** above the list shows the next 7 days with their show names, from the same data. It links to the same week on evenings (`evenings.fm/koska-radio/schedule?week=<today>`).
- Field mapping:

| `ScheduleItem` prop | Source |
|---|---|
| `time` | `startAt`–`endAt`, formatted in Europe/Brussels with a date header per day |
| `title` | event `title` |
| `artist` | event `host`, else the name after " w/ " in the title |
| `description` | event `description` |
| `genres` | Not available on events. Taken from the matching track's tags, otherwise hidden |
| `links` | The artist link from the matching track. No RSVP link (owner decision, 2026-12-30: these are scheduled shows, not events) |

- Empty state: "Nothing scheduled — tune in to Always On" with the player.
- `scheduleData.js` is deleted once the new tab is live.

**Dependency:** shows must be scheduled in the evenings.fm Calendar and set to **Public** to appear. Private shows are not returned by the public endpoint.

### 4.2 Archive tab: past mixes, showcases and hosts — Priority 2

> **Replaced 2026-12-30** by "Step 4" in the implementation plan: a show appears once it's published in evenings and its slot is over, and the page is a row of artists/collectives with their showcases, above a grid of all past shows.

The Archive becomes the home of everything that has **already aired**, grouped by showcase and host.

**Showcases.** Our programming is organised into showcases (e.g. the most recent, by SYSTM). A showcase page groups all shows that belonged to it, together with the collective's description, links and imagery. This also replaces the hardcoded SYSTM block in `ArtistInfo.jsx`.

**How shows are assigned to a showcase.** Events have no tags field, and nothing links an event to a track. A showcase is therefore defined in the content store by **date range** (plus optional extra event IDs and, for legacy shows that exist only as tracks, extra track IDs). Every past event, and every legacy track created inside that window, belongs to the showcase. This needs no tagging discipline from editors: create the showcase once, schedule shows as usual.

**Archive only shows what has actually aired.** This is a hard requirement: scheduled-but-not-yet-played shows must never appear. Prerecorded shows are scheduled from tracks already in the evenings Library, so a track can exist, and may be published, before it airs. The rule is:

- **Hybrid cutoff (decided 2026-12-28 after Phase 0).** Almost no past shows exist as public events; the 2025 mixes exist only as tracks. So `ARCHIVE_CUTOFF = 2026-12-28`, the first public event, splits the rule:
  - **Before the cutoff (legacy):** a published track counts as aired.
  - **From the cutoff on:** the source of truth is the Events API. An event appears once `endAt < now`.
    Tracks only appear through an aired event they match: image URL first, then normalised title, then description.
    One track can enrich several events (rebroadcasts).
- From the cutoff on, a published track with no aired event stays hidden. This protects prerecords scheduled from already-uploaded tracks.
- **Hosts:** evenings `host` is empty in practice. The host is the `host` field when set, otherwise the text after `" w/ "` in the title.
- **All mixes cards** link to the evenings track page (`https://evenings.fm/koska-radio/tracks/<id>`). The track's own `url` is often an artist's Instagram, so it's shown as an artist link.

So a show "automatically gets posted to the archive" the moment its slot ends, with no manual step.

**Host pages.** Events and tracks are grouped by `host`, so each resident or guest gets a view of their past shows and mixes. Social links come from the content store.

**Archive page structure:**
1. Showcases (newest first), each expandable or linking to its own page `/Archive/<showcase-slug>`
2. Hosts
3. All mixes: the current grid, unchanged, now with description, host and tag filters

**Backend changes (Netlify functions):**
- `getTracks`: page through all tracks using the `x-total` header (fixes the 100-track cut-off), and add a CDN cache of a few minutes.
- `getPastEvents` (new): walk back in overlapping 45-day windows from now to the station's first show, return events with `endAt < now`, deduplicated by `id + startAt + endAt`, cached for several minutes.
  The events endpoints allow 50 req/min and all functions share one IP, so calls are ≥ 1.3 s apart. About 7 windows fit in one 10 s function call. A longer history needs closed windows persisted in Netlify Blobs.

**Not breaking existing behaviour:** the "All mixes" grid and its track links keep their current markup and URLs. New sections are added above it.

### 4.3 Unified now-playing layer — Priority 3

- One `NowPlayingProvider` (React context) polls `GET /v1/streams/koska-radio/public` every 15 s. The API caches for ~10 s, so polling faster gains nothing. Polling pauses while the tab is hidden.
- It exposes `{ online, name, host, description, image, streamUrl, listeners }`.
- Consumers:
  - `ArtistImage`: cover, linking to the stream `url` when online;
  - `Setlist`: description, shown only when online, since offline text is stale;
  - `KoskaRadioMarquee`: `name` and `host`;
  - `PlayButton`: uses `streamUrl` instead of the hardcoded URL, and handles `online: false`, since the stream URL returns 404 when nothing is on air.
- `PlayButton` follows the evenings player rules:
  - set `src` only when `streamUrl` changes;
  - stop (disconnect) instead of pausing, so every play rejoins live;
  - when the stream drops, retry after a few seconds, waiting longer each time, then give up (decision, 2026-12-30).
- New: a live **"N listening"** badge from `listeners`.
- The Schedule tab can highlight the event currently on air when `online` is true and now is between `startAt` and `endAt`.

This cuts stream polling from three independent loops to one.

### 4.4 SMS signup on the Home page — Priority 4

- Embed evenings.fm's SMS signup form as a central component on Home. The recommendation (owner decision D6) follows the evenings guide:
  - use the **iframe** embed (`https://evenings.fm/embed/koska-radio/sms`), which avoids script re-initialisation problems in a single-page app;
  - use the `light` theme, since the site is light, with colours matched to the site.

  The script embed (`data-evenings-sms` + `sms.js`) is the alternative. Heading, description and button text are customisable.
- Subscribers get a text when the station goes live (at most one per day) and can reply **S** to stop. The "Powered by Evenings.fm" line can't be removed.

**Caveat on "eventually a mailing list":** this is an SMS list owned by evenings.fm. The docs mention no export or API access to subscribers, only a count. It can't be turned into an email list later. If an email list is the goal, it should be a separate component (e.g. a free newsletter tool) placed alongside the SMS form. That decision is deferred; the component slot on Home is designed to hold either or both.

---

## 5. Content store

Holds only what evenings.fm cannot:

```text
showcases[]   slug, name, collective, startDate, endDate, extraEventIds[], extraTrackIds[],
              description, heroMedia (Cloudinary ID), links{}
artists[]     host (matches the resolved host: evenings `host`, else the name after " w/ " in the title), displayName,
              genres[], links{soundcloud, instagram, bandcamp, website}
site          marquee text, home hero video (Cloudinary ID), footer links,
              sms{heading, description, button} (optional SMS embed text)
```

**Decision:** start with a single JSON document stored outside git (Cloudinary raw file or Netlify Blobs), read through a cached `getContent` function. This is a deliberately small step. If editing JSON becomes a chore for the team, migrate the same schema to **Sanity** (free plan, with an official Cloudinary plugin) without changing the frontend contract.

**Key convention:** `artists[].host` must exactly match the host name used in evenings.fm. This is the join key for links and genres.

---

## 6. Media pipeline

- Google Drive remains the master archive.
- A dedicated `Website/` folder holds only what the site uses. It's imported into Cloudinary manually at first, or automated later (Zapier "New File in Folder", or our own sync job that also handles replacements and deletions).
- The site references media by Cloudinary public ID / tag, never by repo path.
- Existing assets in `public/videos` and `src/images` are migrated, then removed from the repo. Large items are re-encoded on the way (the 24 MB homepage video gets compressed).

---

## 7. Routes

| Route | Content | Data |
|---|---|---|
| `/` | Hero video, now playing, setlist, SMS signup | Streams, Cloudinary, content store |
| `/Schedule` | Upcoming shows | Events (future) + content store |
| `/Gallery` | Redirect → `/Schedule` | — |
| `/Archive` | Showcases, hosts, all mixes | Past events, Tracks, content store |
| `/Archive/:showcase` | Single showcase | Same |

---

## 8. Housekeeping (independent of features)

- Add `build/` to `.gitignore` and remove it from the repo.
- Remove `.DS_Store` files and add them to `.gitignore`.
- Keep `CLAUDE.md` (the single agent/developer guide) in sync with the new routes and data flow.

---

## 9. Open questions and things to verify

| # | Question | Why it matters |
|---|---|---|
| 1 | Are all shows scheduled as **Public** events in the evenings Calendar? | The Schedule tab and archive "aired" rule depend on it |
| 2 | What does the Events API return for past prerecorded shows? Verify against real data | Confirms the archive gating rule before building on it |
| 3 | How reliable is title/host matching between events and their tracks? | Determines whether we need a naming or tag convention for tracks |
| 4 | When did the first Koska show air? | Lower bound for `getPastEvents` |
| 5 | Is the Netlify account on the legacy or credit-based free plan? | Determines how strict function caching and deploy frequency must be |
| 6 | Is an email list wanted alongside SMS? | See §4.4 |

---

## 10. References

- evenings.fm docs: [API quickstart](https://evenings.fm/docs/getting-started) · [Streams API](https://evenings.fm/docs/streams-api-documentation) · [Events API](https://evenings.fm/docs/events-api-documentation) · [Tracks API](https://evenings.fm/docs/tracks-api-documentation) · [SMS embed](https://evenings.fm/docs/how-to-embed-the-sms-signup-form) · [Event pages & RSVPs](https://evenings.fm/docs/event-pages-rsvps-and-text-blasts) · [Prerecorded shows](https://evenings.fm/docs/how-to-schedule-a-prerecorded-livestream)
- [Cloudinary plan limits](https://cloudinary.com/documentation/pricing)
- [Sanity pricing](https://www.sanity.io/pricing)