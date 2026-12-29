// Plays the live stream through one <audio> element and reconnects when it
// drops. No React here: PlayerProvider owns the element and shows the status.
//
// Status: "stopped" | "loading" | "playing" | "reconnecting"

export const RETRY_DELAYS_MS = [3000, 6000, 12000, 24000];
// A connection that never starts, or never recovers, fires no event at all.
export const CONNECT_TIMEOUT_MS = 15000;
// Only a connection that lasted this long earns a fresh set of retries.
// Otherwise a stream that starts and drops at once would be retried forever.
const STABLE_MS = 30000;

/**
 * `getStream` must resolve to the current { online, streamUrl }. Retries ask
 * for it themselves, because polling is paused while the tab is hidden.
 */
export function createPlayer({ audio, getStream, onStatus }) {
  let status = "stopped";
  let connected = false; // the element has a source we want to hear
  let attempt = 0; // changes on every (dis)connect, so late promises are ignored
  let failures = 0;
  let playingSince = null;
  let timer = null; // the retry delay or the connect timeout, never both

  const setStatus = (next) => {
    if (next === status) return;
    status = next;
    onStatus(next);
  };

  const setTimer = (callback, delay) => {
    clearTimeout(timer);
    timer = setTimeout(callback, delay);
  };

  // Drops the connection completely. A paused live stream would resume behind.
  const disconnect = () => {
    clearTimeout(timer);
    attempt += 1;
    if (!connected) return;
    connected = false;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  const stop = () => {
    disconnect();
    setStatus("stopped");
  };

  const connect = (streamUrl) => {
    attempt += 1;
    const current = attempt;
    connected = true;
    playingSince = null;
    setTimer(fail, CONNECT_TIMEOUT_MS);
    audio.src = streamUrl;
    audio.play().catch((error) => {
      if (current !== attempt) return;
      // The browser refused, or something else paused it: retrying won't help.
      if (["NotAllowedError", "AbortError"].includes(error.name)) stop();
      else fail();
    });
  };

  const retry = async () => {
    attempt += 1;
    const current = attempt;
    setTimer(fail, CONNECT_TIMEOUT_MS);
    const stream = await getStream().catch(() => null);
    if (current !== attempt) return;
    if (stream?.online && stream.streamUrl) connect(stream.streamUrl);
    else fail();
  };

  function fail() {
    disconnect();
    if (playingSince && Date.now() - playingSince >= STABLE_MS) failures = 0;
    playingSince = null;
    if (failures === RETRY_DELAYS_MS.length) {
      stop();
      return;
    }
    setStatus("reconnecting");
    setTimer(retry, RETRY_DELAYS_MS[failures]);
    failures += 1;
  }

  const listeners = {
    playing: () => {
      if (!connected) return;
      clearTimeout(timer);
      playingSince = playingSince ?? Date.now();
      setStatus("playing");
    },
    // Ran out of audio: give it time to recover before reconnecting.
    waiting: () => {
      if (!connected || status !== "playing") return;
      setTimer(fail, CONNECT_TIMEOUT_MS);
      setStatus("loading");
    },
    // Headphone or media keys, or a phone call. Browsers also fire `pause`
    // just before `ended`, which is a drop and not a choice.
    pause: () => {
      if (connected && !audio.ended) stop();
    },
    ended: () => connected && fail(),
    error: () => connected && fail(),
  };
  Object.entries(listeners).forEach(([type, listener]) =>
    audio.addEventListener(type, listener),
  );

  return {
    /** Call this inside the click handler: browsers block it anywhere else. */
    play(streamUrl) {
      disconnect();
      failures = 0;
      setStatus("loading");
      connect(streamUrl);
    },
    stop,
    destroy() {
      stop();
      Object.entries(listeners).forEach(([type, listener]) =>
        audio.removeEventListener(type, listener),
      );
    },
  };
}
