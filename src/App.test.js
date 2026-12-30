import { render, screen } from "@testing-library/react";
import App from "./App";

// axios 1.x is ESM at its "main" entry, which CRA 5's Jest 27 can't load.
// Always mock it with a factory so the real module is never required.
jest.mock("axios", () => ({ get: jest.fn(() => Promise.resolve({ data: [] })) }));

describe("App smoke test", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    // No real network in tests: stream polls get a promise that never settles,
    // so components stay in their loading state and no state updates fire.
    global.fetch = jest.fn(() => new Promise(() => {}));
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  test("renders the navbar links", () => {
    render(<App />);

    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Schedule" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Archive" })).toBeInTheDocument();
  });

  test("only calls the mocked network", () => {
    render(<App />);

    expect(global.fetch).toHaveBeenCalled();
    for (const [url] of global.fetch.mock.calls) {
      expect(url).toMatch(
        /^https:\/\/(api\.evenings\.co\/v1\/streams\/koska-radio\/public|res\.cloudinary\.com\/.+\/koska-content\.json)$/,
      );
    }
  });
});
