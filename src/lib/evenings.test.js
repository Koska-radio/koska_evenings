import {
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

const originalFetch = global.fetch;

const respond = (body, { status = 200 } = {}) =>
  global.fetch.mockResolvedValue({
    ok: status < 400,
    status,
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

  test("throws the API's `error` text, never `title`", async () => {
    respond({ title: "Slow down", error: "Rate limited" }, { status: 429 });
    await expect(fetchJson("https://x.test")).rejects.toThrow("Rate limited");

    respond({ title: "Oops" }, { status: 500 });
    await expect(fetchJson("https://x.test")).rejects.toThrow(
      "Request failed (500)",
    );
  });

  test("handles a non-JSON error body", async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => JSON.parse("<html>"),
    });
    await expect(fetchJson("https://x.test")).rejects.toThrow(
      "Request failed (502)",
    );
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

  test("upcomingWindow starts 6 h early and spans exactly 45 days", () => {
    // Spans the late-March DST change: the window is absolute time.
    const window = upcomingWindow(new Date("2026-03-20T12:00:00Z"));
    expect(window.start.toISOString()).toBe("2026-03-20T06:00:00.000Z");
    expect(window.end.toISOString()).toBe("2026-05-04T06:00:00.000Z");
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

  test("normalizeEvent fills in empty text and keeps everything else", () => {
    const times = {
      startAt: "2026-07-07T20:00:00.000Z",
      endAt: "2026-07-07T22:00:00.000Z",
    };
    expect(
      normalizeEvent({
        id: "a",
        title: " ",
        host: null,
        description: null,
        ...times,
      }),
    ).toEqual({
      id: "a",
      title: "Untitled show",
      host: "",
      description: "",
      ...times,
    });

    const full = {
      id: "b",
      title: "Show w/ Guest.mp3",
      host: "Guest",
      description: "Text",
      recurrence: "weekly",
      url: "https://evenings.fm/e/b",
      ...times,
    };
    expect(normalizeEvent(full)).toEqual(full);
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
