import { CONNECT_TIMEOUT_MS, createPlayer, RETRY_DELAYS_MS } from "./player";

const URL_A = "https://stream.test/a";
const live = { online: true, streamUrl: URL_A };

let audio;
let sources;
let getStream;
let player;
let status;

// Lets pending promises settle without real timers.
const flush = async () => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};
const advance = async (ms) => {
  jest.advanceTimersByTime(ms);
  await flush();
};
const fire = (type) => audio.dispatchEvent(new Event(type));

beforeEach(() => {
  jest.useFakeTimers();
  sources = [];
  audio = new EventTarget();
  Object.defineProperty(audio, "src", { set: (url) => sources.push(url) });
  audio.ended = false;
  audio.play = jest.fn(() => Promise.resolve());
  audio.pause = jest.fn();
  audio.load = jest.fn();
  audio.removeAttribute = jest.fn();
  getStream = jest.fn(async () => live);
  status = "stopped";
  player = createPlayer({
    audio,
    getStream: () => getStream(),
    onStatus: (next) => {
      status = next;
    },
  });
});

afterEach(() => {
  player.destroy();
  jest.useRealTimers();
});

const startPlaying = () => {
  player.play(URL_A);
  fire("playing");
};

test("plays, then disconnects on stop so the next play is live", () => {
  player.play(URL_A);
  expect(status).toBe("loading");
  expect(audio.play).toHaveBeenCalledTimes(1);
  fire("playing");
  expect(status).toBe("playing");

  player.stop();
  expect(status).toBe("stopped");
  expect(audio.removeAttribute).toHaveBeenCalledWith("src");
  expect(audio.load).toHaveBeenCalled();

  player.play(URL_A);
  expect(sources).toEqual([URL_A, URL_A]);
});

test.each(["ended", "error"])("reconnects after `%s`", async (type) => {
  startPlaying();
  fire(type);
  expect(status).toBe("reconnecting");
  await advance(RETRY_DELAYS_MS[0] - 1);
  expect(getStream).not.toHaveBeenCalled();

  getStream = jest.fn(async () => ({ online: true, streamUrl: "new" }));
  await advance(1);
  expect(getStream).toHaveBeenCalledTimes(1);
  expect(sources).toEqual([URL_A, "new"]);
  fire("playing");
  expect(status).toBe("playing");
});

test.each([
  ["off air", async () => ({ online: false })],
  ["unreachable", () => Promise.reject(new Error("down"))],
])("gives up when the station stays %s", async (_, answer) => {
  getStream = jest.fn(answer);
  startPlaying();
  fire("ended");
  for (const delay of RETRY_DELAYS_MS) {
    expect(status).toBe("reconnecting");
    await advance(delay);
  }
  expect(status).toBe("stopped");
  expect(getStream).toHaveBeenCalledTimes(RETRY_DELAYS_MS.length);
  expect(sources).toEqual([URL_A]);
});

test("a stream that starts and drops at once is not retried forever", async () => {
  startPlaying();
  for (const delay of RETRY_DELAYS_MS) {
    fire("error");
    await advance(delay);
    fire("playing");
  }
  fire("error");
  expect(status).toBe("stopped");
});

test("a long stable connection earns a fresh set of retries", async () => {
  startPlaying();
  for (let i = 0; i < RETRY_DELAYS_MS.length + 2; i += 1) {
    await advance(60000);
    fire("error");
    expect(status).toBe("reconnecting");
    await advance(RETRY_DELAYS_MS[0]);
    fire("playing");
  }
  expect(status).toBe("playing");
});

test("stop cancels a waiting retry, and one already checking the status", async () => {
  startPlaying();
  fire("error");
  player.stop();
  await advance(60000);
  expect(getStream).not.toHaveBeenCalled();

  let answer;
  getStream = jest.fn(() => new Promise((resolve) => (answer = resolve)));
  startPlaying();
  fire("error");
  await advance(RETRY_DELAYS_MS[0]);
  player.stop();
  answer(live);
  await flush();
  expect(status).toBe("stopped");
  expect(audio.play).toHaveBeenCalledTimes(2);
});

test("a connection that never starts or never recovers is retried", async () => {
  player.play(URL_A);
  await advance(CONNECT_TIMEOUT_MS);
  expect(status).toBe("reconnecting");

  startPlaying();
  fire("waiting");
  expect(status).toBe("loading");
  await advance(CONNECT_TIMEOUT_MS);
  expect(status).toBe("reconnecting");
});

test("a failed play() and its error event count as one failure", async () => {
  audio.play = jest.fn(() => Promise.reject(new Error("404")));
  player.play(URL_A);
  fire("error");
  await flush();
  expect(status).toBe("reconnecting");
  await advance(RETRY_DELAYS_MS[0]);
  expect(getStream).toHaveBeenCalledTimes(1);
});

test("does not retry when the browser blocks playback", async () => {
  const blocked = Object.assign(new Error(), { name: "NotAllowedError" });
  audio.play = jest.fn(() => Promise.reject(blocked));
  player.play(URL_A);
  await flush();
  expect(status).toBe("stopped");
});

test("a pause from media keys stops; the one before `ended` does not", () => {
  startPlaying();
  fire("pause");
  expect(status).toBe("stopped");

  startPlaying();
  audio.ended = true;
  fire("pause");
  expect(status).toBe("playing");
});
