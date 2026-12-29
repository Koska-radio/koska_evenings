import {
  EveningsApiError,
  eventKey,
  fetchEvent,
  fetchEvents,
  fetchJson,
  fetchStreamStatus,
  normalizeEvent,
  parseTags,
  splitTitle,
  stripAudioExt,
  upcomingWindow,
} from "./evenings";

const DAY_MS = 24 * 60 * 60 * 1000;
const originalFetch = global.fetch;

const respond = (body, { status = 200, headers = {} } = {}) =>
  global.fetch.mockResolvedValue({
    ok: status < 400,
    status,
    headers: { get: (name) => headers[name] ?? null },
    json: async () => body,
  });

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe("fetchJson", () => {
  test("returns the parsed body and passes the signal on", async () => {
    respond({ online: true });
    const { signal } = new AbortController();
    await expect(fetchJson("https://x.test", { signal })).resolves.toEqual({
      online: true,
    });
    expect(global.fetch).toHaveBeenCalledWith("https://x.test", { signal });
  });

  test("throws a typed error with status, `error` text and retryAfter", async () => {
    respond(
      { title: "Slow down", message: "nope", error: "Rate limited" },
      { status: 429, headers: { "Retry-After": "12" } },
    );
    const err = await fetchJson("https://x.test").catch((e) => e);
    expect(err).toBeInstanceOf(EveningsApiError);
    expect(err).toMatchObject({
      message: "Rate limited",
      status: 429,
      retryAfter: 12,
    });
  });

  test("never falls back to `title`; a missing Retry-After is null", async () => {
    respond({ title: "Oops" }, { status: 500 });
    await expect(fetchJson("https://x.test")).rejects.toMatchObject({
      message: "Request failed with status 500",
      status: 500,
      retryAfter: null,
    });
  });

  test("handles a non-JSON error body", async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => null },
      json: async () => JSON.parse("<html>"),
    });
    await expect(fetchJson("https://x.test")).rejects.toMatchObject({
      name: "EveningsApiError",
      status: 502,
    });
  });

  test("lets an abort through, even while reading an error body", async () => {
    const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
    global.fetch.mockRejectedValueOnce(abort);
    await expect(fetchJson("https://x.test")).rejects.toBe(abort);

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      headers: { get: () => null },
      json: () => Promise.reject(abort),
    });
    await expect(fetchJson("https://x.test")).rejects.toBe(abort);
  });
});

