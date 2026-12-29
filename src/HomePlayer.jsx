import React from "react";
import "./HomePlayer.css";
import { useContent } from "./ContentProvider";
import { DEFAULT_CONTENT, resized } from "./lib/content";
import ListenerBadge from "./ListenerBadge";
import { useNowPlaying } from "./NowPlayingProvider";
import PlayButton from "./PlayButton";
import { usePlayer } from "./PlayerProvider";

const STATION_PAGE = "https://evenings.fm/koska-radio";

/** The cover, which opens the station's own player on evenings.fm. */
function Cover() {
  const { online, image, loading } = useNowPlaying();
  const { offAirCover, loading: contentLoading } = useContent();
  const showCover = online && image;
  // Only the built-in off-air picture is made to be shown inverted.
  const isBuiltIn = !showCover && offAirCover === DEFAULT_CONTENT.offAirCover;

  return (
    <a
      href={STATION_PAGE}
      target="_blank"
      rel="noopener noreferrer"
      className="home-player-cover"
    >
      <div className="home-player-image">
        {!loading && (showCover || !contentLoading) && (
          <img
            src={showCover ? image : resized(offAirCover, 720)}
            alt=""
            className={isBuiltIn ? "offline-image" : ""}
          />
        )}
      </div>
      <span className="home-player-link">Listen on Evenings ↗</span>
    </a>
  );
}

/** Everything about what's on air, in one panel: cover, player, tracklist. */
function HomePlayer() {
  const { online, name, host, description, loading, error } = useNowPlaying();
  const { status } = usePlayer();

  let title = "Off air";
  if (status === "reconnecting") title = "Reconnecting…";
  else if (online) title = name;
  else if (loading) title = "Loading…";
  else if (error) title = "We can't reach the station right now";

  return (
    <div className="home-player">
      <Cover />
      <div className="home-player-details">
        <div className="home-player-controls">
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
        {description && (
          // Focusable, so a long tracklist can be scrolled with the keyboard.
          <div
            className="home-player-description"
            role="region"
            aria-label="About this show"
            tabIndex={0}
          >
            {description}
          </div>
        )}
      </div>
    </div>
  );
}

export default HomePlayer;
