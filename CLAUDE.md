# CLAUDE.md — Koska Radio (koskaradio.net)

Guidance for Claude Code (and other coding agents) working in this repository.
Last verified against the code on **2026-12-30** (Steps 1, 2 and 3 are live; Step 4 is built). The evenings.fm
API reference lives in `.github/evenings_API_docs.md` (verified against the official docs 2026-12-28).

---

## Checkpoint (2026-12-30): start here when resuming

Update or replace this section at the end of each working session.

**Live on koskaradio.net** (PRs #7, #9 and #10, all merged into `NewPages`):
- **Player (Step 1):** one shared player, reconnecting, "Off air" state, ON AIR marker.
- **Content (Step 2):** graphics and showcase text come from `koska-content.json` in Cloudinary. An edit shows up within about 5 minutes, without a deploy. The owner's working copy is in `~/Documents/koska-content/`.
- **SMS signup (Step 3):** evenings' form in the footer, so on Home and Archive.
- **Schedule:** week overview with show names, link to the same week on evenings, keyboard access, refresh every 5 minutes.
- **Cleanup:** one job per component with its own stylesheet (map in §2), logic without React in `src/lib/`, `getTracks` simplified.

**Step 4, Archive and showcases: finished on branch `step-4-archive`, live once its pull request into `NewPages` is merged.** `/Archive` has a panel per artist or collective, listing its showcases, above all past shows; `/Archive/<slug>` is one collective with the shows of each showcase. The rules are in "Step 4" at the top of the implementation plan. Without `collectives` in `koska-content.json`, the Archive shows only the past shows. SYSTM with showcase 01 is in the live content file since 2026-12-30.

**[HUMAN] to finish Step 4**
- Showcase 02 is Friday 1 January 2027, 16:00–21:37 Brussels time, 7 shows back to back (final schedule, checked 2026-12-30). Add `{ "from": "2027-01-01" }` after showcase 01 in `koska-content.json`. It stays hidden until one of its mixes has aired and is published.
- After the broadcast, publish the 7 mixes in evenings. They're all unpublished now, and the Archive only shows published ones.
- Optional: the two SYSTM videos (`public/videos/`) in Cloudinary, for `videos` on SYSTM's page. Compress `DoomscrollShort.mp4` (24.9 MB) to under 10 MB first. Then delete `public/videos/` and its header rule in `netlify.toml`.

**Not confirmed yet**
- **[HUMAN]** SMS signup with a real phone number: does the "enter the code" step fit the 190 px form (`SmsSignup.css`)?
- **[HUMAN]** Safari and real phones: the water effect while scrolling, and playback with the screen locked. The player hasn't been tested with a real broadcast yet; Friday 1 January is the first chance.
- **[HUMAN]** Do scheduled shows really start by themselves? On 2026-12-30 a show was scheduled for 17:28 and evenings called it `running`, but at 17:31 the stream was still offline (404). Cause unknown. Test with a short show before Friday; evenings support: contact@evenings.email.

**Good to know**
- **Tests are not in git** (owner decision). They're in `src/tests/` on the owner's Mac only: 158, all passing. Recommended to the owner: put them back in git for contributors.
- **Netlify fails the build on any lint warning.** Check with `CI=true npm run build`.
- **PRs go into `NewPages`.** GitHub suggests `main` by default, which is how PR #8 got merged there (harmless).
- `formatDuration` in `lib/time.js` isn't used yet: the Archive cards show no duration.
- evenings' signup form logs a React error #418 from inside its iframe. It's harmless and not ours.
- `netlify dev` can show an old local build, because `bundle.js` gets a one-year cache. Hard-refresh with Cmd+Shift+R.
- `.vscode/` and `deno.lock` are untracked; leave them alone.

---

## 0. Read this first

**What this is:** the website for Koska Radio, an online radio station hosted on **evenings.fm**.
It's a Create React App SPA on **Netlify**, with one Netlify Function that proxies the
authenticated evenings.fm Tracks API.

**Where we are:** the production site is described in §3. We are partway through a phased rebuild
toward the target architecture. **For what to do next, read "Where we are and what's next" at the top of the
implementation plan.** These are the only project docs:

| Document | Role | Status |
|---|---|---|
| `CLAUDE.md` (this file) | **Single guide** to the current code, rules, evenings essentials and known issues | Current |
| `.github/evenings_API_docs.md` | **Canonical evenings.fm API reference** for this project (endpoints, fields, rate limits, player and schedule patterns) | Verified 2026-12-28 |
| `.github/system-design.md` | **Target architecture.** What we're building and why | Agreed, pre-implementation (2026-11-14; API corrections 2026-12-28) |
| `.github/koska-implementation-plan.md` | **Execution plan.** Phases 0–10, each a self-contained brief with acceptance criteria | Steps 1–3 done and live (phases 0–4, 8, 9 and most of 10); Step 4 is next (5, 6, 7) |
| `.github/content-guide.md` | **For site editors:** how to change graphics and Home text through `koska-content.json` | Current |

`.github/copilot-instructions.md` is only a pointer to this file; don't add guidance there.
If these docs disagree, **stop and ask**. Don't pick one silently. For anything about the evenings
API, the API guide wins over the plan and the architecture doc; if the guide and the *official* docs
disagree, stop and report. §8 lists the known open questions.

### Golden rules

1. **One phase at a time.** Only do the phase you were asked to do. Note out-of-scope problems in your report; don't fix them.
2. **`NewPages` auto-deploys to production.** Never push to `NewPages` (or `main`) unless explicitly told to. Work on a phase branch off `NewPages` (e.g. `phase-4-schedule`) and verify on a Netlify deploy preview.
3. **No secrets, media or content in git.** No API keys, no `.env`, no new images/videos, no show data or copy. Content lives in evenings.fm, the content store, or Cloudinary.
4. **Don't break what works.** The live stream, the PlayButton, and the Archive "All mixes" grid must work after every commit. Keep existing CSS class names and markup unless the phase says otherwise.
5. **No new npm dependencies** unless the phase allows it (Phase 3 allows `@netlify/blobs`). Prefer `fetch` and `Intl`.
6. **Respect evenings.fm rate limits** (§5). Never call the API in a loop without a delay. Never hammer it from tests: all tests mock network.
7. **The API key never reaches the browser.** Only Netlify Functions read it. Never reference a key-bearing env var from `src/` (CRA inlines every `REACT_APP_*` var referenced in `src/` into the public bundle).
8. **Before finishing:** `CI=true npm run build` and, if you have `src/tests/`, `npm test -- --watchAll=false` must pass, and you end with a report (changed files, verification, acceptance criteria pass/fail, open issues, outstanding `[HUMAN]` steps).
9. **Steps marked `[HUMAN]` are not yours.** That covers dashboards, accounts, uploads, real phone numbers and env vars in Netlify. If one blocks you, stop and report.

---

## 1. Commands

```bash
npm install                      # install deps
npm start                        # CRA dev server, http://localhost:3000 (functions NOT available)
netlify dev                      # app + functions, http://localhost:8888 (reads .env)
npm test -- --watchAll=false     # Jest + React Testing Library, single run
npm test -- --coverage --watchAll=false
npm run build                    # production build to build/
CI=true npm run build            # the same as on Netlify: a lint warning fails the build
npm run format                   # prettier --write .
```

- `/.netlify/functions/*` only exists under `netlify dev` or on Netlify. Under `npm start`, the Archive page fails to load tracks. That's expected.
- Netlify CLI is installed globally (`netlify-cli` 23.x). Local Node is v25. Netlify's build Node version is **not pinned** (no `.nvmrc` / `NODE_VERSION`).
- Deployment is Netlify only.
- `build/` is gitignored (since Phase 1). `BUILD_PATH=<scratch dir> npm run build` still keeps a check build out of the working tree.
- **Tests are not in git.** They live in `src/tests/` on the owner's Mac (ignored; Create React App only finds tests inside `src/`).
  `npm test` passes without them. When the folder is there, run it before finishing and update the tests with the code. Each run prints a
  harmless `ReactDOMTestUtils.act is deprecated` warning.
- **Jest setup (in place since Phase 1).** CRA 5 ships **Jest 27**, which ignores `package.json` `exports` maps.
  1. **react-router 7** can't be resolved, so `package.json` `jest.moduleNameMapper` maps `react-router-dom`,
     `react-router/dom` and `react-router` to their `dist` files. If a react-router upgrade moves those
     files, update the paths.
  2. **react-router 7 needs `TextEncoder`**, which jsdom lacks. It's polyfilled in `src/setupTests.js`, which runs
     before every test file. A polyfill inside a test file would run too late, because imports are hoisted.
  3. **axios** is only used by the `getTracks` function, never in `src/` (use `fetchJson` there). A test of that function must mock it
     **with a factory**, because axios 1.x is ESM at its `main` entry: `jest.mock('axios', () => ({ get: jest.fn() }))`.

---

## 2. Repository map (current state)

```
.
├── CLAUDE.md                      # this file
├── .github/
│   ├── evenings_API_docs.md       # canonical evenings.fm API reference
│   ├── system-design.md           # target architecture
│   ├── koska-implementation-plan.md # phased plan
│   ├── content-guide.md           # for site editors: koska-content.json
│   └── copilot-instructions.md    # pointer to CLAUDE.md only
├── netlify.toml                   # build, functions dir, headers, SPA redirect
├── netlify/functions/getTracks.js # ONLY serverless function: Tracks API proxy
├── public/
│   ├── index.html                 # title "KOSKA"
│   ├── manifest.json, meow.ico
│   └── videos/                    # ~31 MB of mp4s (to move to Cloudinary, Phase 10)
├── src/
│   ├── index.js                   # starts the app
│   ├── App.jsx                    # providers, page background, routes
│   ├── Header.jsx                 # logo, page links, PlayButton, Marquee
│   ├── Marquee.jsx                # scrolling "what's on air"
│   ├── PlayButton.jsx             # play/stop button (header and Home), no audio of its own
│   ├── Home.jsx                   # the Home panel (HomePlayer + Showcase) and Footer
│   ├── HomePlayer.jsx             # cover + evenings link, player, listeners, tracklist
│   ├── Showcase.jsx               # showcase text and links (content file)
│   ├── Schedule.jsx               # upcoming shows from evenings
│   ├── WeekOverview.jsx           # next 7 days above the list, link to the same week on evenings
│   ├── ScheduleItem.jsx           # one expandable show (styles: Schedule.css)
│   ├── Archive.jsx                # row of collectives, then all past shows
│   ├── CollectivePage.jsx         # /Archive/<slug>: one collective and its shows per showcase
│   ├── ShowcaseList.jsx           # a collective's showcases as links (styles: Archive.css)
│   ├── ShowGrid.jsx               # the grid of show cards (both pages)
│   ├── useShows.js                # loads the Archive's shows
│   ├── Footer.jsx                 # "About Us" copy, image, SmsSignup
│   ├── SmsSignup.jsx              # evenings' SMS form (iframe)
│   ├── NowPlayingProvider.jsx     # the only stream poll (15s, paused while hidden), useNowPlaying()
│   ├── PlayerProvider.jsx         # the only <audio>, above the routes, usePlayer()
│   ├── ContentProvider.jsx        # loads koska-content.json once, useContent()
│   ├── index.css                  # page basics + the shared "water glass" look
│   ├── *.css                      # one stylesheet per component, same name
│   ├── lib/                       # logic without React
│   │   ├── http.js                # fetchJson, parseLink
│   │   ├── evenings.js            # evenings client (stream, events) + event/title/tag helpers
│   │   ├── tracks.js              # tracks via our getTracks function
│   │   ├── archive.js             # which mixes are in the Archive, their date and showcase
│   │   ├── content.js             # content file: address, field checks, fallbacks, image sizes
│   │   ├── player.js              # audio connection + reconnect logic
│   │   ├── schedule.js            # events + tracks -> Schedule rows
│   │   └── time.js                # Brussels-time and duration formatting
│   ├── setupTests.js              # test setup: jest-dom + TextEncoder polyfill
│   └── tests/                     # tests, NOT in git (see §1)
├── build/                         # local build output, gitignored
├── .env                           # local secrets, gitignored. NEVER read it out or commit it
└── .netlify/                      # local Netlify CLI state, gitignored
```

**Git:** remote `github.com/Koska-radio/koska_evenings`. Branches `NewPages` (deploy branch,
auto-publishes) and `main`. Other contributors push to GitHub too.

**Always run `git fetch` and branch from `origin/NewPages`.** On 2026-12-28 the local `NewPages`
turned out to be **12 commits behind GitHub**. The January 2026 Archive and logo changes had never been
pulled, so Phase 1 had to merge them in to clear PR conflicts.

Phases 2 and 4 (`EveningsClient`, `phase-4-schedule`) were merged into `NewPages` through PR #6 on 2026-12-29 and are live.
Netlify builds previews for pull requests only, not for pushed branches.

Phase 1 (`phase-1-housekeeping`) was merged into `NewPages` through PR #5. It committed:
- the 2026-11-15 cleanup;
- the docs;
- untracking of `build/` and `.DS_Store`;
- the test baseline;
- the `EVENINGS_API_*` fallback.

It also merged `origin/NewPages` and deleted the unused `Spline.jsx` and `ScheduleWidget.jsx`.

Decision D0 dropped the old uncommitted Archive edits (card-wide link, `published === true`, debug logs).
They're recoverable from `git stash` (`D0 (2026-12-28): …`). Don't re-apply them unless asked.
`.claude/` (Claude Code's local settings) is gitignored.

---

## 3. Current architecture (what's live)

### 3.1 Runtime data flow

```
Browser ──(no auth)──────────────► api.evenings.co/v1/streams/koska-radio/public/
   │   NowPlayingProvider: one poll every 15s, none while the tab is hidden
   │
   ├──(<audio>)──────────────────► the stream's `streamUrl`   (PlayerProvider, only while listening)
   │
   ├──► res.cloudinary.com/br85x1f8 …/koska-content.json   (ContentProvider, once per page load)
   │
   └──► /.netlify/functions/getTracks ──(Bearer key)──► api.evenings.co/v1/tracks/
          (limit 200, cached by Netlify for 5 min)
```

### 3.2 Routes (`src/App.jsx`)

| Route | Component | Data |
|---|---|---|
| `/` | `Home` → `HomePlayer`, `Showcase`, `Footer` | `useNowPlaying()`, `useContent()` |
| `/Schedule` | `Schedule` → `ScheduleItem` list | Events API, plus `getTracks` for genres and artist links |
| `/Gallery` | Redirects to `/Schedule` (client-side, and 301 in `netlify.toml`) | |
| `/Archive` | `Archive` → collectives, `ShowGrid`, `Footer` | `getTracks`, Events API, `useContent()` |
| `/Archive/:slug` | `CollectivePage` → `ShowcaseText`, `ShowcaseList`, `ShowGrid`, `Footer` | Same |

The navbar (all pages) contains: logo (from the content file, as a plain `img.koska-logo`, not a link), NavLinks Home/Schedule/Archive, `PlayButton`,
`Marquee`. The page background is a pastel image from Cloudinary, set through the content file. Route paths are
**case-sensitive and capitalised** (`/Schedule`, `/Archive`). `netlify.toml` has an SPA catch-all
(`/* → /index.html 200`), so hard reloads of client routes work.

### 3.3 Components

| Component | Behaviour | Notes / quirks |
|---|---|---|
| `PlayerProvider` + `lib/player.js` | One `<audio>` for the whole site. Sets `src` on play, disconnects fully on stop. On a drop: retries after 3, 6, 12 and 24 s, checking the stream status itself, then stops | A connection silent for 15 s counts as a drop. Retries reset only after 30 s of stable playback. A pause from media keys means stop |
| `NowPlayingProvider` | Polls the stream; `{online, name, host, description, image, streamUrl, listeners, loading, error, refresh}` | Text is emptied while off air (the API's is stale). Name and host are split per D9. A failed poll keeps the last values |
| `PlayButton` | ▶ / ■ / spinner; used in the header and in `HomePlayer`, always in the same state | Disabled while off air or before the first status arrives. No hardcoded URL fallback |
| `HomePlayer` | One panel: cover linking to `evenings.fm/koska-radio` ("Listen on Evenings ↗"), large button, show, host, listener count, scrollable `description`. "Off air" / "Reconnecting…" otherwise | At the top of the Home panel. Shows `offAirCover` from the content file when off air |
| `Marquee` | `name w/ host` repeated 3× in a CSS marquee, or "Koska Radio is off air" | Renders a "Loading…" div in the navbar |
| `Schedule` | Shows that haven't ended, grouped by Brussels day. Matches each event to its track (`findTrack`: same image, else same title) for genres and the artist link | Fetches the raw `getTracks` list because upcoming shows' tracks are unpublished. A track failure only hides genres and artist links. Live shows have no track. Marks the running show "ON AIR" while the station is online. Reloads the events every 5 min; a failed reload keeps the list |
| `WeekOverview` | The next 7 Brussels days with their show names (columns, or rows on phones). The days aren't clickable (owner, 2026-12-30) | Links to the same 7 days on evenings: `evenings.fm/koska-radio/schedule?week=<today>`. **Not `/calendar`**: that's the station's own dashboard and asks visitors to log in |
| `ScheduleItem` | Props `time, title, artist, description, image, genres, links{type:url}`; the header is a button that opens the details | Omits ` w/ …` without an artist. Link icons: soundcloud/instagram/spotify/website, default `→` |
| `Archive` | Row of collective cards (most recent first, only those with a show; scrolls sideways when full) with their `ShowcaseList`, then `ShowGrid` with all past shows | One card alone gets image and text side by side |
| `CollectivePage` | Image, text, links and showcase list, then a `ShowGrid` per showcase, then optional videos | Scrolls to `#showcase-01` itself once the shows are loaded (the router doesn't). Unknown slug: "We couldn't find this page" |
| `ShowGrid` | Cards: cover, air date (only if it had a slot), title, host, genres. The whole card links to the mix's evenings page (D10) | Also shows the loading, empty and error messages |
| `lib/archive.js` | `fetchShows` loads tracks and events, `buildShows` applies the Archive rule, `withShows` gives each collective's showcases their shows and drops empty ones | If events or tracks fail, the whole list fails: otherwise a mix that hasn't aired could show |
| `lib/tracks.js` | `fetchTracks` returns the function's raw list (Schedule and Archive), unpublished tracks included | Function returns whitelisted fields only |
| `ContentProvider` + `lib/content.js` | Fetches `koska-content.json` from Cloudinary once per page load: `background, logo, offAirCover, aboutImage, sms{heading,description,button}, showcase{title,text[],links[]}, collectives[]{slug,name,image,text[],links[],videos[],showcases[]{from,to,date}}` | Each field is checked separately and falls back to `DEFAULT_CONTENT` (Cloudinary URLs; no showcase, so a broken one is hidden). The version number in the address changes every 5 min, because Cloudinary's CDN caches for 30 days and ignores query strings. Wait for `loading` before showing content. After 4 s the built-in content is used |
| `SmsSignup` | In the footer, under the image, so on Home and Archive. Heading plus evenings' signup form in an iframe, styled through its URL parameters. Texts come from `sms{heading,description,button}` in the content file | `sms: null` hides it. The iframe can't grow with its content, so its height is fixed |
| `Showcase` | Showcase text and links from the content file, below the player in the Home panel | `showcase: null` hides it |
| `Footer` | Static "About Us" copy + `aboutImage` from the content file | |

### 3.4 Netlify

- `netlify.toml`: `command = "npm run build"`, `publish = "build"`, `functions = "netlify/functions"`.
  `SECRETS_SCAN_OMIT_KEYS = "REACT_APP_API_URL"` (intentional, see §8.2). Long-cache headers for
  `/static/*`, `/videos/*`, `/*.js`, `/*.css`, `/*.woff2`; `index.html` no-cache. SPA catch-all redirect.
- **`netlify/functions/getTracks.js`** is Lambda-style (`exports.handler`), uses `axios`.
  It reads `EVENINGS_API_KEY` and calls `GET https://api.evenings.co/v1/tracks` once. It returns a flat array with **only the `PUBLIC_FIELDS`** (no audio file URLs),
  or `502` with a JSON error on any upstream failure. It asks for 200 tracks and returns `502` if the station has more. Netlify's CDN caches a good answer for 5 minutes.
- Env vars must have the **Functions** scope in the Netlify UI. Vars in `netlify.toml` are not visible to functions.
- Open question (arch §9 Q5): legacy vs credit-based Netlify free plan. On the credit plan, every production deploy costs credits and overage **pauses the site**.

### 3.5 Styling

- Plain global CSS, one file per component, imported from the component. **There is no CSS
  scoping**, so class names collide across files. Grep before adding a class name.
- Visual language: light theme (greys `#333/#444/#666/#888`),
  monospace type (`"Space Mono"` declared but **never loaded**, so the browser's monospace font is used;
  `'Courier New'` for schedule details), "water glass" on the header, Home panel, collective page panel, Schedule list and footer (one shared rule in `index.css`: nearly clear, saturated backdrop, drifting light, still under `prefers-reduced-motion`),
  one hover effect for everything clickable (a slight fade, in `index.css`; don't add others per component).
- Breakpoints used everywhere: `1024px`, `768px`, `480px`. Check new UI at 375 px.
- `App.css` documents the z-index stack: navbar 1000, logos 10, main 1, page background -1.

### 3.6 Media

| Asset | Used by | Size |
|---|---|---|
| `public/videos/DoomscrollShort.mp4` | **Unused** since 2026-12-30 (was the Home hero); kept for the SYSTM archive page | 24.9 MB |
| `public/videos/waterfall.mp4` | **Unused** since 2026-12-30 (was the `Setlist` background); kept for the SYSTM archive page | 6.2 MB |

All images are in Cloudinary, with their URLs in `koska-content.json` and, as a fallback, in `lib/content.js`. The two videos come back in the Archive, from Cloudinary; then delete `public/videos/`.

---

## 4. evenings.fm platform essentials

**The full reference is `.github/evenings_API_docs.md`.** Read its relevant section before touching
any evenings integration. This section is a short summary plus Koska-specific notes. Station slug
**`koska-radio`**, station page `https://evenings.fm/koska-radio`, public schedule
`https://evenings.fm/koska-radio/schedule`. Display timezone **Europe/Brussels**.

### 4.1 Platform model

- **What's on air:**
  1. A live broadcast or scheduled show. When live and scheduled overlap, a dashboard setting decides (newest / scheduled / live wins).
  2. **Always On**, which plays random Library tracks, published or not, optionally filtered by tag.
  3. **Offline:** `online: false`, and the stream URL returns **404**.

  Output is one shared 160 kbps MP3 stream.
- **Library:** live recordings (192 kbps) plus uploads.
  - The first recording made in a scheduled live slot inherits the slot's title, cover, tags and description.
  - Prerecorded shows are scheduled *from* a track and pre-filled from it, but stay editable, so event and track can drift.
  - Airing a prerecord creates no new recording.
- **`published`** on a track means *published to Explore*. It's no proof of airing and doesn't control Always On.
- **Events:**
  - New shows are **Private**. Only Public shows get an event page (`https://evenings.fm/e/<id>`) with SMS RSVP (reminder 15 min before), and only they come back from the API.
  - For a repeating show, RSVP reminders only go to the first date.
- **SMS station subscribers:** separate from RSVPs. They get a go-live text at most once a day, never for Always On.
  There's a subscriber count only: no export, no API, so this can't become an email list.

## 5. evenings.fm API rules (summary)

- **Base:** `https://api.evenings.co/v1` (`.co` for API and media, `.fm` for web pages). The documented paths have **no trailing slash**. Current code uses `/public/` and `/tracks/`, which still work; new code uses the documented form.
- **Auth:** Streams and Events are public. **Tracks need the API key, server-side only.** The key can also write and delete tracks, so site code never calls write endpoints. Publish and unpublish need a session token, so never.
- **Errors:** JSON `{title, error}`. Read **`error`** only. On `429`, honour `Retry-After`. **Browsers can't read that header** (it isn't in the API's `Access-Control-Expose-Headers`, checked 2026-12-29), so there just wait for the next poll or reload. A function returns `502` + JSON on any other upstream failure.
- **Rate limits:** 100 req/min per IP. **50/min** for the events list, get event and stream status.
  Browser calls use each visitor's IP; **all functions share one Netlify IP**. Functions must therefore cache (CDN headers) and page sequentially: **≥ 1.3 s between events calls**, ≥ 0.7 s between tracks calls.
- **Stream** (`/streams/koska-radio/public`):
  - Poll no faster than 10 s; we use 15 s.
  - Text fields are stale when offline, so **gate on `online`**.
  - `listeners` is public, so no key is needed.
  - `url` is the listener link: the current track's link during Always On, otherwise the link in the station's live broadcast details (**not** the show's page).
- **Events** (`/stations/koska-radio/events`):
  - Send **full ISO UTC timestamps**. A date-only value means a UTC day, not a Brussels day.
  - A window spans **≤ 45 days**, with no pagination.
  - Results are filtered by **start time**, so start upcoming windows **~6 h before now** and overlap past windows by ~6 h.
  - Recurring occurrences **share `id` and `url`**, so key and dedupe by **`${id}-${startAt}-${endAt}`**.
  - Recurrence values: `none|daily|weekly|biweekly|monthly|monthly_last|bimonthly`.
  - A changed week becomes its own event (new `id`, `recurrence: "none"`); a deleted week is omitted.
  - Events have no tags, no track link and no privacy field.
  - `attendeeCount` (RSVPs) comes only from `GET /events/:id`, which describes the **first** occurrence of a series.
- **Tracks** (`/tracks?page&limit&tags`):
  - `duration` is seconds, and `0` means unknown.
  - `url` may be null or lack a protocol.
  - **Never expose `location`.**
  - The `limit` maximum is undocumented, so read `x-page-size`, use `x-total`, and stop on an empty or repeated page.
- **Player:**
  - Use the API's `streamUrl`, never a hardcoded one.
  - Set `<audio>.src` **only when `streamUrl` changes**; polling must never touch the audio element.
  - **Stop, don't pause:** `pause(); removeAttribute('src'); load()`.
  - On `ended` or `error` while listening, retry after a short wait, then give up after a few tries (agreed 2026-12-30).
  - Disable playback when offline. Start playback inside a user gesture.
- **SMS embed (Phase 9):** prefer the **iframe** `https://evenings.fm/embed/koska-radio/sms`, which has a fixed ~190 px height and avoids script re-init in an SPA. **Light theme** (decision D6, decided).
  The script variant is `<div data-evenings-sms="koska-radio">` + `https://evenings.fm/embed/sms.js`.
  Attributes (also accepted as iframe query params, without `data-`):
  - `style` (`minimal|card`), `theme`, `align`, `hide` (`heading`,`description`), `width`;
  - colours `accent`, `button-text`, `text`, `bg`, `input-bg`, `border` (hex or `transparent`);
  - shape `input-radius`, `button-radius`, `radius`, `padding`, `size` (12–20);
  - `font` (must be installed on the visitor's device);
  - text `heading` (≤ 80), `description` (≤ 200), `button` (≤ 30).

  Invalid values fall back silently. "Powered by Evenings.fm" can't be hidden.

---

## 6. Target architecture (summary — full detail in `.github/system-design.md`)

- **evenings.fm** is the source of truth for shows (events), mixes (tracks), hosts, descriptions, cover art, listeners and SMS.
- **Content store (superseded by D1, 2026-12-30: `koska-content.json` in Cloudinary, see §3.3):** one JSON document (`showcases[]`, `artists[]`, `site`) in **Netlify Blobs** (store `content`, key `site.json`), served by a cached `getContent` function. Join key: `artists[].host` **must exactly match** the evenings `host` string. May later move to Sanity with the same contract.
- **Cloudinary** (free plan) serves all site media by public ID, fed from a Google Drive `Website/` folder.
- **Functions:** `getTracks` only (CDN-cached).
- **Routes:** `/` (hero, now playing, setlist, SMS signup) · `/Schedule` (upcoming events) · `/Gallery` → 301 to `/Schedule` · `/Archive` (showcases, hosts, all mixes) · `/Archive/:showcase`.
- **Archive rule (owner, 2026-12-30):** a mix appears once it's published in evenings and its first slot is over. See "Step 4" in the plan.
- **Now playing:** one `NowPlayingProvider` polls every 15 s, pauses while the tab is hidden, and feeds HomePlayer (cover, tracklist, listener count), Marquee and PlayButton.

### Phase map (`.github/koska-implementation-plan.md`)

| Phase | Title | Depends on |
|---|---|---|
| 0 | Verify evenings API against real data (**read-only, no repo changes**). **Done 2026-12-28**, see §8.3 | — |
| 1 | Housekeeping (untrack `build/`, `.DS_Store`; smoke test; `EVENINGS_API_KEY` fallback). **Done 2026-12-28** | — |
| 2 | `src/lib/evenings.js` + `src/lib/time.js` (Brussels time, DST tests). **Done 2026-12-29** | 1 |
| 3 | Content file `koska-content.json` in Cloudinary, read directly by the browser (no function). **Code live 2026-12-30** (PR #9); file uploaded and in use since 2026-12-30 | 1 |
| 4 | Schedule tab replaces Gallery. **Done 2026-12-29** | 0, 2, 3 |
| 5 | **Step 4, with 6 and 7** (field whitelist done). `getTracks`: `limit=200` and caching | 0, 1 |
| 6 | `src/lib/archive.js`: pure sorting and grouping by showcase | 2, 3, 5 |
| 7 | Archive UI, `/Archive/:showcase`, replace SYSTM block | 6 |
| 8 | Step 1: `NowPlayingProvider`, one shared player (header + Home), listener count, on-air marker, no RSVP links. **Done and live 2026-12-30** (PR #7) | 2 (4 for highlight) |
| 9 | **Step 3.** SMS signup in the footer. **Done and live 2026-12-30** (PR #10) | 1 |
| 10 | **Step 2, with Phase 3.** Cloudinary migration + docs rewrite | 3 (+ all features for docs) |

Owner decisions D0–D10 are listed at the top of the plan. D0, D6 and D8–D10 were decided on 2026-12-28. All of them:
- D0: keep the cleanup, drop the Archive edits (decided);
- D1: content file in Cloudinary, edited by hand (decided 2026-12-30);
- D2: branching;
- D3: YouTube on `/Schedule` (decided 2026-12-29: removed, it belonged to the SYSTM showcase);
- D4: env var rename (done);
- D5: arch §9 answers;
- D6: SMS embed, iframe and light theme (decided);
- D7: the published-track rule.

Check that the relevant ones are settled before starting a phase that depends on them.

---

## 7. Environment variables

| Name | Where | Purpose | Notes |
|---|---|---|---|
| `REACT_APP_API_KEY`, `REACT_APP_API_URL` | Delete them if they're still in Netlify or `.env` | old names | **No longer read by any code** (since 2026-12-30) |
| `EVENINGS_API_KEY` | Netlify (Functions scope, secret), `.env` | evenings API key | In use since 2026-12-29. Changing it in Netlify needs a redeploy. The only variable the site needs |
| `REACT_APP_CLOUDINARY_CLOUD_NAME` | Netlify (Builds) | Cloudinary delivery URLs | Phase 10. Public, not a secret |

There is no `.env.example`. Never print, log, echo or
commit `.env` contents. To check whether a value leaked, compare counts (`grep -c`), never print it.

---

## 8. Known issues and discrepancies (verified 2026-12-28)

### 8.1 Security

- **An old API key is in git history, and the repo is public.** It was inlined into committed CRA bundles
  (`build/static/js/main.*.js`) in commits `2bc9fc8` and `e64e0f0` (Aug 2025). **Resolved 2026-12-29:** the key was
  regenerated, and evenings rejects the old one (401). Rewriting history is optional; if it's ever done, do it
  once the media has moved to Cloudinary, so the old videos go too.

### 8.2 Plan vs code

- `netlify.toml` keeps `SECRETS_SCAN_OMIT_KEYS = "REACT_APP_API_URL"` on purpose: the API base URL is hardcoded in `src/` components, and without it Netlify's secrets scanner fails the build.
- Published-track rule (D7): `published === true` (since Step 4).

### 8.3 API alignment (resolved 2026-12-28) and what's still open

These conflicts between the plan or architecture doc and the API guide are **fixed in the plan**:
- event key and dedupe by `id-startAt-endAt`;
- ISO-timestamp windows starting 6 h before now;
- overlapping past windows;
- ≥ 1.3 s between events calls;
- `getTracks` whitelists fields (no `location` or other file URLs) and handles 429 and repeated pages (Phase 5);
- the Phase 1 Jest fixes;
- SMS via iframe in the light theme (D6, decided).

**Real-data facts from Phase 0 (2026-12-28, 20 read-only requests).** These override assumptions in older text.

**Tracks**
- 16 tracks in total (oldest 2025-08-01). `limit=200` is accepted, so 100 isn't a hard cap. Pagination via `page` works.
- Tracks carry **undocumented fields**, including `transcodedLocation` (a second file URL), so `getTracks` must **whitelist** fields.
- `url` is `""` on 7 tracks, an Instagram on 5, an evenings track page (`evenings.fm/koska-radio/tracks/<id>`) on 3 and SoundCloud on 1. None are null or lack a protocol.
- `tags` are **one `#`-separated genre string**, e.g. `["jazz #art rock #ambient"]`, so split on `#`. They're genres, not identifiers.
- `duration` is never 0. 10 of 16 tracks are `published`; the not-yet-aired prerecords are unpublished.

**Hosts**
- `host` is **null on every event and track**. The host appears only in titles, as `"<show> w/ <host>"`.

**Events**
- There is **only one past public event** (today's), back to May 2025. The 2025 shows exist only as tracks.
- Every event has an `image`, and for prerecords it's the **same CDN URL** as the source track's image.
- Event titles can be filenames (`"ShowName.mp3"`).
- One track was scheduled as **two separate events** (`recurrence: "none"` on both). `bimonthly` and changed weeks weren't seen.
- `status` stayed **`running` 2 h after `endAt`**, so never gate on `status`.

**Matching (prerecords, n=6)**
- Identical image 6/6, normalised title (extension stripped) 6/6, identical description 6/6, exact title 4/6.
- Host and tags matched 0. No live recordings were in the sample.

**Stream (offline sample)**
- All documented fields are present. Offline it returns station info: `name: "Koska Radio "` with a trailing space, `host: null`, `url: "https://koskaradio.net"`.
- `streamUrl` is present even offline and equals the hardcoded URL.

**Owner decisions taken from these facts** (details in the plan's decision table):
- **D8 (replaced 2026-12-30):** published in evenings and its slot is over, see "Step 4" in the plan.
- **D9:** host = `host`, else the text after `" w/ "` in the title.
- **D10:** All-mixes cards link to the evenings track page; a track's `url` is shown as an artist link.

### 8.4 Existing bugs and tech debt (don't fix outside the relevant phase)

- "Space Mono" is never loaded (no `@font-face` or Google Fonts link).
- Node version not pinned for Netlify builds.

---

## 9. Conventions

- **Components:** function components + hooks, `.jsx`, in `src/` root (logic without React goes in `src/lib/`, so components only fetch through it and render. Don't move it into `src/`: `schedule.js` and `Schedule.jsx` would clash on a Mac's case-insensitive disk). PascalCase file = component name. One CSS file per component, kebab-case class names.
- **Functions:** `netlify/functions/*.js`, CommonJS, Lambda-style `exports.handler` (matches the existing function; use `connectLambda(event)` for Blobs). Shared helpers go in `netlify/functions/lib/`. Return JSON bodies, explicit cache headers and `502` + JSON error on upstream failure. **Never return a silently truncated list.**
- **Fetching in the browser:** `fetch` with `AbortController` cleanup in `useEffect`. Show loading, friendly error and empty states. Don't show raw error strings.
- **Time:** display in **Europe/Brussels** via `Intl.DateTimeFormat`. Group by Brussels day, not UTC. Test DST (late March / late October) and midnight-crossing shows.
- **External links:** `target="_blank" rel="noopener noreferrer"`.
- **Tests:** Jest + RTL via `react-scripts test`. Mock `global.fetch` (and `axios` for the function); **no real network**. Use pure functions with fixtures for data logic and fake timers for polling. Tests go in `src/tests/` (not in git, see §1).
- **Commits:** small, logical, clear messages, on the phase branch. No PRs unless asked.
- **Don't edit** `.env` or `package-lock.json` by hand. `build/` is gitignored build output.

---

## 10. References

- evenings.fm docs: [index](https://evenings.fm/docs) · [API quickstart](https://evenings.fm/docs/getting-started) · [API keys](https://evenings.fm/docs/api-keys) · [Streams API](https://evenings.fm/docs/streams-api-documentation) · [Events API](https://evenings.fm/docs/events-api-documentation) · [Tracks API](https://evenings.fm/docs/tracks-api-documentation) · [How Evenings works](https://evenings.fm/docs/how-evenings-works) · [Always On](https://evenings.fm/docs/how-to-use-the-always-on-streaming-feature) · [Prerecorded shows](https://evenings.fm/docs/how-to-schedule-a-prerecorded-livestream) · [Event pages & RSVPs](https://evenings.fm/docs/event-pages-rsvps-and-text-blasts) · [SMS embed](https://evenings.fm/docs/how-to-embed-the-sms-signup-form) · [HTML audio player](https://evenings.fm/docs/how-to-build-an-html-audio-player-with-evenings) · [Reduce latency](https://evenings.fm/docs/how-to-reduce-audio-player-latency)
- evenings support: contact@evenings.email (never include the API key in a message)
- Netlify: [Functions env vars](https://docs.netlify.com/functions/environment-variables/) · [Blobs](https://docs.netlify.com/blobs/overview/) · [Caching](https://docs.netlify.com/platform/caching/)
- [Cloudinary plan limits](https://cloudinary.com/documentation/pricing)

---

## Legacy (removed — don't reintroduce or look for these)

Removed in the 2026-11-15 cleanup (committed in Phase 1, `88d7811`).
Everything here is recoverable from git history if ever needed.

- **Spline 3D** (`@splinetool/react-spline`, `@splinetool/runtime`, scene preload in `index.html`): never rendered.
- **GitHub Pages deploy** (`gh-pages`, `predeploy`/`deploy` scripts): Netlify is the only host.
- **Unused tooling:** `web-vitals`, `source-map-explorer`, `webpack-bundle-analyzer`, and `deno.lock` (a stray `netlify dev` artefact).
- **Unused media:** `systmXkoska_waterfall.{gif,mp4}`, `koska.JPG`, `DragonKoska.png`, `DRAGON KOSKA (1).webp`.
- **Dead CSS:**
  - `App.css`: `.koska-logo`, `.systm-logo`, a duplicate `.marquee-container`;
  - `Footer.css`: `.footer-logos`, `.footer-logo`, `.credits`, `.footer-right a`;
  - `ArtistInfo.css`: `.artist-section h3`.
- **Docs:** `SERVERLESS_IMPLEMENTATION.md` (Dec 2025 change log for the `getTracks` proxy, superseded by §3.4/§7) and the long-form `.github/copilot-instructions.md` (superseded by this file; now a pointer).
  Treat old claims from them as unreliable: the marquee polls every 30 s, not 3 s; there's no `.env.example`; videos never need copying into `build/`.
- **`src/Spline.jsx` and `src/ScheduleWidget.jsx`:** came back with the Jan 2026 `MainCopy` merge, unused, and deleted in Phase 1. `ScheduleWidget` embedded the schedule from the station's pre-evenings self-hosted radio (`radio.koskaradio.net`).
- **`src/BackgroundLogo.jsx` and `src/images/SYSTM-logo-logo.png`:** the previous showcase's background on every page, removed on 2026-12-29.
