import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPlayer } from "./lib/player";
import { useNowPlaying } from "./NowPlayingProvider";

const PlayerContext = createContext({ status: "stopped", toggle: () => {} });

/** { status, toggle }: see lib/player.js for the statuses. */
export const usePlayer = () => useContext(PlayerContext);

/**
 * Owns the site's only <audio>. It sits above the routes, so playback goes on
 * when the page changes and every PlayButton controls the same stream.
 */
export function PlayerProvider({ children }) {
  const { online, streamUrl, refresh } = useNowPlaying();
  const [status, setStatus] = useState("stopped");
  const audioRef = useRef(null);
  const playerRef = useRef(null);

  useEffect(() => {
    const player = createPlayer({
      audio: audioRef.current,
      getStream: () => refresh(),
      onStatus: setStatus,
    });
    playerRef.current = player;
    return () => player.destroy();
  }, [refresh]);

  const value = useMemo(
    () => ({
      status,
      toggle: () => {
        if (status !== "stopped") playerRef.current.stop();
        else if (online && streamUrl) playerRef.current.play(streamUrl);
      },
    }),
    [status, online, streamUrl],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" />
    </PlayerContext.Provider>
  );
}
