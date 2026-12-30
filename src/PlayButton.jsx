import React from "react";
import "./PlayButton.css";
import { useNowPlaying } from "./NowPlayingProvider";
import { usePlayer } from "./PlayerProvider";

const LABELS = {
  loading: "Stop (connecting…)",
  reconnecting: "Stop (reconnecting…)",
  playing: "Stop",
};

function PlayButton({ className = "" }) {
  const { online, streamUrl, loading, error } = useNowPlaying();
  const { status, toggle } = usePlayer();

  const stopped = status === "stopped";
  const canPlay = online && Boolean(streamUrl);
  let label = LABELS[status];
  if (stopped) {
    if (canPlay) label = "Play";
    else label = loading || error ? "Player unavailable" : "Off air";
  }

  return (
    <button
      type="button"
      className={`play-button ${className}`.trim()}
      onClick={toggle}
      disabled={stopped && !canPlay}
      aria-label={label}
      title={label}
    >
      {stopped && "▶"}
      {status === "playing" && "■"}
      {(status === "loading" || status === "reconnecting") && (
        <div className="loading-circle" />
      )}
    </button>
  );
}

export default PlayButton;
