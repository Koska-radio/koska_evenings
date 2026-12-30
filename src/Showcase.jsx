import React from "react";
import "./Showcase.css";
import { useContent } from "./ContentProvider";

/** Title, text and links of a showcase (Home) or collective (Archive). */
export function ShowcaseText({ title, text, links }) {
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

/** The featured collective on Home, from the content file. */
function Showcase() {
  const { showcase, loading } = useContent();
  if (loading || !showcase) return null;
  return <ShowcaseText {...showcase} />;
}

export default Showcase;
