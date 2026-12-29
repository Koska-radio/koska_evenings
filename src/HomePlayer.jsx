import React from "react";
import "./HomePlayer.css";
import ListenerBadge from "./ListenerBadge";
import { useNowPlaying } from "./NowPlayingProvider";
import PlayButton from "./PlayButton";
import { usePlayer } from "./PlayerProvider";

/** The large player on Home. Cover and description are shown higher up. */
function HomePlayer() {
  const { online, name, host, loading, error } = useNowPlaying();
  const { status } = usePlayer();

  let title = "Off air";
  if (status === "reconnecting") title = "Reconnecting…";
  else if (online) title = name;
  else if (loading) title = "Loading…";
  else if (error) title = "We can't reach the station right now";

  return (
    <div className="home-player">
      <PlayButton className="home-player-button" />
      <div className="home-player-text">
        <p className="home-player-title" role="status">
          {title}
        </p>
        {online && status !== "reconnecting" && (
          <>
            {host && <p className="home-player-host">w/ {host}</p>}
            <ListenerBadge />
          </>
        )}
      </div>
    </div>
  );
}

export default HomePlayer;
