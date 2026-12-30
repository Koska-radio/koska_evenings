import { fetchTracks, toMixes } from "./tracks";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

const reply = (body, ok = true, status = 200) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({ ok, status, json: async () => body }),
  );
};

test("fetches the raw list, unpublished tracks included", async () => {
  const tracks = [{ id: "1", published: false }];
  reply(tracks);
  const { signal } = new AbortController();
  await expect(fetchTracks(signal)).resolves.toEqual(tracks);
  expect(global.fetch).toHaveBeenCalledWith("/.netlify/functions/getTracks", {
    signal,
  });
});

test("rejects on an error or an answer that isn't a list", async () => {
  reply({ error: "API key not configured" }, false, 500);
  await expect(fetchTracks()).rejects.toThrow("API key not configured");
  reply({});
  await expect(fetchTracks()).rejects.toThrow("Expected a list");
});

test("mixes are the published tracks, linked to their evenings page", () => {
  const track = {
    id: "1",
    title: "Mix",
    listens: 3,
    image: "https://cdn.test/a.jpg",
    url: "https://www.instagram.com/artist",
    published: true,
  };
  expect(toMixes([track, { ...track, id: "2", published: false }])).toEqual([
    {
      id: "1",
      title: "Mix",
      listens: 3,
      cover: "https://cdn.test/a.jpg",
      link: "https://evenings.fm/koska-radio/tracks/1",
    },
  ]);
});
