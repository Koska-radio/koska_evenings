import React, { useEffect, useState } from "react";
import "./Gallery.css";
import ScheduleItem from "./ScheduleItem";
import { fetchEvents, fetchJson, upcomingWindow } from "./lib/evenings";
import { buildSchedule } from "./lib/schedule";

function Schedule() {
  const [events, setEvents] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchEvents({ ...upcomingWindow(), signal })
      .then(setEvents)
      .catch((err) => {
        if (signal.aborted) return;
        console.error("Error fetching schedule:", err);
        setFailed(true);
      });

    // Tracks only add genres and artist links, so the schedule never waits for
    // them. Upcoming shows' tracks are unpublished, so getAllTracks (which
    // drops those) can't be used here.
    fetchJson("/.netlify/functions/getTracks", { signal })
      .then(setTracks)
      .catch((err) => {
        if (!signal.aborted) console.error("Error fetching tracks:", err);
      });

    return () => controller.abort();
  }, []);

  const days = events ? buildSchedule(events, tracks) : [];

  let message = null;
  if (failed) {
    message = "We couldn't load the schedule. Please try again in a minute.";
  } else if (!events) {
    message = "Loading schedule...";
  } else if (days.length === 0) {
    // The navbar's PlayButton owns the only <audio>, so point to it.
    message =
      "Nothing scheduled — tune in to Always On with the ▶ button above.";
  }

  return (
    <div className="gallery-container">
      <div className="gallery-content">
        <iframe
          src="https://www.youtube-nocookie.com/embed/x7yUjOFCPzg?si=sSDrtLpDhlsQKXB_"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="gallery-video"
          title="YouTube video player"
        ></iframe>

        <div className="schedule-container">
          {message && <p className="schedule-message">{message}</p>}
          {days.map(({ day, header, items }) => (
            <section key={day}>
              <h2 className="schedule-day">{header}</h2>
              <ul className="schedule-list">
                {items.map(({ key, ...item }) => (
                  <ScheduleItem key={key} {...item} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Schedule;
