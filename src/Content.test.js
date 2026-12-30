import { act, render, screen } from "@testing-library/react";
import App from "./App";

// See App.test.js: the real axios can't be loaded by Jest 27.
jest.mock("axios", () => ({ get: () => Promise.resolve({ data: [] }) }));

const originalFetch = global.fetch;
let content;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
  window.history.pushState({}, "", "/");
  global.fetch = jest.fn((url) => {
    if (url.includes("koska-content.json")) return content();
    const stream = { online: false };
    return Promise.resolve({ ok: true, json: async () => stream });
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const file = (body) => () =>
  Promise.resolve({ ok: true, json: async () => body });
const renderApp = async () => {
  const view = render(<App />);
  await act(async () => {});
  return view;
};

test("shows the content file, and never the built-in text first", async () => {
  content = file({
    background: "",
    offAirCover: "https://img.test/off.png",
    showcase: { title: "New showcase", text: ["Hello"] },
  });
  const { container } = render(<App />);
  expect(screen.queryByText(/SYSTM/)).not.toBeInTheDocument();
  await act(async () => {});
  expect(screen.getByText("New showcase")).toBeInTheDocument();
  expect(screen.queryByText(/SYSTM|Find them/)).not.toBeInTheDocument();
  expect(container.querySelector(".page-background")).toBeNull();
  const cover = container.querySelector(".home-player-image img");
  expect(cover).toHaveAttribute("src", "https://img.test/off.png");
  expect(cover).not.toHaveClass("offline-image");
});

test.each([
  [
    "is missing",
    () => Promise.resolve({ ok: false, status: 404, json: async () => ({}) }),
  ],
  [
    "is not valid JSON",
    () =>
      Promise.resolve({
        ok: true,
        json: () => Promise.reject(new SyntaxError()),
      }),
  ],
])("falls back to the built-in content when the file %s", async (_, answer) => {
  content = answer;
  const { container } = await renderApp();
  expect(screen.getByText(/SYSTM collective/)).toBeInTheDocument();
  expect(container.querySelector(".page-background")).not.toBeNull();
});

test("stops waiting for a slow file", async () => {
  global.fetch = jest.fn(
    (_, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      ),
  );
  await renderApp();
  expect(screen.queryByText(/SYSTM/)).not.toBeInTheDocument();
  await act(async () => {
    jest.advanceTimersByTime(4000);
  });
  expect(screen.getByText(/SYSTM collective/)).toBeInTheDocument();
});

test("shows one signup form with the texts from the file", async () => {
  content = file({ sms: { heading: "Text me", description: "50% & more" } });
  await renderApp();
  expect(screen.getByRole("heading", { name: "Text me" })).toBeInTheDocument();
  const { origin, pathname, searchParams } = new URL(
    screen.getByTitle("Subscribe via SMS").src,
  );
  expect(origin + pathname).toBe("https://evenings.fm/embed/koska-radio/sms");
  expect(searchParams.get("theme")).toBe("light");
  expect(searchParams.get("description")).toBe("50% & more");
});

test("sms: null hides the signup form", async () => {
  content = file({ sms: null });
  await renderApp();
  expect(screen.getByText(/SYSTM collective/)).toBeInTheDocument();
  expect(screen.queryByTitle("Subscribe via SMS")).not.toBeInTheDocument();
});
