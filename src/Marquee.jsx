import React from "react";
import "./Marquee.css";
import { useNowPlaying } from "./NowPlayingProvider";
import { usePlayer } from "./PlayerProvider";

/** The scrolling text in the header: what's on air. */
function Marquee() {
  const { online, name, host, loading, error } = useNowPlaying();
  const { status } = usePlayer();

  if (loading) {
    return <div className="marquee-loading">Loading stream data...</div>;
  }

  let text = "Koska Radio is off air";
  if (status === "reconnecting") text = "Reconnecting…";
  else if (online) text = host ? `${name} w/ ${host}` : name;
  else if (error) text = "Koska Radio";

  return (
    <div className="marquee-container">
      <div className="marquee-content">{`${text} -`.repeat(3)}</div>
    </div>
  );
}

export default Marquee;
