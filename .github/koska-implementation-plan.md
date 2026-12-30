# Koska Radio — Phased Implementation Plan for Coding Agents

This plan implements `Koska Radio — Site Architecture` (2026-11-14). It is split into **10 phases**. Each phase is a self-contained brief: give an agent **the Shared Context block + one phase**, review the result, then move on. Don't hand an agent more than one phase at a time.

Each phase is sized for one agent session, ends with a working, deployable site, and has explicit acceptance criteria.

---

## Where we are and what's next (updated 2026-12-30)

**This section sets the order of the remaining work and wins over the phase numbering and the original briefs below.** The owner's priority is the core: tracks and a schedule built from events. Keep every step small and don't over-engineer; use the briefs as reference, not as a checklist to complete.

| Phase | Status |
|---|---|
| 0, 1, 2, 4 | **Done and live** (PRs #5 and #6, merged into `NewPages`) |
| 5 | **Partly done:** `getTracks` returns whitelisted fields only. No caching yet; `getPastEvents` is no longer needed |
| 3, 10 | **Code live 2026-12-30** (Step 2, PR #9): content file and page background. Content file and images in Cloudinary since 2026-12-30; the videos are still to do |
| 8 | **Done and live 2026-12-30** (PR #7) |
| 9 | **Done and live 2026-12-30** (Step 3, PR #10) |
| 6, 7 | **Built 2026-12-30** (Step 4, with the rest of 5), not live yet |

### Step 1: Player, now playing and RSVP removal (Phase 8). Done and live 2026-12-30

Goes first because it needs nothing from the owner and shows air on Friday 1 January 2027. Pressing ▶ while off air currently looks like it's playing, with no sound.

**1a. Remove RSVP from the Schedule** (do this first; it's small). The RSVP link was a misunderstanding: these are scheduled shows, not events people attend. Remove the `rsvp` link in `src/lib/schedule.js`, its icon in `ScheduleItem.jsx`, and the matching test expectations. The artist link stays. Shows must still be **Public** in evenings.fm, because the API returns only public ones.

**1b. One shared player, two places to control it**
- **Header:** the original ▶ button stays next to the marquee, on every page.
- **Home:** one central panel at the top of the page (owner request, 2026-12-30), in the `ArtistInfo` style. It combines the cover with its link to the evenings player, the play/stop button, what's on air (`name`, plus the host), the listener count and the tracklist, or "Off air". It replaces `MainLayout`, `ArtistImage` and `Setlist`.
- Both control the **same single `<audio>` element**, which lives above the routes (in or next to `NowPlayingProvider`). They always show the same state, never play twice, and playback continues when you change page.
- Follow evenings' [HTML player guide](https://evenings.fm/docs/how-to-build-an-html-audio-player-with-evenings): set `src` fresh on play, disconnect fully on stop, disable while off air, and never touch the audio from polling. Keep our 15 s poll. The low-latency (MSE) player isn't needed for a music stream.

**1c. The rest of the Phase 8 brief:** one shared poll instead of three, and an "on air" marker on the Schedule.

**Agreed decision (Step 1, 2026-12-30): retry when the stream drops.** If playback ends or fails while someone is listening, show "Reconnecting…", wait a few seconds and try again, waiting longer each time. After a few failed tries, stop and show "Off air" or ▶. Pressing stop cancels the retry. This follows the official Streams docs and replaces "stop and reset" in the Phase 8 brief. Polling pauses in hidden tabs, where people often keep listening, so each retry must check the stream status itself.

**Open question for the owner:** the SYSTM text in `ArtistInfo`. Default: keep it below the player until Step 2 replaces it.

### Step 2: Cloudinary and content file (Phases 3 + 10)

Goal: swap or add graphics and Home text **without a deploy**, then delete `public/videos/` and `src/images/`. `public/index.html`, `manifest.json` and `meow.ico` stay.

- **D1 decided 2026-12-30:** the content file is `koska-content.json` in Cloudinary, edited by hand. The team is comfortable with JSON, so no CMS and no Netlify Blobs. **Live** since PR #9; editors use `.github/content-guide.md`.
- **Measured 2026-12-30:** Cloudinary tells browsers to keep an image for **30 days**, so replacing a file under the same URL doesn't reach returning visitors. The content file therefore holds each graphic's **full URL including the version** (`v…`).
- Cloudinary's servers also cache files for 30 days and ignore `?query` strings, but any version number in the path returns the newest file. The site uses one that changes every 5 minutes, so edits show within 5 minutes.
- **Left to do:** **[HUMAN]** upload the two SYSTM videos; then delete `public/videos/`. The content file and all images are in Cloudinary since 2026-12-30, and `src/images/` is deleted (PR #10).
- First version of the content file: the two SYSTM videos (for the Archive), logo, offline image, footer image, an **optional** page background (none set = white page), and the showcase text on Home. Leave out `artists[]`: genres and artist links already come from tracks.
- Validate the content file, and fall back safely if it's missing or broken.
- **[HUMAN]** before starting: the Cloudinary URL of each file and what it's for; new Home text to replace SYSTM's. The original homepage video was 24 MB: aim for under 10 MB.

### Step 3: SMS signup (Phase 9). Done and live 2026-12-30

Built as `SmsSignup`, in the footer under the image (owner request), so it shows on Home and Archive. No separate `SignupSlot`: there's only one form, so add a container if an email form ever comes. Texts can be changed through `sms` in the content file.

**[HUMAN]** test signup with a real phone number.

### Step 4: Archive and showcases (Phases 5 + 6 + 7). Built 2026-12-30 on `step-4-archive`, not live yet

Goal: each artist or collective gets its own page with its showcases (SYSTM first), and new shows join the Archive after they air.

**Layout, decided by the owner 2026-12-30.** It replaces the page structure in the Phase 7 brief and in architecture §4.2 (no host sections; no search or filters for now).
- **`/Archive`, top row: one panel per artist or collective**, the most recent first: large image, name, and its showcases as a clickable list ("showcase 01 - date"). The row looks complete with one panel, and scrolls sideways with many.
- **`/Archive`, below: all past shows** in one grid, most recent first.
- **`/Archive/<collective>`:** image, text, links, the same list, then the shows of each showcase under its own heading. A list item goes to `#showcase-01` on this page. Optional videos at the bottom.
- **Cards** follow the layout of Kiosk Radio's [Library](https://www.kioskradio.com/library): large cover, title, host, small genre tags, no play count. Keep Koska's own look (pastel background, water glass, monospace). Show an air date only for shows that had a slot in the schedule.

**Showcases, confirmed by the owner 2026-12-30**
- **SYSTM showcase 01:** the 10 mixes already in the Archive. It took place on 1 January 2026 (`date`); the mixes were uploaded from August to December 2025, so `from` and `to` cover that period.
- **SYSTM showcase 02:** the shows now in the evenings schedule. That schedule is a test run and the owner will still change it, so don't hardcode its dates or shows. The showcase text on Home is titled II.
- **Image:** each collective has one large image, chosen in `koska-content.json` (a full Cloudinary URL, like the other graphics). SYSTM uses the blue waterfall with the SYSTM logo: `systm-1.jpg` in the owner's `~/Documents/koska-content/`, **[HUMAN]** still to upload.

**Which shows appear, decided by the owner 2026-12-30** (replaces D8). Built in `src/lib/archive.js`:
- **Appears when:** the mix is published in evenings **and** its first slot in the evenings schedule is over.
- **Date of a show:** its latest finished slot (event matched to track with `findTrack`). Without a slot, the upload date. Newest first.
- **Showcase:** a full-day stream with a `from` and `to` day in `koska-content.json` (`to` left out = one day). A show joins if it aired on one of those days. Showcases never overlap; a stream outside them is only in the main grid.
- **Mixes uploaded before 2026-12-20** (`SCHEDULE_START`) aired before Koska used the schedule: they always keep their upload date, so a rerun never takes them out of SYSTM showcase 01.
- Past events are public, so the browser uses `fetchEvents`: one request per 45 days since `SCHEDULE_START`. No `getPastEvents` function.

**Build notes**

- Simplify: there are 19 tracks, so `getTracks` makes a single `limit=200` request, and returns an error if `x-total` is higher. Netlify caches the answer for 5 minutes.
- **[HUMAN]** SYSTM's text and the Cloudinary link of its image, and showcase 02's final day. Open questions: the checkpoint in `CLAUDE.md`.

### Working notes

- Netlify only builds previews for **pull requests**, not for pushed branches. PRs go into `NewPages`; merging publishes to production.
- The GitHub CLI isn't installed on the owner's machine, so an agent can push a branch but not open a PR.
- Both SYSTM videos were taken off Home on 2026-12-30. They come back on SYSTM's archive page (Step 4), from Cloudinary; the files stay in `public/videos/` until then. SYSTM's text stays on Home until the owner has a replacement.

---

## How to use this plan

1. Follow the step order in "Where we are and what's next" above, one step per session.
2. Paste the **Shared Context** block (below), the **full architecture document**, and **one phase brief** into the agent. For phases that touch evenings data (0, 2, 4, 5, 6, 8, 9), the agent must also read the relevant sections of `.github/evenings_API_docs.md`, the canonical API reference. It wins over this plan on API details.
3. Review the branch / deploy preview against the phase's acceptance criteria before merging. Always create the phase branch from an up-to-date `origin/NewPages` (`git fetch` first): other contributors push to GitHub, and on 2026-12-28 the local copy was 12 commits behind.
4. Steps marked **[HUMAN]** must be done by a person (dashboards, accounts, uploads). The agent should stop and report if it hits one that isn't done yet.

### Dependency overview

| Phase | Title | Depends on | Arch. doc § |
|---|---|---|---|
| 0 | Verify the evenings.fm API against real data (read-only) | — | §9 |
| 1 | Housekeeping and test baseline | — | §8 |
| 2 | Shared evenings client + time utilities | 1 | §3, §4.1 |
| 3 | Content store + `getContent` function | 1 | §5 |
| 4 | Schedule tab (replaces Gallery) | 0, 2, 3 | §4.1 |
| 5 | Backend: `getTracks` pagination + `getPastEvents` | 0, 1 | §4.2 |
| 6 | Archive data layer (join logic, pure + tested) | 2, 3, 5 | §4.2 |
| 7 | Archive UI: showcases, hosts, filters, `/Archive/:showcase` | 6 | §4.2, §7 |
| 8 | Unified now-playing layer | 2 (and 4 for the highlight step) | §4.3 |
| 9 | SMS signup on Home | 1 | §4.4 |
| 10 | Media migration to Cloudinary + final docs | 3 (and all feature phases for the docs step) | §6, §8 |

### Decisions to settle *before* starting (owner: you, not the agent)

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| D0 | **Decided 2026-12-28.** What to do with the uncommitted work on `NewPages`? | **Keep the 2026-11-15 cleanup and drop the Archive edits.** The cleanup covers deps, scripts, unused media, dead CSS, old docs and the pointer `copilot-instructions.md`. The Archive edits (card-wide link, `published === true`, debug logs) are dropped and recoverable from `git stash`. Phase 1 commits the cleanup. | Phase 1 |
| D1 | **Decided 2026-12-30.** Content store backend: Netlify Blobs or Cloudinary raw file? | **Cloudinary raw file**, `koska-content.json`, read directly by the browser and edited by hand. A CMS (Sanity) was considered and not chosen. | Phase 3 |
| D2 | Branching. The `NewPages` branch **auto-publishes to production**. | Each phase on its own branch off `NewPages` (e.g. `phase-4-schedule`), checked via a Netlify branch deploy / deploy preview, then merged. Otherwise every agent push goes live. | All |
| D3 | **Decided 2026-12-29.** The Gallery page embedded a YouTube video beside the schedule. Keep it on `/Schedule`? | **Removed.** It belonged to the SYSTM showcase; the tab shows only the schedule. | Phase 4 |
| D4 | **Done 2026-12-29.** API key env var is named `REACT_APP_API_KEY`. With CRA, any `REACT_APP_*` var referenced in `src/` gets inlined into the public bundle. | Rename to `EVENINGS_API_KEY` (functions read both during transition). **[HUMAN]** add the new var in Netlify. | Phase 1 |
| D5 | Answers to arch-doc §9 questions 1, 4, 5, 6 | Only you can answer these. Phase 0 answers 2 and 3. | Phases 5, 9 |
| D6 | **Decided 2026-12-28.** SMS embed theme and variant? | **Light theme, iframe embed.** The owner chose light; the iframe follows the evenings guide §8 for SPAs. | Phase 9 |
| D7 | Which tracks appear in "All mixes" when they match no aired event: `published === true` or `published !== false`? | **`=== true`**, as in the working tree. `published` = Explore, which the team already uses as its curation switch. Tracks with no `published` value stay hidden. | Phase 6 |
| D8 | **Replaced 2026-12-30: published in evenings and its slot is over (see Step 4).** Original decision, 2026-12-28: What counts as "aired" (Phase 0 found only one past public event; the 2025 mixes exist only as tracks)? | **Hybrid cutoff.** `ARCHIVE_CUTOFF = 2026-12-28T00:00:00Z` (the first public event):<br>• a track created **before** the cutoff counts as aired if `published === true` (legacy archive);<br>• **from** the cutoff on, a show counts as aired only via an ended public event (`endAt < now`), and tracks are shown only through an aired event they match. | Phases 5–7 |
| D9 | **Decided 2026-12-28.** Where does the host come from (`host` is null on every event and track)? | **Both.** Use `host` when set; otherwise take the text after the last `" w/ "` in the title. The title shown is then the part before it. | Phases 2, 4, 6, 7 |
| D10 | **Decided 2026-12-28.** Where does an "All mixes" card link (track `url` is often `""` or an Instagram)? | **The evenings track page** `https://evenings.fm/koska-radio/tracks/<id>`. A non-empty track `url` that isn't that page is shown separately as an artist link. The owner confirmed the track page opens (2026-12-28). | Phase 7 |

---

## Shared Context (paste at the top of every phase brief)

```text
You are working on the Koska Radio website (koskaradio.net): a Create React App (react-scripts 5,
React 18, react-router-dom 7) SPA deployed on Netlify, with Netlify Functions in netlify/functions/.
The attached "Koska Radio — Site Architecture" document is the agreed design. Follow it; if something
in it is wrong or impossible against the real API, STOP and report rather than improvising.

Repository facts (as of 2026-11-15):
- Routes defined in src/App.jsx: "/" (Home), "/Gallery" (Gallery), "/Archive" (Archive).
- Stream polling is duplicated in src/ArtistImage.jsx (15s), src/Setlist.jsx (15s),
  src/KoskaRadioMarquee.jsx (30s), all hitting https://api.evenings.co/v1/streams/koska-radio/public/.
- src/PlayButton.jsx hardcodes the stream URL https://media.evenings.co/s/wLkwgp3q7.
- Schedule is hardcoded in src/scheduleData.js, rendered by src/Gallery.jsx via src/ScheduleItem.jsx
  (props: time, title, artist, description, genres, links{type:url}); styles in src/Gallery.css.
- Archive: src/Archive.jsx -> src/getAllTracks.jsx -> /.netlify/functions/getTracks
  (netlify/functions/getTracks.js, axios, Bearer key from process.env.REACT_APP_API_KEY,
  base URL process.env.REACT_APP_API_URL || https://api.evenings.co/v1). First page only, no caching.
- SYSTM collective copy is hardcoded in src/ArtistInfo.jsx.
- Media: public/videos/*.mp4 (2 files, ~31 MB), src/images/* (4 files, ~1 MB); all in use.
  build/ (17 files) is still committed.
- CLAUDE.md is the agent guide (repo map, rules, known issues). Read it first.
- .github/evenings_API_docs.md is the canonical evenings.fm API reference. On API details it wins
  over this plan; if it conflicts with the official docs, STOP and report.
- src/App.test.js is the CRA default and fails at import (Jest 27 vs react-router 7; see CLAUDE.md §1).
- Station slug: koska-radio. Display timezone: Europe/Brussels.

evenings API rules that apply to every phase (details in the API guide):
- Base URL https://api.evenings.co/v1, documented paths without trailing slash. Read errors from the
  JSON `error` field only; on 429 honour Retry-After.
- Events: full ISO UTC timestamps for startDate/endDate (a bare date is a UTC day), at most 45 days,
  filtered by START time. Recurring occurrences share `id`, so key/dedupe by `${id}-${startAt}-${endAt}`.
- Functions share one IP: ≥ 1.3 s between events calls (50/min limit), ≥ 0.7 s between tracks calls.
- Never expose the API key or a track's `location` to the browser.

Working rules:
1. Do ONLY the phase you were given. Note out-of-scope issues in your final report; don't fix them.
2. Never commit secrets, API keys, media files, or content (show data, copy) to git.
3. Don't break what works: live stream, player and the current "All mixes" archive grid must keep
   working after every commit. Preserve existing CSS class names and markup unless the phase says otherwise.
4. Don't add npm dependencies unless the phase allows it. Prefer platform APIs (fetch, Intl).
5. Respect evenings.fm rate limits (100 req/min per IP, 50/min for events & stream status).
   Never call the API in a loop without a delay.
6. Commit in small logical steps with clear messages, on the branch you were told to use.
   Don't open a pull request unless asked.
7. Before finishing: `npm test -- --watchAll=false` and `npm run build` must both pass.
   If you touched functions, run them locally with `netlify dev` if available, or explain how you verified them.
8. End with a report: what changed (files), how you verified it, acceptance criteria status
   (pass/fail each), open issues, and any [HUMAN] steps still needed.
```

---

## Phase 0 — Verify the evenings.fm API against real data (read-only)

> **Status: done 2026-12-28.** Key facts used by later phases (full detail in CLAUDE.md §8.3):
> - 16 tracks, and `limit=200` is accepted;
> - **only one past public event exists** → D8;
> - **`host` is null everywhere** → D9;
> - one track can air as several events;
> - every event has an `image` identical to its source track's image;
> - track `tags` are one `#`-separated genre string;
> - track `url` is often `""` → D10;
> - `status` stays `running` after a show ends;
> - tracks carry undocumented fields, including `transcodedLocation`.
>
> Matching on prerecords: identical image 6/6, normalised title 6/6, description 6/6, exact title 4/6.

**Goal:** Confirm the assumptions the archive and schedule designs rely on, *before* building on them. This phase writes **no application code**.

**Prerequisites:** API key available in the agent's environment (as an env var, never pasted into chat or files) for the Tracks API calls. Network access to the evenings API host.

**Steps**
1. Read the evenings.fm docs linked in arch-doc §10 (Streams, Events, Tracks, quickstart). Record:
   - The **correct API base URL**. The code uses `https://api.evenings.co/v1`; the arch doc writes paths like `/v1/stations/koska-radio/events`. Confirm the host and exact path for events.
   - Exact query parameters and date format for the Events endpoint (`startDate`, `endDate`), and whether the 45-day cap is enforced.
   - Tracks pagination parameters (page/limit/offset? max page size?) and the `x-total` header.
   - Event fields: confirm `startAt`, `endAt`, `title`, `host`, `description`, `url`, `id`, and whether there's an image field.
2. Make a small number of real requests (≤ 20 total, with ≥ 1.3 s between calls; use full ISO timestamps for event windows) using `curl` or a throwaway script **in a scratch directory outside the repo**:
   - Upcoming events: today → today+45d.
   - Past events: several 45-day windows going back. Find the **earliest event** (answers §9 Q4, if the user hasn't already).
   - Tracks: first page + `x-total`; a second page to confirm pagination works.
   - Stream status: `/streams/koska-radio/public`. Note the fields for both online and offline states (`streamUrl`? `listeners`?).
3. Answer §9 Q2: do **past prerecorded shows** still come back from the Events API after they air? With what fields?
4. Answer §9 Q3: for each past event in the sample, try matching it to a track by (a) exact title, (b) normalised title (case/whitespace/punctuation-insensitive), (c) host + date proximity, (d) track tag. Report the match rate for each strategy, with examples of misses.
5. Check whether private events are excluded from the public endpoint (§9 Q1 can only be partly answered here).
6. Also record, from the same sample (no extra calls needed beyond the budget):
   - recurrence values seen (incl. `bimonthly`), and whether changed weeks appear as standalone events (new `id`, `recurrence: "none"`);
   - what share of events have an `image`, and the `status` values on past events;
   - `x-page-size` when requesting `limit=200` (is 100 a hard cap?), and tracks whose `url` has no protocol;
   - `attendeeCount` from `GET /events/:id` for one public event;
   - the number of 45-day windows from the earliest event to today (decides whether `getPastEvents` fits a 10 s function at 1.3 s per call, see Phase 5).

**Deliverable:** a markdown report (in chat, or a file outside the repo) containing:
- Confirmed base URL and endpoints, with sample responses (trimmed, no secrets).
- A field-mapping table: event → `ScheduleItem` props; track fields; stream fields.
- Earliest event date.
- Match-rate table and a **recommended matching strategy** (ordered fallbacks).
- Any place where the architecture doc's assumptions are wrong.

**Acceptance criteria**
- [ ] No files in the repository changed.
- [ ] Every §9 question the API can answer is answered with evidence.
- [ ] A concrete matching rule is recommended, with its measured hit rate.

> **Gate:** review this report before Phases 4–7. If the "aired = past event exists" rule doesn't hold, the archive design (§4.2) has to change first.

---

## Phase 1 — Housekeeping and test baseline

> **Status: done 2026-12-28** on branch `phase-1-housekeeping` (merged, PR #5). Step 8 (`npm install`) was skipped: `node_modules` already matched the cleaned `package.json` and the lockfile is in the cleanup commit. The leaked key was regenerated and `EVENINGS_API_KEY` set in Netlify on 2026-12-29.

**Goal:** Clean repo, working test suite, safer env-var naming. No user-visible changes.

**Steps**
1. Add `build/` and `.DS_Store` (any depth: `**/.DS_Store`) to `.gitignore`.
2. `git rm -r --cached build` and remove every tracked `.DS_Store` (`./.DS_Store`, `src/.DS_Store`, `public/.DS_Store`, `build/.DS_Store`). Don't delete anything else.
3. Confirm `netlify.toml` still builds from source (`command = "npm run build"`, `publish = "build"`). No change expected.
4. Replace the broken `src/App.test.js` with a smoke test that renders `<App />` with `global.fetch` and `axios` mocked, and asserts the nav links ("Home", "Gallery", "Archive") render. No real network calls in tests. CRA 5's Jest 27 needs three fixes first (verified 2026-12-28, details in CLAUDE.md §1):
   - a `jest.moduleNameMapper` in `package.json` for `react-router-dom`, `react-router/dom` and `react-router`;
   - a `TextEncoder`/`TextDecoder` polyfill in `src/setupTests.js` (not in the test file);
   - axios mocked **with a factory**: `jest.mock('axios', () => ({ get: jest.fn() }))`.
5. (Decision D4) In `netlify/functions/getTracks.js`, read `process.env.EVENINGS_API_KEY ?? process.env.REACT_APP_API_KEY`, and `EVENINGS_API_URL ?? REACT_APP_API_URL`. Add a comment noting the old names are deprecated. **[HUMAN]** add `EVENINGS_API_KEY` in the Netlify dashboard; remove the old one after Phase 5 ships.
6. (D0) **First commit on the branch:** the uncommitted 2026-11-15 cleanup already in the working tree (unused deps, scripts, Spline, orphaned media, dead CSS, old docs, pointer `copilot-instructions.md`; see CLAUDE.md "Legacy"). Commit it as is, separately from the other steps. Commit the docs (`CLAUDE.md`, `.github/*.md`) in a separate commit.
7. Remove the debug `console.log`s in `src/getAllTracks.jsx`; they print the raw first track, including file URLs, in the browser console. Add `.claude/` (Claude Code's local settings) to `.gitignore`.
8. Run `npm install` after the branch is created and check that `package-lock.json` matches `package.json` (no diff beyond the cleanup).

**Acceptance criteria**
- [ ] `git ls-files build` and `git ls-files | grep DS_Store` return nothing.
- [ ] `npm test -- --watchAll=false` passes; `npm run build` passes.
- [ ] Archive page still loads tracks on a deploy preview (old env var still works).

---

## Phase 2 — Shared evenings client and time utilities

> **Status: done 2026-12-29** (merged, PR #6). Notes for later phases:
> - `normalizeEvent` keeps the title as sent, so callers still apply `splitTitle(stripAudioExt(title), host)`;
> - if `host` is set but the title names someone else after `" w/ "`, `splitTitle` keeps the full title;
> - browsers can't read `Retry-After` (not exposed through CORS), so on a 429 just wait for the next poll or reload.
>
> Trimmed after a review against the official docs (2026-12-29): no typed error or `retryAfter`, no client-side window check (the API returns a clear 400), no `todayInBrussels`; `normalizeEvent` only fills in empty text fields. The brief below is the original wording.

**Goal:** One place for API URLs, fetch logic and Brussels-time formatting, so later phases don't copy-paste fetch code.

**Prerequisites:** Phase 0 report (confirmed base URL, endpoints and field names).

**Create** (suggested layout, the agent may adjust with justification):
- `src/lib/evenings.js`
  - Constants: `STATION = 'koska-radio'`, `API_BASE = 'https://api.evenings.co/v1'` (confirm in Phase 0). Paths without trailing slash.
  - A shared `fetchJson(url, { signal })` helper that throws a typed error carrying the HTTP `status`, the body's **`error`** field (never `title`/`message`) and `retryAfter` from the `Retry-After` header.
  - `fetchStreamStatus(signal)`: GET `/streams/koska-radio/public`, returns parsed JSON.
  - `fetchEvents({ start, end, signal })`: `start`/`end` are `Date`s, sent as `toISOString()` (**never bare dates**: a bare date is a UTC day, not a Brussels day). Throws if the range is > 45 days or `end < start`.
  - `upcomingWindow(now = new Date())` → `{ start: now − 6 h, end: start + 45 d }`. The API filters by start time, so starting 6 h early returns shows that are already running.
  - `fetchEvent(id, signal)`: GET `/events/:id` (adds `attendeeCount`; for a recurring series it describes the first occurrence).
  - `eventKey(event)` → `` `${id}-${startAt}-${endAt}` `` (recurring occurrences share `id`).
  - `normalizeEvent(event)`: fallbacks per API guide §5.4 (`title` → `"Untitled show"`, `host`/`description` → `""`, `image` → `null`, `timezone` → `Europe/Brussels`), plus the D9 helpers below.
  - Pure helpers, shared by events and tracks (Phase 0 data):
    - `stripAudioExt(title)` removes `.mp3`/`.wav`/`.aif(f)`/`.m4a`/`.flac`/`.ogg`/`.webm` (event titles can be filenames, e.g. `"ShowName.mp3"`);
    - `splitTitle(title, host)` → `{ show, host }`. It uses `host` when non-empty, otherwise splits on the **last** `" w/ "` (case-insensitive). The `show` part never repeats the host;
    - `parseTags(tags)` turns `["jazz #art rock #ambient"]` into `["jazz", "art rock", "ambient"]` (split each string on `#`, trim, drop empties, dedupe).
- `src/lib/time.js` (using `Intl.DateTimeFormat` with `timeZone: 'Europe/Brussels'`, no new dependencies)
  - `todayInBrussels()` → `YYYY-MM-DD` (display only, never as an API parameter)
  - `formatTimeRange(startAt, endAt)` → e.g. `20:00–21:30`
  - `formatDayHeader(startAt)` → e.g. `Saturday 21 November`
  - `brusselsDayKey(startAt)` → `YYYY-MM-DD` for grouping by day in Brussels time (not UTC)
  - `formatDuration(seconds)` → `h:mm:ss` / `m:ss`; `0` or missing → `"Duration unknown"` (API guide §6.3)
- Unit tests for `time.js` and the pure parts of `evenings.js`, covering the API guide §5.2 cases: late-March and late-October DST transitions, a show starting before Brussels midnight and ending after UTC midnight, a show starting before UTC midnight but after Brussels midnight, and a weekly series (distinct `eventKey`s).

**Don't** refactor existing components to use the client yet. That happens in Phases 4 and 8.

**Acceptance criteria**
- [ ] Tests cover DST and midnight-crossing cases and pass.
- [ ] `fetchEvents` sends ISO timestamps; `upcomingWindow` is exactly 45 days (the API rejects longer ones).
- [ ] No component behaviour changed; build passes.

---

## Phase 3 — Content store and `getContent` function

> **Read first:** part of Step 2 in "Where we are and what's next". **Superseded by D1 (2026-12-30):** the content file is in Cloudinary and there is no `getContent` function. See Step 2.

**Goal:** Store and serve the small JSON document from arch-doc §5, kept outside git, with a stable frontend contract.

**Prerequisites:** Decision D1 (assumes Netlify Blobs below).

**Steps**
1. Write a **JSON Schema** (or a JSDoc typedef plus a validator function) for the document in §5: `showcases[]`, `artists[]`, `site`. Showcases also take optional `extraTrackIds[]` (D8: legacy shows exist only as tracks). `artists[].host` is matched against the **resolved** host (D9). Include the optional `site.sms` block (`heading` ≤ 80, `description` ≤ 200, `button` ≤ 30 chars, for Phase 9). Put it in `netlify/functions/lib/contentSchema.js`. Schema code is fine in git; content isn't.
2. Create `netlify/functions/getContent.js`:
   - Reads the document from Netlify Blobs (store `content`, key `site.json`) via `@netlify/blobs` (dependency allowed). Use the API pattern that matches the function format in use (`connectLambda(event)` for the existing Lambda-style `exports.handler` format).
   - Validates against the schema. If invalid or missing, logs the problem and returns an **empty-but-valid** document (`{ showcases: [], artists: [], site: {} }`) with status 200, so the site degrades instead of breaking.
   - Response headers: `Cache-Control: public, max-age=60` and `Netlify-CDN-Cache-Control: public, s-maxage=300, stale-while-revalidate=600`.
3. Create `src/lib/content.js` exporting `useContent()` (fetches once per page load, memoised at module level) and helpers: `findArtist(content, host)` (exact match on `host`, per §5's key convention) and `findShowcase(content, slug)`.
4. Create `scripts/content/example-site.json`: an **illustrative example only**, with clearly fake values and a top-of-file note saying it isn't the live content. Also add a README section or `scripts/content/README.md` explaining how an editor updates the live document: `netlify blobs:set content site.json --input ./site.json`, and how to fetch the current one first with `blobs:get`.
5. Add a validation script `npm run content:validate -- <file>` that runs the schema check locally, so editors can check before uploading.

**[HUMAN]** Build the first real `site.json` (SYSTM showcase from the current `ArtistInfo.jsx` copy, artists with links currently in `scheduleData.js`) and upload it. The agent may *generate a draft* of this file from those two sources into a location **outside the repo** for you to review.

**Acceptance criteria**
- [ ] With no blob present, `/.netlify/functions/getContent` returns 200 and the empty document.
- [ ] With the example uploaded, it returns the document; invalid JSON returns the empty doc and logs an error.
- [ ] Cache headers present. No real content committed.

---

## Phase 4 — Schedule tab (replaces Gallery) — *Priority 1*

> **Status: done 2026-12-29** (merged and live, PR #6). Agreed changes from the brief below:
> - built **without Phase 3**: genres (`tags`) and the artist link (`url`) come from the matching track, found by identical image, then title (`src/lib/schedule.js`). Phase 3 now goes with Phase 10;
> - the RSVP link was built but is **to be removed in Step 1** (owner, 2026-12-30);
> - no "N going" count, so `fetchEvent` was removed;
> - no recurrence label: each occurrence already has its own dated row;
> - the YouTube video was removed (D3): it belonged to the SYSTM showcase;
> - the Archive ▶ link part of D10 was done here.

**Goal:** Implement arch-doc §4.1.

**Prerequisites:** Phases 0, 2, 3. Decision D3.

**Steps**
1. **Routing**
   - In `src/App.jsx`, add `<Route path="/Schedule" element={<Schedule />} />` and change the nav link label/target to "Schedule" → `/Schedule`.
   - Keep `/Gallery` working: `<Route path="/Gallery" element={<Navigate to="/Schedule" replace />} />`.
   - Also add a server-side redirect in `netlify.toml` **above** the SPA catch-all: `from = "/Gallery"`, `to = "/Schedule"`, `status = 301`. Rule order matters, so verify the catch-all doesn't shadow it.
2. **Component:** rename `Gallery.jsx` → `Schedule.jsx` (use `git mv`). **Keep importing `Gallery.css`** and keep all class names, so styling is unchanged. Keep or remove the YouTube iframe per D3.
3. **Data**
   - Fetch `fetchEvents(upcomingWindow())` from the browser (public endpoint, no key; ISO timestamps starting 6 h before now).
   - Normalise with `normalizeEvent`, filter `endAt > now` (don't rely on `status`), sort by `startAt`, and use `key={eventKey(event)}`. Each occurrence of a recurring show is its own row. A changed week is a standalone event, and a deleted week simply doesn't appear; no special code is needed.
   - Group by `brusselsDayKey`; render a date header per day (new element, styled with a new class in `Gallery.css` that matches the existing look), then `ScheduleItem`s.
4. **Field mapping** (exactly as in §4.1):
   - `time` = `formatTimeRange(startAt, endAt)`; `title` = event `title`; `artist` = event `host`; `description` = event `description`.
   - `genres` = `findArtist(content, host)?.genres?.join(', ')`, else `undefined` (`ScheduleItem` already hides it).
   - `links` = artist socials from content + `{ rsvp: event.url }` (omit `rsvp` if `url` is missing). Add an `rsvp` case to `getLinkIcon` in `ScheduleItem.jsx`.
   - **Host (D9):** `title` = `splitTitle(stripAudioExt(event.title), event.host).show` and `artist` = its `host`, so `"Show Name w/ Guest"` renders once, not as `"… w/ Guest w/ Guest"`. `ScheduleItem` renders `{title} w/ {artist}`; if no host results, omit the ` w/ …` suffix (API guide §5.4). The content-store artist lookup uses this resolved host.
   - **Extra evenings data** (optional `ScheduleItem` props; each hidden when missing):
     - `image` = event `image`, shown in the expanded content;
     - `recurrence` label ("Weekly", "Monthly", …) when it isn't `none`;
     - **"N going"** from `fetchEvent(id).attendeeCount`, fetched **lazily on first expand only** and memoised per `id`. The 50/min limit is per visitor, so never prefetch one request per row. Hide it on error.
   - Allowed `ScheduleItem.jsx` changes: the `rsvp` icon, the conditional host suffix and the optional props above. Existing markup and class names stay the same.
5. **States:** loading; error (friendly message, not a raw error string); empty → "Nothing scheduled — tune in to Always On" plus the existing `<PlayButton />`, or a link that triggers it. If the nav PlayButton holds the only `<audio>`, don't create a second audio element; link to it or reuse it, and say which you chose.
6. Content-store failures must not block the schedule: render events without genres/socials.
7. **Delete `src/scheduleData.js`** only after the above works, in its own commit.
8. Tests: mapping function (event + content → props) as a pure function with unit tests; one render test with mocked fetch covering the empty state.

**Acceptance criteria**
- [ ] `/Schedule` shows real upcoming public events grouped by Brussels day, with RSVP links to evenings event pages.
- [ ] A show that is running right now still appears (window starts 6 h back). A weekly show shows one row per occurrence.
- [ ] Expanding a row makes at most one `/events/:id` request per event id; collapsed rows make none.
- [ ] `/Gallery` redirects (both client-side navigation and a direct hard load).
- [ ] Visual diff vs. the old Gallery: same item styling (attach before/after screenshots).
- [ ] Empty state and API-error state verified (mock or devtools offline).
- [ ] `scheduleData.js` removed; no remaining imports of it.

---

## Phase 5 — Backend: `getTracks` pagination and `getPastEvents`

> **Read first:** Step 4 replaces the "aired" rules and `getPastEvents` below.
>
> **Read first:** part of Step 4 in "Where we are and what's next". The field whitelist is done; full pagination isn't needed for 19 tracks.

**Goal:** Server-side half of §4.2. Functions only, no UI changes.

**Prerequisites:** Phase 0 (pagination params, earliest event date), Phase 1.

**Steps**
1. **Shared helper** `netlify/functions/lib/evenings.js`:
   - base URL + key from env (`EVENINGS_API_KEY ?? REACT_APP_API_KEY`);
   - an `eveningsGet(path, params)` wrapper with a timeout, which reads upstream errors from the `error` field;
   - a small sequential pager with a delay between requests: **≥ 700 ms for tracks** (100/min) and **≥ 1.3 s for events** (50/min). All functions share one Netlify IP.
2. **`getTracks`**
   - Page through all tracks with `page`/`limit`. Read `x-total` and `x-page-size`; the maximum `limit` is undocumented, so use the effective page size the API reports.
   - Stop when fetched count ≥ `x-total`. Safety stops: an empty page, a **repeated page** (same first id as the previous page) and a cap of 50 pages. Hitting the cap or a repeated page before `x-total` is an error, not a truncated success.
   - Keep the **response shape** a flat array of tracks, so `getAllTracks.jsx` and the current grid keep working unchanged, but **whitelist** the fields returned (**done early, 2026-12-29**, `PUBLIC_FIELDS`; keep it): `id, title, description, host, tags, url, image, duration, filetype, listens, published, publishedAt, createdAt, updatedAt`.
     Phase 0 found undocumented fields, including `transcodedLocation` (another file URL), so stripping only `location` isn't enough.
   - Cache headers: `Cache-Control: public, max-age=60`, `Netlify-CDN-Cache-Control: public, s-maxage=300, stale-while-revalidate=3600`.
3. **`getPastEvents`** (new)
   - Walk backwards in 45-day windows from now to `FIRST_SHOW_DATE` (env var or constant from the Phase 0 / §9 Q4 answer), sequentially, with the 1.3 s events delay. Use **full ISO timestamps** and **overlap consecutive windows by 6 h**. The API filters by start time, and the overlap keeps the window maths simple at the edges.
   - Return only events with `endAt < now`, sorted newest first, **deduplicated by `${id}-${startAt}-${endAt}`**. Never dedupe by `id` alone: recurring occurrences share `id`, and doing so would collapse a weekly show into one entry.
   - Same caching headers (s-maxage ≥ 300). Past events change rarely, so a longer `stale-while-revalidate` is fine.
   - `FIRST_SHOW_DATE` = **2026-12-28**, the first public event (Phase 0). Older shows enter the archive as legacy tracks (D8), not events. So the walk needs **one or two windows today**, and Blobs persistence isn't needed in this phase.
   - Do the maths in the report. At 1.3 s per call, only about **7 windows (≈ 10 months)** fit in the default 10 s timeout for synchronous functions. Counting from 2026-12-28, that limit is reached around **Nov 2027**. Add a code comment and a CLAUDE.md note for this. If the station history is longer, **stop and propose** an alternative, e.g. persisting closed (immutable) windows in Netlify Blobs (dependency allowed since Phase 3) so a request only fetches the open window, or a scheduled function that pre-builds the list. Don't just raise the timeout.
4. Error handling:
   - on upstream `429`, return `429` with the upstream `Retry-After`;
   - on any other upstream failure mid-walk, return `502` with a JSON error;
   - never return a silently truncated list.
5. Unit tests for the window generator (overlap, 45-day cap, ISO bounds), the dedupe key (a weekly series survives), and the pager (mock axios), including the exact-`x-total` boundary, an empty last page and a repeated page.

**Acceptance criteria**
- [ ] `getTracks` returns more than 100 tracks if the station has more (state the actual count found).
- [ ] `getPastEvents` returns aired events back to the first show; nothing with `endAt ≥ now`.
- [ ] A second request within 5 minutes is served from the CDN cache (check the `Cache-Status` response header on a deploy preview).
- [ ] Current Archive grid is unchanged on the deploy preview.
- [ ] No function response contains `location` or the API key (`grep` the JSON from the preview).

---

## Phase 6 — Archive data layer (pure, tested)

> **Read first:** Step 4 replaces the "aired" rules and `getPastEvents` below.
>
> **Read first:** part of Step 4 in "Where we are and what's next". Keep it as small as the data allows.

**Goal:** All archive join/grouping logic as pure functions, before any UI. This is where the "aired only" hard requirement is enforced, so it gets the heaviest testing.

**Prerequisites:** Phases 2, 3, 5 and the matching strategy from Phase 0.

**Create** `src/lib/archive.js` with:
1. `matchTracksToEvents(pastEvents, tracks)` → `{ enrichedEvents, unmatchedTracks }`
   - Matching rule from Phase 0, in order:
     1. identical `image` URL;
     2. normalised title (lowercase, `stripAudioExt`, punctuation and whitespace collapsed);
     3. identical non-empty `description`.

     `host` and tags are not usable signals (null host; tags are genres). **One track may match several events** (rebroadcasts); each event matches at most one track.
   - `enrichedEvents[i].recording = { trackId, url, listens, duration, cover } | null`.
   - **Aired rule, D8 (hybrid cutoff):**
     - `ARCHIVE_CUTOFF = '2026-12-28T00:00:00Z'` is an exported constant;
     - events are archived only if `isAired`;
     - `unmatchedTracks` = tracks with `createdAt < ARCHIVE_CUTOFF` and `published === true` (D7). These are the legacy archive;
     - tracks created on/after the cutoff appear **only through an aired event they match**. A post-cutoff track matched to a future or running event, or to nothing, is hidden.

     Flag to the owner in the report: from the cutoff on, a mix uploaded directly, without a public event, won't appear.
   - `published` means "on Explore", never "has aired" (API guide §6.3).
   - Track helpers: `normaliseTrackUrl(url)` adds `https://` when the protocol is missing and returns `null` for empty values.
2. `assignShowcases(enrichedEvents, legacyTracks, showcases)` → each showcase with its `events[]` and `tracks[]`.
   - An event belongs to a showcase if `startDate ≤ startAt (Brussels date) ≤ endDate` **or** its id is in `extraEventIds`.
   - A legacy track (D8) belongs if `startDate ≤ createdAt (Brussels date) ≤ endDate` **or** its id is in `extraTrackIds`. The 2025 SYSTM showcase exists only as tracks.
   - Overlapping showcases: an item may appear in both; document this.
3. `groupByHost(enrichedEvents, legacyTracks, artists)` → `[{ host, displayName, links, events[], tracks[] }]`, sorted by most recent activity. The host is resolved with `splitTitle` (D9). Items with no resolvable host are left out of host groups but stay in All mixes.
4. `slugify(host)` for host anchors/URLs.
5. **Hard-requirement guard:** a final filter `isAired(event, now) = new Date(event.endAt) < now` applied inside every exported function that returns events, with `now` injectable for tests. The UI must never be able to bypass it.

**Tests** (fixtures built from the trimmed real samples in Phase 0, anonymised if needed):
- A future event with a matching *published* track → event excluded, and that track also excluded from the showcase/host views. Decide and test whether it appears in "All mixes" (§4.2 says unmatched published tracks stay in All mixes; a track matched to a *future* event isn't matched to an aired event. Recommended: hide it until the event airs, to honour the hard requirement. Flag this to the owner).
- Event currently on air (`startAt < now < endAt`) → excluded, even when `status` says `completed` or still says `running` after the end.
- D8 boundary: a published track created 1 ms before the cutoff is in All mixes; one created at the cutoff with no aired event is not; the same post-cutoff track appears once its matched event has ended.
- One track matched to two aired events (a rebroadcast) enriches both.
- Title-case/whitespace mismatches still match; two events with the same title on different dates map correctly (e.g. two occurrences of a weekly series sharing one `id`).
- Showcase date boundaries (inclusive), `extraEventIds`, empty showcases.

**Acceptance criteria**
- [ ] 100 % branch coverage on `isAired` and the showcase-assignment logic (`npm test -- --coverage`).
- [ ] No UI files changed.

---

## Phase 7 — Archive UI: showcases, hosts, filters, `/Archive/:showcase`

> **Read first:** Step 4 replaces the "aired" rules and `getPastEvents` below.
>
> **Read first:** part of Step 4 in "Where we are and what's next". The ▶ link to the evenings page (D10) is already done.

**Goal:** UI half of §4.2 and the routes in §7. Replaces the hardcoded SYSTM block.

**Prerequisites:** Phase 6.

**Steps**
1. Data hook `useArchiveData()`: fetches `getPastEvents`, `getTracks` (through `fetchTracks` in `src/lib/tracks.js`) and `getContent` in parallel, then runs the Phase 6 functions. Each source fails independently: if past events fail, still show All mixes exactly as today.
2. `/Archive` page structure, top to bottom:
   1. **Showcases** (newest first): card with name, collective, date range, hero image (Cloudinary ID → URL helper; fall back to no image until Phase 10), link to `/Archive/<slug>`.
   2. **Hosts**: list of hosts, each expandable to show their aired shows + mixes and social links (or anchor-linked sections, at the agent's choice; justify it).
   3. **All mixes**: the **existing grid markup and class names unchanged**, plus:
      - (a) host and description shown per track;
      - (b) filter controls for host and tag (client-side, URL query params so filtered views are linkable);
      - (c) `duration` shown via `formatDuration`, no longer raw seconds;
      - (d) **D10:** the card links to `https://evenings.fm/koska-radio/tracks/<id>`. A non-empty track `url` that isn't that page is shown as a separate small artist link (normalised with `normaliseTrackUrl`; `""` counts as missing);
      - (e) display titles use `splitTitle`/`stripAudioExt`, and genres come from `parseTags`.
   4. Show cards for aired events use the event `image` when present, then the matched track's cover, then no image.
3. `/Archive/:showcase` route → `ShowcasePage`: description, links, hero media, the list of aired shows (playable recording link when matched). Unknown slug → "Showcase not found" with a link back to `/Archive`.
4. Replace the hardcoded SYSTM block in `src/ArtistInfo.jsx` with content from the store: show the most recent showcase (or one named by `site.featuredShowcase` if you add that key; then update the schema from Phase 3). Keep `ArtistInfo.css` classes. If the content store is empty, render nothing rather than stale text.
5. Styles: new CSS lives in `Archive.css` (or a new `Showcase.css`), following the existing visual language. Mobile layout checked at 375 px width.
6. Tests: render tests with mocked data for showcase page, unknown slug and filter behaviour.

**Acceptance criteria**
- [ ] All mixes grid keeps its markup and styling when filters are unset (screenshot comparison). Card links change to the evenings track page per D10.
- [ ] A show appears in the archive only after its `endAt` (verify with a mocked clock in tests).
- [ ] `/Archive/<slug>` works on hard reload (SPA catch-all) and for unknown slugs.
- [ ] No SYSTM text remains hardcoded in `src/`.

---

## Phase 8 — Unified now-playing layer — *Priority 3*

> **Read first:** this is Step 1 in "Where we are and what's next", which adds the central Home player and the agreed retry behaviour.

**Goal:** §4.3: one polling loop instead of three, a dynamic stream URL, and a listener badge.

**Prerequisites:** Phase 2. Step 6 needs Phase 4.

**Steps**
1. `src/NowPlayingProvider.jsx`: a React context that
   - polls `fetchStreamStatus` every 15 s, with `AbortController` cleanup;
   - **pauses while `document.visibilityState === 'hidden'`** and fetches immediately when the tab becomes visible again;
   - exposes `{ online, name, host, description, image, streamUrl, listeners, loading, error, lastUpdated }`, mapping the real field names confirmed in Phase 0;
   - keeps the last good value on transient errors (don't flash an error UI on one failed poll).
2. Wrap the app in the provider in `src/App.jsx` (outside the router is fine).
3. Refactor consumers to `useNowPlaying()` and **delete their own fetch/setInterval code**:
   - `ArtistImage.jsx` (cover; offline fallback image unchanged),
   - `Setlist.jsx` (description),
   - `KoskaRadioMarquee.jsx` (name),
   - `PlayButton.jsx`, following the API guide §7.4 player rules:
     - use `streamUrl` (fall back to the current hardcoded URL only if the API doesn't provide one, and say so in the report);
     - set `audio.src` **only on play and only if it differs** from `streamUrl`; polling must never touch the audio element;
     - **stop instead of pause**: `audio.pause(); audio.removeAttribute('src'); audio.load();`, so the next play reconnects at the live point;
     - when `online === false`, show a disabled "off air" state instead of trying to play a 404;
     - on `error`/`ended` while playing: retry after a short wait, as agreed in Step 1. No immediate retry loop and no infinite spinner.
   - Text gating: `Setlist` and `KoskaRadioMarquee` show now-playing text only when `online`, because offline text fields are stale.
     The marquee shows `name` plus ` w/ host` when `host` is present.
   - `ArtistImage`: when `online` and the stream `url` is present, the cover links to it. Per the official docs that's the current track's link during Always On, otherwise the link in the station's **live broadcast details**, not the show's page (it was `https://koskaradio.net`, this site, in Phase 0), so skip it when it points here. Otherwise it keeps the station page link.
4. New `ListenerBadge` component ("N listening"), shown only when `online` and `listeners > 0`. `listeners` is public and can lag ~30 s. Place it next to the marquee/player; style to match.
5. Verify in devtools that exactly **one** request to the stream endpoint happens per 15 s, and none while the tab is hidden.
6. (Needs Phase 4) On `/Schedule`, highlight the event where `online && startAt ≤ now < endAt` with an `on-air` class and a small "ON AIR" label. The API can lag at handoffs, so don't require `status === 'running'`.
7. Tests: provider with fake timers (polling, visibility pause, error retention); PlayButton offline state.

**Acceptance criteria**
- [ ] `grep -rn "streams/koska-radio" src` matches only `src/lib/evenings.js`.
- [ ] No `setInterval` remains in the four consumer components.
- [ ] Network tab: one stream request per ~15 s across the whole app; zero while hidden.
- [ ] Play/stop works online, and the next play reconnects live; button is in a clear off-air state when offline.
- [ ] `grep -rn "media.evenings.co" src` matches nothing, or only the documented fallback.
- [ ] Polling never re-sets `audio.src` (test: src unchanged across several polls while playing).

---

## Phase 9 — SMS signup on Home — *Priority 4*

> **Read first:** this is Step 3 in "Where we are and what's next".

**Goal:** §4.4, with a slot that can later hold an email form too.

**Prerequisites:** Phase 1. Answer to D5 / §9 Q6 (email list wanted?) is **not** required. Build the slot either way.

**Steps**
1. `src/SignupSlot.jsx`: a layout container placed centrally on Home (between `MainLayout` and `ArtistInfo`, unless the owner specifies otherwise), designed to hold one or two forms side by side (stacked on mobile).
2. `src/SmsSignup.jsx` (per decision **D6**; the default below assumes iframe + light):
   - render the **iframe** `https://evenings.fm/embed/koska-radio/sms` with the documented options as query params:
     `theme=light`, site colours (`accent`, `text`, `bg`, `border` …), and `heading`/`description`/`button`
     from `content.site.sms` if present, otherwise sensible defaults. Respect the limits: heading ≤ 80, description ≤ 200, button ≤ 30;
   - URL-encode values and set `title`, `loading="lazy"`, `width="100%"`, `height="190"` and `style="border:0"`;
   - no script injection, so there is nothing to re-initialise on route changes. Verify Home → Archive → Home anyway.
   - If D6 chooses the script variant instead, inject `https://evenings.fm/embed/sms.js` once, guarded, and document re-init behaviour on remount.
3. Don't hide or restyle the "Powered by Evenings.fm" line.
4. If the site has a CSP (check `netlify.toml` / `public/index.html`), allow `evenings.fm` for frames (and scripts, if the script variant is used).
5. Leave a clearly commented placeholder in `SignupSlot` for a future email form. Don't build one.

**Acceptance criteria**
- [ ] Form renders on Home in the D6 theme, matching site colours; survives route changes without duplicate forms or console errors.
- [ ] A test signup works end-to-end. **[HUMAN]** do this with a real phone number; the agent must not.

---

## Phase 10 — Media migration to Cloudinary and final documentation

> **Read first:** part of Step 2 in "Where we are and what's next", so it no longer waits for the other phases.

**Goal:** §6 and the remainder of §8: no media in git; docs reflect the new system.

**Prerequisites:** Phase 3; ideally after all feature phases so the docs are accurate.

**[HUMAN] first:**
- Create the Cloudinary account (free plan); note the **cloud name** (not secret).
- Create the `Website/` folder in Google Drive; compress the 24 MB homepage video (target < 10 MB) and upload the five assets in use to Cloudinary with stable public IDs, e.g. `koska/hero` (DoomscrollShort.mp4), `koska/waterfall` (waterfall.mp4), `koska/schedule-bg` (schedule_background.png), `koska/logo` (koska.webp), `koska/footer` (koska copy.jpg).
- Put those public IDs into the content store (`site.heroVideo` etc.).
- Upload the new page background, if you want one. The old SYSTM background was removed from every page on 2026-12-29 (its file is in git history). The site needs an **optional** `site.background` ID: no ID, no background.
- The agent may **prepare** re-encoded files and an `ffmpeg` command list in a scratch directory outside the repo, if you want help with this step.

**Agent steps**
1. `src/lib/cloudinary.js`: `imageUrl(publicId, opts)` and `videoUrl(publicId, opts)`, building delivery URLs with `f_auto,q_auto` (and width options) from `REACT_APP_CLOUDINARY_CLOUD_NAME`. The cloud name is public; no API secret is used anywhere in the frontend. No SDK dependency needed.
2. Replace every media reference with content-store IDs → Cloudinary URLs:
   - `MainLayout.jsx` (`/videos/DoomscrollShort.mp4`), `Setlist.jsx` (`/videos/waterfall.mp4`), `ArtistImage.jsx` (`schedule_background.png`), `App.jsx` logo (`koska.webp`), and any other import found via `grep -rn "images/\|/videos/" src`.
   - Keep a minimal fallback for tiny brand assets (the logo) **only if** you justify it; everything else must come from Cloudinary.
   - Add `poster` images and `preload="metadata"` on videos to cut bandwidth (helps the 25-credit budget).
3. Verify every page on a deploy preview, **then** delete `public/videos/` and `src/images/` (except any justified fallback) in a separate commit. Remove the now-unused `/videos/*` header rule from `netlify.toml`.
4. Report the Cloudinary bandwidth estimate: asset sizes × expected monthly page views vs. 25 credits.
5. **Docs:** update `CLAUDE.md` (the single agent/developer guide) to reflect the new routes (§7), data flow (evenings / functions / content store / Cloudinary), all three functions and their caching, env vars (`EVENINGS_API_KEY`, `FIRST_SHOW_DATE`, `REACT_APP_CLOUDINARY_CLOUD_NAME`), the content-editing workflow, and the "no content in git" rule. Move anything that's no longer true to its "Legacy" footnote.

**Acceptance criteria**
- [ ] `git ls-files | grep -Ei '\.(mp4|gif|png|jpe?g|webp)$'` returns nothing, or only the justified fallback.
- [ ] All pages render media from `res.cloudinary.com` on the deploy preview.
- [ ] Docs match the code (a reviewer can follow them to edit content without reading source).

---

## Final check after all phases (for the reviewer)

- [ ] arch-doc §2 problems table: every row resolved.
- [ ] Content edit test: change a showcase description in the blob → visible on site within ~5 min, **no deploy**.
- [ ] Schedule test: schedule a public test event in evenings → appears on `/Schedule`; after it ends → appears in `/Archive` (and its showcase, if inside a showcase window) with no manual step.
- [ ] Repo size is down substantially (`git count-objects -vH`). History still holds the old media; rewriting history is a separate, explicit decision.
- [ ] Netlify credit usage checked against §9 Q5 once it's answered.
