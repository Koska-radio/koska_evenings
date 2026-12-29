import { render, screen } from "@testing-library/react";
import Schedule from "./Schedule";

const originalFetch = global.fetch;
const reply = (body) =>
  Promise.resolve({ ok: true, status: 200, json: async () => body });

const mockFetch = ({ events, tracks }) => {
  global.fetch = jest.fn((url) =>
    url.includes("/events") ? events() : tracks(),
  );
};

const upcoming = () => {
  const start = Date.now() + 60 * 60 * 1000;
  return {
    id: "a",
    title: "Show w/ Guest",
    host: null,
    image: "https://cdn.test/a.jpg",
    startAt: new Date(start).toISOString(),
    endAt: new Date(start + 1000).toISOString(),
    url: "https://evenings.fm/e/a",
  };
};

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test("shows an empty state", async () => {
  mockFetch({ events: () => reply([]), tracks: () => reply([]) });
  render(<Schedule />);
  expect(await screen.findByText(/Nothing scheduled/)).toBeInTheDocument();
});

test("shows a friendly message, not the raw error, when events fail", async () => {
  mockFetch({
    events: () => Promise.reject(new Error("raw reason")),
    tracks: () => reply([]),
  });
  render(<Schedule />);
  expect(
    await screen.findByText(/couldn't load the schedule/),
  ).toBeInTheDocument();
  expect(screen.queryByText(/raw reason/)).not.toBeInTheDocument();
});

test("still shows shows and RSVP links when tracks fail", async () => {
  mockFetch({
    events: () => reply([upcoming()]),
    tracks: () => Promise.reject(new Error("down")),
  });
  render(<Schedule />);
  expect(await screen.findByText("Show w/ Guest")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /rsvp/ })).toHaveAttribute(
    "href",
    "https://evenings.fm/e/a",
  );
});
