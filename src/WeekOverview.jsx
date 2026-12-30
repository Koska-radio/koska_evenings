import React from "react";
import "./WeekOverview.css";
import { STATION_PAGE } from "./lib/evenings";

/** The next seven days with their shows. Only for reading: the list is below it. */
function WeekOverview({ week }) {
  return (
    <div className="week-overview">
      <div className="week-days">
        {week.map(({ day, weekday, date, shows }) => (
          <div
            key={day}
            className={shows.length > 0 ? "week-day has-shows" : "week-day"}
          >
            <span className="week-date">
              {weekday} <strong>{date}</strong>
            </span>
            {shows.map(({ key, title }) => (
              <span key={key} className="week-show">
                {title}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="week-footer">
        <span>All times are Brussels time</span>
        <a
          href={`${STATION_PAGE}/schedule?week=${week[0].day}`} // the same week
          target="_blank"
          rel="noopener noreferrer"
        >
          Full schedule on Evenings ↗
        </a>
      </p>
    </div>
  );
}

export default WeekOverview;
