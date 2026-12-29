import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { fetchStreamStatus, splitTitle, stripAudioExt } from "./lib/evenings";

export const POLL_INTERVAL_MS = 15000;

const OFFLINE = {
  online: false,
  name: "",
  host: "",
  description: "",
  image: null,
  url: null,
  listeners: 0,
};

const NowPlayingContext = createContext({
  ...OFFLINE,
  loading: true,
  error: false,
});

/**
 * What's on air: { online, name, host, description, image, url, streamUrl,
 * listeners, loading, error, refresh }. `error` is only true while there is
 * nothing to show: one failed poll keeps the last good values.
 */
export const useNowPlaying = () => useContext(NowPlayingContext);

// Off air, the API keeps sending old text, so it is dropped here once.
function toNowPlaying(stream) {
  if (stream.online !== true) {
    return { ...OFFLINE, streamUrl: stream.streamUrl };
  }
  const { show, host } = splitTitle(stripAudioExt(stream.name), stream.host);
  return {
    online: true,
    name: show || "Koska Radio",
    host,
    description: stream.description?.trim() || "",
    image: stream.image,
    url: stream.url,
    streamUrl: stream.streamUrl,
    listeners: stream.listeners ?? 0,
  };
}

export function NowPlayingProvider({ children }) {
  const [stream, setStream] = useState(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async (signal) => {
    const next = toNowPlaying(await fetchStreamStatus(signal));
    if (!signal?.aborted) {
      setStream(next);
      setFailed(false);
    }
    return next;
  }, []);

  useEffect(() => {
    let interval = null;
    let controller = null;

    const poll = () => {
      controller?.abort(); // a slow answer must not overwrite a newer one
      controller = new AbortController();
      const { signal } = controller;
      refresh(signal).catch((err) => {
        if (signal.aborted) return;
        console.error("Error fetching stream status:", err);
        setFailed(true);
      });
    };

    const update = () => {
      clearInterval(interval);
      if (document.visibilityState === "hidden") return;
      poll();
      interval = setInterval(poll, POLL_INTERVAL_MS);
    };

    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      clearInterval(interval);
      controller?.abort();
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      ...(stream ?? OFFLINE),
      loading: !stream && !failed,
      error: !stream && failed,
      refresh,
    }),
    [stream, failed, refresh],
  );

  return (
    <NowPlayingContext.Provider value={value}>
      {children}
    </NowPlayingContext.Provider>
  );
}
