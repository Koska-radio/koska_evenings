import React, { useState } from "react";

const LINK_ICONS = {
  soundcloud: "☁",
  instagram: "◎",
  spotify: "●",
  website: "◈",
};

/** One show in the schedule. Clicking its title opens or closes the details. */
function ScheduleItem({
  time,
  title,
  artist,
  description,
  image,
  genres,
  links,
  onAir,
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const linkEntries = Object.entries(links);

  const classNames = ["schedule-item"];
  if (isExpanded) classNames.push("expanded");
  if (onAir) classNames.push("on-air");

  return (
    <li className={classNames.join(" ")}>
      <button
        type="button"
        className="schedule-item-header"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <strong>{time}</strong>
        <span className="schedule-item-title">
          {artist ? `${title} w/ ${artist}` : title}
        </span>
        {onAir && <span className="on-air-label">ON AIR</span>}
      </button>

      <div className="schedule-item-content">
        {image && (
          <img
            src={image}
            alt=""
            loading="lazy"
            className="schedule-item-image"
          />
        )}
        {description && (
          <pre className="schedule-item-description">{description}</pre>
        )}
        {genres && (
          <div className="schedule-item-genres">{`// genres: ${genres}`}</div>
        )}
        {linkEntries.length > 0 && (
          <div className="schedule-item-links">
            {linkEntries.map(([type, url]) => (
              <a
                key={type}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={`link-box link-${type}`}
              >
                <span className="link-icon">{LINK_ICONS[type]}</span>
                <span className="link-label">{type}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

export default ScheduleItem;