describe("endpoints", () => {
  test("stream status and single event use the documented paths", async () => {
    respond({});
    const { signal } = new AbortController();
    await fetchStreamStatus(signal);
    await fetchEvent("abc123", signal);
    expect(global.fetch.mock.calls).toEqual([
      ["https://api.evenings.co/v1/streams/koska-radio/public", { signal }],
      ["https://api.evenings.co/v1/events/abc123", { signal }],
    ]);
  });

  test("fetchEvents sends full ISO timestamps", async () => {
    respond([]);
    const { signal } = new AbortController();
    await fetchEvents({
      start: new Date("2026-12-28T00:00:00Z"),
      end: new Date("2027-01-12T23:59:59Z"),
      signal,
    });
    const [requested, options] = global.fetch.mock.calls[0];
    const url = new URL(requested);
    expect(url.origin + url.pathname).toBe(
      "https://api.evenings.co/v1/stations/koska-radio/events",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      startDate: "2026-12-28T00:00:00.000Z",
      endDate: "2027-01-12T23:59:59.000Z",
    });
    expect(options.signal).toBe(signal);
  });

  test("fetchEvents rejects bad windows without calling the API", async () => {
    const start = new Date("2026-12-28T00:00:00Z");
    const after = (ms) => new Date(start.getTime() + ms);
    await expect(
      fetchEvents({ start, end: after(45 * DAY_MS + 1) }),
    ).rejects.toThrow("longer than 45 days");
    await expect(fetchEvents({ start, end: after(-1) })).rejects.toThrow(
      "ends before it starts",
    );
    await expect(fetchEvents({ start, end: new Date("x") })).rejects.toThrow(
      "Invalid",
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("upcomingWindow starts 6 h early and is accepted by fetchEvents", async () => {
    respond([]);
    // Spans the late-March DST change: the window is absolute time.
    const window = upcomingWindow(new Date("2026-03-20T12:00:00Z"));
    expect(window.start.toISOString()).toBe("2026-03-20T06:00:00.000Z");
    expect(window.end.toISOString()).toBe("2026-05-04T06:00:00.000Z");
    await expect(fetchEvents(window)).resolves.toEqual([]);
  });
});

describe("events", () => {
  test("occurrences of a weekly series get distinct keys", () => {
    const occurrences = [7, 14, 21].map((day) => ({
      id: "abc",
      startAt: `2026-07-${String(day).padStart(2, "0")}T20:00:00.000Z`,
      endAt: `2026-07-${String(day).padStart(2, "0")}T22:00:00.000Z`,
    }));
    expect(new Set(occurrences.map(eventKey)).size).toBe(3);
    expect(eventKey(occurrences[0])).toBe(
      "abc-2026-07-07T20:00:00.000Z-2026-07-07T22:00:00.000Z",
    );
  });

  test("normalizeEvent fills in empty fields and drops undocumented ones", () => {
    const times = {
      startAt: "2026-07-07T20:00:00.000Z",
      endAt: "2026-07-07T22:00:00.000Z",
    };
    expect(
      normalizeEvent({
        id: "abc",
        title: " ",
        host: null,
        description: null,
        image: "",
        status: "scheduled",
        internal: 1,
        ...times,
      }),
    ).toEqual({
      id: "abc",
      title: "Untitled show",
      host: "",
      description: "",
      image: null,
      timezone: "Europe/Brussels",
      recurrence: "none",
      status: "scheduled",
      url: null,
      ...times,
    });
  });

  test("normalizeEvent keeps documented values", () => {
    const event = {
      id: "abc",
      title: "Show w/ Guest.mp3",
      host: "Guest",
      description: "Text",
      image: "https://cdn.test/a.jpg",
      startAt: "2026-07-07T20:00:00.000Z",
      endAt: "2026-07-07T22:00:00.000Z",
      timezone: "Europe/London",
      recurrence: "weekly",
      status: "running",
      url: "https://evenings.fm/e/abc",
    };
    expect(normalizeEvent(event)).toEqual(event);
  });
});

test.each([
  ["ShowName.mp3", "ShowName"],
  ["Show 07.07.WAV", "Show 07.07"],
  ["a.aif", "a"],
  ["a.aiff", "a"],
  ["a.m4a", "a"],
  ["a.flac", "a"],
  ["a.ogg", "a"],
  ["a.webm", "a"],
  ["The .mp3 hour", "The .mp3 hour"],
  [null, ""],
])("stripAudioExt(%p) is %p", (title, expected) => {
  expect(stripAudioExt(title)).toBe(expected);
});

test.each([
  ["Show w/ Guest", null, "Show", "Guest"],
  ["Show W/ Guest", "", "Show", "Guest"],
  ["Tea w/ Milk w/ Guest", null, "Tea w/ Milk", "Guest"],
  ["Just a show", null, "Just a show", ""],
  ["Show w/ Guest", "guest ", "Show", "guest"],
  ["Show w/ A w/ B", "A w/ B", "Show", "A w/ B"],
  ["Show", "Resident", "Show", "Resident"],
  ["Show w/ Guest", "Resident", "Show w/ Guest", "Resident"],
  [null, null, "", ""],
])("splitTitle(%p, %p) is %p by %p", (title, host, show, resolvedHost) => {
  expect(splitTitle(title, host)).toEqual({ show, host: resolvedHost });
});

test.each([
  [["jazz #art rock #ambient"], ["jazz", "art rock", "ambient"]],
  [
    ["#jazz # ", "jazz", "late"],
    ["jazz", "late"],
  ],
  [[], []],
  [null, []],
])("parseTags(%p) is %p", (tags, expected) => {
  expect(parseTags(tags)).toEqual(expected);
});
