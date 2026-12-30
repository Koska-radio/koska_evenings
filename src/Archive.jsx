import React, { useEffect, useState } from "react";
import "./Archive.css";
import Footer from "./Footer";
import { fetchTracks, toMixes } from "./lib/tracks";

function MixCard({ title, listens, cover, link }) {
  return (
    <div className="track-item">
      <div className="track-image-container">
        <img src={cover} alt={title} loading="lazy" />
        <div className="track-overlay">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="track-play-overlay"
          >
            ▶
          </a>
        </div>
      </div>
      <div className="track-info">
        <h3>{title}</h3>
        <p className="track-details">{listens} plays</p>
      </div>
    </div>
  );
}

function Archive() {
  const [mixes, setMixes] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchTracks(signal)
      .then((tracks) => setMixes(toMixes(tracks)))
      .catch((err) => {
        if (signal.aborted) return;
        console.error("Error fetching tracks:", err);
        setFailed(true);
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="archive-page">
      <div className="archive-container">
        {failed && <p>Error: Failed to load tracks</p>}
        {!failed && !mixes && <p>Loading tracks...</p>}
        {mixes && (
          <div className="tracks-grid">
            {mixes.map(({ id, ...mix }) => (
              <MixCard key={id} {...mix} />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default Archive;
