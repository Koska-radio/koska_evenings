import { artistLink, buildSchedule, findTrack } from "./schedule";

const now = new Date("2027-01-01T12:00:00Z");
const event = (over) => ({
  id: "a",
  title: "Show w/ Guest",
  host: null,
  description: "Text",
  image: "https://cdn.test/a.jpg",
  startAt: "2027-01-01T14:00:00.000Z",
  endAt: "2027-01-01T15:00:00.000Z",
  url: "https://evenings.fm/e/a",
  ...over,
});

test("maps an event plus its track to a schedule row", () => {
  const tracks = [
    {
      title: "Renamed",
      image: "https://cdn.test/a.jpg",
      tags: ["jazz #ambient"],
      url: "https://www.instagram.com/guest/",
    },
  ];
  expect(buildSchedule([event()], tracks, now)).toEqual([
    {
      day: "2027-01-01",
      header: "Friday 1 January",
      items: [
        {
          key: "a-2027-01-01T14:00:00.000Z-2027-01-01T15:00:00.000Z",
          time: "15:00–16:00",
          title: "Show",
          artist: "Guest",
          description: "Text",
          image: "https://cdn.test/a.jpg",
          genres: "jazz, ambient",
          links: {
            instagram: "https://www.instagram.com/guest/",
            rsvp: "https://evenings.fm/e/a",
          },
        },
      ],
    },
  ]);
});

test("works without tracks and strips filename titles", () => {
  const [{ items }] = buildSchedule(
    [event({ title: "Mix.mp3", url: null })],
    [],
    now,
  );
  expect(items[0]).toMatchObject({
    title: "Mix",
    artist: "",
    genres: "",
    links: {},
  });
});

test("drops ended shows, keeps running ones, sorts and groups by Brussels day", () => {
  const at = (id, startAt, endAt) => event({ id, title: id, startAt, endAt });
  const days = buildSchedule(
    [
      at(
        "next day in Brussels",
        "2027-01-01T23:30:00.000Z",
        "2027-01-02T00:30:00.000Z",
      ),
      at("tonight", "2027-01-01T19:00:00.000Z", "2027-01-01T20:00:00.000Z"),
      at("running", "2027-01-01T11:00:00.000Z", "2027-01-01T13:00:00.000Z"),
      at("ended", "2027-01-01T10:00:00.000Z", "2027-01-01T12:00:00.000Z"),
    ],
    [],
    now,
  );
  expect(
    days.map(({ day, items }) => [day, items.map((i) => i.title)]),
  ).toEqual([
    ["2027-01-01", ["running", "tonight"]],
    ["2027-01-02", ["next day in Brussels"]],
  ]);
});

test("each week of a repeating show is its own row", () => {
  const days = buildSchedule(
    [
      event(),
      event({
        startAt: "2027-01-08T14:00:00.000Z",
        endAt: "2027-01-08T15:00:00.000Z",
      }),
    ],
    [],
    now,
  );
  expect(new Set(days.flatMap((d) => d.items.map((i) => i.key))).size).toBe(2);
});

test("findTrack prefers the cover, falls back to the title, never matches blanks", () => {
  const byTitle = { title: "show w/ guest.mp3", image: null };
  const byImage = { title: "Other", image: "https://cdn.test/a.jpg" };
  expect(findTrack(event(), [byTitle, byImage])).toBe(byImage);
  expect(findTrack(event(), [byTitle])).toBe(byTitle);
  expect(
    findTrack(event({ image: null, title: null }), [
      { image: null, title: null },
    ]),
  ).toBeUndefined();
});

test.each([
  [
    "https://www.instagram.com/x/",
    { instagram: "https://www.instagram.com/x/" },
  ],
  ["soundcloud.com/x", { soundcloud: "https://soundcloud.com/x" }],
  ["https://artist.example/", { website: "https://artist.example/" }],
  ["https://evenings.fm/koska-radio/tracks/1", {}],
  ["javascript:alert(1)", {}],
  ["", {}],
  [null, {}],
])("artistLink(%p) is %p", (url, expected) => {
  expect(artistLink(url)).toEqual(expected);
});
