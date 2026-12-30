import React from "react";
import "./WeekOverview.css";
import { STATION_PAGE } from "./lib/evenings";

/** The next seven days. A day with shows links to its place in the list below. */
function WeekOverview({ week }) {
  return (
    <div className="week-overview">
      <div className="week-days">
        {week.map(({ day, weekday, date, shows }) => {
          const content = (
            <>
              <span className="week-date">
                {weekday} <strong>{date}</strong>
              </span>
              {shows.map(({ key, title }) => (
                <span key={key} className="week-show">
                  {title}
                </span>
              ))}
            </>
          );
          return shows.length > 0 ? (
            <a key={day} href={`#${day}`} className="week-day has-shows">
              {content}
            </a>
          ) : (
            <div key={day} className="week-day">
              {content}
            </div>
          );
        })}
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
