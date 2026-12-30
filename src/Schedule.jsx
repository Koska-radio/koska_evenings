import React, { useEffect, useState } from "react";
import "./Schedule.css";
import ScheduleItem from "./ScheduleItem";
import { fetchEvents, upcomingWindow } from "./lib/evenings";
import { buildSchedule, buildWeek } from "./lib/schedule";
import { fetchTracks } from "./lib/tracks";
import { useNowPlaying } from "./NowPlayingProvider";
import WeekOverview from "./WeekOverview";

// People listen for hours with the page open, so changes must show up.
const REFRESH_MS = 5 * 60 * 1000;

function Schedule() {
  // Each poll also re-renders the list, so shows start and end on time.
  const { online } = useNowPlaying();
  const [events, setEvents] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const loadEvents = () =>
      fetchEvents({ ...upcomingWindow(), signal })
        .then((loaded) => {
          setEvents(loaded);
          setFailed(false);
        })
        .catch((err) => {
          if (signal.aborted) return;
          console.error("Error fetching schedule:", err);
          setFailed(true);
        });

    loadEvents();
    const interval = setInterval(loadEvents, REFRESH_MS);

    // Tracks only add genres and artist links, so the schedule never waits for
    // them. It needs the raw list: upcoming shows' tracks are unpublished.
    fetchTracks(signal)
      .then(setTracks)
      .catch((err) => {
        if (!signal.aborted) console.error("Error fetching tracks:", err);
      });

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, []);

  const days = events ? buildSchedule(events, tracks) : [];

  let message = null;
  if (failed && !events) {
    message = "We couldn't load the schedule. Please try again in a minute.";
  } else if (!events) {
    message = "Loading schedule...";
  } else if (days.length === 0) {
    message = online
      ? "Nothing scheduled — tune in to Always On with the ▶ button above."
      : "Nothing scheduled right now. Check back soon.";
  }

  return (
    <div className="schedule-page">
      <div className="schedule-container">
        {events && <WeekOverview week={buildWeek(days)} />}
        {message && <p className="schedule-message">{message}</p>}
        {days.map(({ day, header, items }) => (
          <section key={day} id={day} className="schedule-section">
            <h2 className="schedule-day">{header}</h2>
            <ul className="schedule-list">
              {items.map(({ key, isRunning, startTime, ...item }) => (
                <ScheduleItem key={key} {...item} onAir={online && isRunning} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export default Schedule;
