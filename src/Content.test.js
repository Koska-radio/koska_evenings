import { act, render, screen } from "@testing-library/react";
import App from "./App";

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

test("shows the content file, and never the built-in content first", async () => {
  content = file({
    background: "",
    logo: "https://img.test/logo.png",
    offAirCover: "https://img.test/off.png",
    showcase: { title: "New showcase", text: ["Hello"] },
  });
  const { container } = render(<App />);
  expect(container.querySelector(".page-background")).toBeNull();
  expect(screen.queryByAltText("Koska Logo")).not.toBeVisible();
  await act(async () => {});
  expect(screen.getByAltText("Koska Logo")).toBeVisible();
  expect(screen.getByText("New showcase")).toBeInTheDocument();
  expect(screen.queryByText(/Find them/)).not.toBeInTheDocument();
  expect(container.querySelector(".page-background")).toBeNull();
  const cover = container.querySelector(".home-player-image img");
  expect(cover).toHaveAttribute("src", "https://img.test/off.png");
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
  expect(container.querySelector(".page-background")).not.toBeNull();
  expect(container.querySelector(".home-player-image img").src).toMatch(
    /^https:\/\/res\.cloudinary\.com\//,
  );
  expect(container.querySelector(".artist-section")).toBeNull();
});

test("stops waiting for a slow file", async () => {
  global.fetch = jest.fn(
    (_, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      ),
  );
  const { container } = await renderApp();
  expect(container.querySelector(".page-background")).toBeNull();
  await act(async () => {
    jest.advanceTimersByTime(4000);
  });
  expect(container.querySelector(".page-background")).not.toBeNull();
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
  const { container } = await renderApp();
  expect(container.querySelector(".page-background")).not.toBeNull();
  expect(screen.queryByTitle("Subscribe via SMS")).not.toBeInTheDocument();
});
