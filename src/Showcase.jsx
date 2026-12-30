import React from "react";
import "./Showcase.css";
import { useContent } from "./ContentProvider";

/** The featured collective on Home: text and links from the content file. */
function Showcase() {
  const { showcase, loading } = useContent();
  if (loading || !showcase) return null;

  const { title, text, links } = showcase;

  return (
    <section className="showcase">
      <h2>{title}</h2>
      {text.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {links.length > 0 && (
        <>
          <p>
            <strong>Find them at:</strong>
          </p>
          <div className="showcase-links">
            {links.map(({ label, url }) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Showcase;
