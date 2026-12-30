import React from "react";
import "./ShowGrid.css";
import { formatDate } from "./lib/time";

function ShowCard({ title, host, genres, cover, link, airedAt }) {
  return (
    <a
      className="track-item"
      href={link}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className="track-image-container">
        {cover && <img src={cover} alt="" loading="lazy" />}
      </div>
      <div className="track-info">
        {airedAt && <p className="track-date">{formatDate(airedAt)}</p>}
        <h3>
          {title}
          {host && ` w/ ${host}`}
        </h3>
        {genres.length > 0 && (
          <ul className="track-genres">
            {genres.map((genre) => (
              <li key={genre}>{genre}</li>
            ))}
          </ul>
        )}
      </div>
    </a>
  );
}

/** Past shows as cards, or why there are none. `shows` is null while loading. */
function ShowGrid({ shows, failed }) {
  let message = null;
  if (failed) {
    message = "We couldn't load the shows. Please try again in a minute.";
  } else if (!shows) {
    message = "Loading shows...";
  } else if (shows.length === 0) {
    message = "No shows here yet. They appear after they've aired.";
  }
  if (message) return <p className="track-message">{message}</p>;

  return (
    <div className="tracks-grid">
      {shows.map(({ id, ...show }) => (
        <ShowCard key={id} {...show} />
      ))}
    </div>
  );
}

export default ShowGrid;
