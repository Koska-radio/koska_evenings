import React from "react";
import { Link } from "react-router-dom";
import "./Archive.css";
import { useContent } from "./ContentProvider";
import Footer from "./Footer";
import { withShows } from "./lib/archive";
import { resized } from "./lib/content";
import ShowcaseList from "./ShowcaseList";
import ShowGrid from "./ShowGrid";
import { useShows } from "./useShows";

function CollectiveCard({ slug, name, image, text, showcases }) {
  const page = `/Archive/${slug}`;
  return (
    <article className="collective-card">
      <Link to={page} aria-hidden="true" tabIndex={-1}>
        <img src={resized(image, 1600)} alt="" />
      </Link>
      <div className="collective-card-info">
        <h3>
          <Link to={page}>{name}</Link>
        </h3>
        {text[0] && <p className="collective-card-text">{text[0]}</p>}
        <ShowcaseList slug={slug} showcases={showcases} />
      </div>
    </article>
  );
}

/** A row of collectives with their showcases, then every past show. */
function Archive() {
  const { shows, failed } = useShows();
  const content = useContent();
  const collectives =
    content.loading || !shows ? [] : withShows(content.collectives, shows);

  return (
    <div className="archive-page">
      <div className="archive-container">
        {collectives.length > 0 && (
          <section>
            <h2>Showcases</h2>
            <div className="collective-row">
              {collectives.map((collective) => (
                <CollectiveCard key={collective.slug} {...collective} />
              ))}
            </div>
          </section>
        )}
        <section>
          <h2>Past shows</h2>
          <ShowGrid shows={shows} failed={failed} />
        </section>
      </div>
      <Footer />
    </div>
  );
}

export default Archive;
