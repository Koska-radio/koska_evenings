import React from "react";
import { useNowPlaying } from "./NowPlayingProvider";

function ListenerBadge() {
  const { online, listeners } = useNowPlaying();
  if (!online || !(listeners > 0)) return null;
  return <span className="listener-badge">{listeners} listening</span>;
}

export default ListenerBadge;
