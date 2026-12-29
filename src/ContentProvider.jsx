import React, { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_CONTENT, fetchContent } from "./lib/content";

// A slow content file must not leave the page incomplete.
const TIMEOUT_MS = 4000;

const ContentContext = createContext({ ...DEFAULT_CONTENT, loading: true });

/**
 * The editable site content (fields: see lib/content.js) plus `loading`. Wait
 * for `loading` before showing any of it, or old content flashes by first.
 */
export const useContent = () => useContext(ContentContext);

export function ContentProvider({ children }) {
  const [value, setValue] = useState({ ...DEFAULT_CONTENT, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    let unmounted = false;
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    fetchContent(controller.signal)
      .catch((err) => {
        if (!unmounted) console.warn("Using the built-in site content:", err);
        return DEFAULT_CONTENT;
      })
      .then((content) => {
        clearTimeout(timeout);
        if (!unmounted) setValue({ ...content, loading: false });
      });

    return () => {
      unmounted = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return (
    <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
  );
}
