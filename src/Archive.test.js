import { act, render, screen } from "@testing-library/react";
import Archive from "./Archive";

const originalFetch = global.fetch;

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

const renderArchive = async (answer) => {
  global.fetch = jest.fn(answer);
  const view = render(<Archive />);
  await act(async () => {});
  return view;
};

test("shows a card per published mix, linked to evenings", async () => {
  const track = { title: "Mix", listens: 3, image: "https://cdn.test/a.jpg" };
  const { container } = await renderArchive(async () => ({
    ok: true,
    json: async () => [
      { ...track, id: "1", published: true },
      { ...track, id: "2", title: "Not aired yet", published: false },
    ],
  }));
  expect(container.querySelectorAll(".track-item")).toHaveLength(1);
  expect(screen.getByText("3 plays")).toBeInTheDocument();
  expect(screen.getByAltText("Mix")).toHaveAttribute("src", track.image);
  expect(screen.getByRole("link", { name: "▶" })).toHaveAttribute(
    "href",
    "https://evenings.fm/koska-radio/tracks/1",
  );
});

test("shows an error, not the raw reason, when loading fails", async () => {
  await renderArchive(() => Promise.reject(new Error("raw reason")));
  expect(screen.getByText(/Failed to load tracks/)).toBeInTheDocument();
  expect(screen.queryByText(/raw reason/)).not.toBeInTheDocument();
});

test("cancels loading when the page is left", async () => {
  const { unmount } = await renderArchive(() => new Promise(() => {}));
  const { signal } = global.fetch.mock.calls[0][1];
  unmount();
  expect(signal.aborted).toBe(true);
});
