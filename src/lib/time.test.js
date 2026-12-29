import {
  brusselsDayKey,
  formatDayHeader,
  formatDuration,
  formatTimeRange,
  todayInBrussels,
} from "./time";

describe("formatTimeRange", () => {
  test.each([
    [
      "winter (UTC+1)",
      "2026-11-21T19:00:00.000Z",
      "2026-11-21T20:30:00.000Z",
      "20:00–21:30",
    ],
    [
      "summer (UTC+2)",
      "2026-07-07T18:00:00.000Z",
      "2026-07-07T20:00:00.000Z",
      "20:00–22:00",
    ],
    [
      "midnight is 00:00",
      "2026-11-21T22:00:00.000Z",
      "2026-11-21T23:00:00.000Z",
      "23:00–00:00",
    ],
    // 29 March 2026: 02:00 jumps to 03:00 at 01:00 UTC.
    [
      "spring DST change",
      "2026-03-29T00:30:00.000Z",
      "2026-03-29T01:30:00.000Z",
      "01:30–03:30",
    ],
    // 25 October 2026: 03:00 falls back to 02:00 at 01:00 UTC.
    [
      "autumn DST change",
      "2026-10-24T23:30:00.000Z",
      "2026-10-25T01:30:00.000Z",
      "01:30–02:30",
    ],
  ])("%s", (_name, startAt, endAt, expected) => {
    expect(formatTimeRange(startAt, endAt)).toBe(expected);
  });
});

describe("Brussels day", () => {
  test.each([
    [
      "starts before Brussels midnight, ends after UTC midnight",
      "2026-11-21T22:30:00.000Z",
      "2026-11-21",
      "Saturday 21 November",
    ],
    [
      "starts before UTC midnight, after Brussels midnight",
      "2026-11-21T23:30:00.000Z",
      "2026-11-22",
      "Sunday 22 November",
    ],
    [
      "last minute before the spring change day",
      "2026-03-28T22:59:00.000Z",
      "2026-03-28",
      "Saturday 28 March",
    ],
    [
      "first evening after the spring change",
      "2026-03-29T22:00:00.000Z",
      "2026-03-30",
      "Monday 30 March",
    ],
    [
      "start of the autumn change day",
      "2026-10-24T22:00:00.000Z",
      "2026-10-25",
      "Sunday 25 October",
    ],
    [
      "late evening of the autumn change day",
      "2026-10-25T22:30:00.000Z",
      "2026-10-25",
      "Sunday 25 October",
    ],
    [
      "crosses the year",
      "2026-12-31T23:00:00.000Z",
      "2027-01-01",
      "Friday 1 January",
    ],
  ])("%s", (_name, startAt, key, header) => {
    expect(brusselsDayKey(startAt)).toBe(key);
    expect(formatDayHeader(startAt)).toBe(header);
    expect(todayInBrussels(new Date(startAt))).toBe(key);
  });

  test("a weekly 20:00 show stays at 20:00 across the autumn change", () => {
    const weekly = ["2026-10-20T18:00:00.000Z", "2026-10-27T19:00:00.000Z"];
    expect(weekly.map(brusselsDayKey)).toEqual(["2026-10-20", "2026-10-27"]);
    for (const startAt of weekly) {
      expect(formatTimeRange(startAt, startAt)).toBe("20:00–20:00");
    }
  });
});

test.each([
  [7214, "2:00:14"],
  [3600, "1:00:00"],
  [3599.9, "59:59"],
  [65, "1:05"],
  [9, "0:09"],
  [0, "Duration unknown"],
  [null, "Duration unknown"],
  [undefined, "Duration unknown"],
])("formatDuration(%p) is %p", (seconds, expected) => {
  expect(formatDuration(seconds)).toBe(expected);
});
