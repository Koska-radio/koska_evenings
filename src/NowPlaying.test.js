import { act, fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import { POLL_INTERVAL_MS } from "./NowPlayingProvider";

// See App.test.js: the real axios can't be loaded by Jest 27.
jest.mock("axios", () => ({ get: () => Promise.resolve({ data: [] }) }));

const STREAM_URL = "https://stream.test/live";
const live = {
  online: true,
  name: "Night Show w/ Guest",
  host: null,
  description: "Tracklist",
  image: "https://cdn.test/a.jpg",
  url: "https://koskaradio.net",
  streamUrl: STREAM_URL,
  listeners: 7,
};
const offline = { ...live, online: false, name: "Old name", listeners: 0 };

const originalFetch = global.fetch;
let stream;
let events;
let visibility;
let setSrc;

const streamCalls = () =>
  global.fetch.mock.calls.filter(([url]) => url.includes("/streams/")).length;
const advance = (ms) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const renderApp = async (path = "/") => {
  window.history.pushState({}, "", path);
  const view = render(<App />);
  await advance(0);
  return view;
};
const setVisibility = (value) =>
  act(async () => {
    visibility = value;
    document.dispatchEvent(new Event("visibilitychange"));
  });

beforeEach(() => {
  jest.useFakeTimers();
  stream = live;
  events = [];
  visibility = "visible";
  jest
    .spyOn(document, "visibilityState", "get")
    .mockImplementation(() => visibility);
  jest.spyOn(console, "error").mockImplementation(() => {});
  const media = window.HTMLMediaElement.prototype;
  jest.spyOn(media, "play").mockImplementation(() => Promise.resolve());
  jest.spyOn(media, "pause").mockImplementation(() => {});
  jest.spyOn(media, "load").mockImplementation(() => {});
  setSrc = jest.spyOn(media, "src", "set");
  global.fetch = jest.fn(async (url) => {
    if (url.includes("/streams/") && !stream) throw new Error("raw reason");
    let body = [];
    if (url.includes("/streams/")) body = stream;
    if (url.includes("/events")) body = events;
    return { ok: true, status: 200, json: async () => body };
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test("one poll serves the whole app and pauses while the tab is hidden", async () => {
  await renderApp();
  expect(streamCalls()).toBe(1);
  await advance(POLL_INTERVAL_MS);
  expect(streamCalls()).toBe(2);

  await setVisibility("hidden");
  await advance(POLL_INTERVAL_MS * 4);
  expect(streamCalls()).toBe(2);

  await setVisibility("visible");
  expect(streamCalls()).toBe(3);
  await advance(POLL_INTERVAL_MS);
  expect(streamCalls()).toBe(4);
});

test("shows what's on air, and keeps it when a poll fails", async () => {
  await renderApp();
  expect(screen.getByRole("status")).toHaveTextContent("Night Show");
  expect(screen.getByText("w/ Guest")).toBeInTheDocument();
  expect(screen.getByText("7 listening")).toBeInTheDocument();
  expect(screen.getByText("Tracklist")).toBeInTheDocument();

  stream = null;
  await advance(POLL_INTERVAL_MS);
  expect(screen.getByRole("status")).toHaveTextContent("Night Show");
});

test("off air: both buttons are disabled and old text is hidden", async () => {
  stream = offline;
  const { container } = await renderApp();
  const buttons = screen.getAllByRole("button", { name: "Off air" });
  expect(buttons).toHaveLength(2);
  buttons.forEach((button) => expect(button).toBeDisabled());
  expect(container).not.toHaveTextContent("Old name");
  expect(container).not.toHaveTextContent("Tracklist");
  expect(container).not.toHaveTextContent("listening");
});

test("shows a friendly message when the station can't be reached", async () => {
  stream = null;
  const { container } = await renderApp();
  expect(screen.getByRole("status")).toHaveTextContent("can't reach");
  expect(container).not.toHaveTextContent("raw reason");
});

test("both buttons control one <audio>, which polls and page changes leave alone", async () => {
  const { container } = await renderApp();
  const audio = container.querySelector("audio");
  expect(container.querySelectorAll("audio")).toHaveLength(1);

  const [header, home] = screen.getAllByRole("button", { name: "Play" });
  fireEvent.click(home);
  fireEvent(audio, new Event("playing"));
  expect(header).toHaveAccessibleName("Stop");
  expect(home).toHaveAccessibleName("Stop");

  stream = { ...live, name: "Next show", streamUrl: "https://stream.test/2" };
  await advance(POLL_INTERVAL_MS * 3);
  fireEvent.click(screen.getByRole("link", { name: "Schedule" }));
  await advance(0);
  expect(container.querySelector("audio")).toBe(audio);
  expect(setSrc.mock.calls).toEqual([[STREAM_URL]]);

  fireEvent.click(screen.getByRole("button", { name: "Stop" }));
  expect(audio).not.toHaveAttribute("src");
  expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
});

test("shows Reconnecting… when the stream drops", async () => {
  const { container } = await renderApp();
  fireEvent.click(screen.getAllByRole("button", { name: "Play" })[0]);
  const audio = container.querySelector("audio");
  fireEvent(audio, new Event("playing"));
  fireEvent(audio, new Event("error"));
  expect(screen.getByRole("status")).toHaveTextContent("Reconnecting…");
});

test("the Schedule marks the running show only while the station is on air", async () => {
  const at = (hours) => new Date(Date.now() + hours * 3600e3).toISOString();
  events = [
    { id: "a", title: "Now", startAt: at(-1), endAt: at(1) },
    { id: "b", title: "Later", startAt: at(1), endAt: at(2) },
  ];
  await renderApp("/Schedule");
  const label = screen.getByText("ON AIR");
  expect(label.closest("li")).toHaveTextContent("Now");
  expect(screen.getAllByText("ON AIR")).toHaveLength(1);

  stream = offline;
  await advance(POLL_INTERVAL_MS);
  expect(screen.queryByText("ON AIR")).not.toBeInTheDocument();
});

test("the cover shows the current image and opens the evenings player", async () => {
  await renderApp();
  const cover = screen.getByRole("link", { name: /Listen on Evenings/ });
  const image = () => cover.querySelector("img");
  expect(cover).toHaveAttribute("href", "https://evenings.fm/koska-radio");
  expect(image()).toHaveAttribute("src", live.image);

  stream = offline;
  await advance(POLL_INTERVAL_MS);
  expect(image()).not.toHaveAttribute("src", live.image);
});
