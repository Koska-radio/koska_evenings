import { useEffect, useState } from "react";
import { fetchShows } from "./lib/archive";

/** The Archive's shows: null while loading, and `failed` if that didn't work. */
export function useShows() {
  const [shows, setShows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchShows(signal)
      .then(setShows)
      .catch((err) => {
        if (signal.aborted) return;
        console.error("Error fetching the archive:", err);
        setFailed(true);
      });

    return () => controller.abort();
  }, []);

  return { shows, failed };
}
