import React, { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import "./Archive.css";
import "./CollectivePage.css";
import { useContent } from "./ContentProvider";
import Footer from "./Footer";
import { withShows } from "./lib/archive";
import { resized } from "./lib/content";
import { ShowcaseText } from "./Showcase";
import ShowcaseList, { showcaseId } from "./ShowcaseList";
import ShowGrid from "./ShowGrid";
import { useShows } from "./useShows";

/** One collective: its artwork and text, then the shows of each showcase. */
function CollectivePage() {
  const { slug } = useParams();
  const { hash, key } = useLocation();
  const { collectives, loading } = useContent();
  const { shows, failed } = useShows();
  const collective = collectives.find((item) => item.slug === slug);
  const showcases =
    collective && shows
      ? withShows([collective], shows)[0]?.showcases ?? []
      : [];
  const ready = showcases.length > 0;

  // The router keeps the Archive's scroll position otherwise.
  // Braces matter: new browsers return a promise, which React can't clean up.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // The router doesn't follow #showcase-01 either. `key` changes on each click.
  useEffect(() => {
    if (ready && hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [ready, hash, key]);

  return (
    <div className="archive-page">
      <div className="archive-container">
        <Link className="collective-back" to="/Archive">
          ← Archive
        </Link>
        {!loading && !collective && <p>We couldn't find this page.</p>}
        {!loading && collective && (
          <>
            <div className="collective-panel">
              <img
                className="collective-image"
                src={resized(collective.image, 1600)}
                alt=""
              />
              <div>
                <ShowcaseText {...collective} title={collective.name} />
                {ready && <ShowcaseList slug={slug} showcases={showcases} />}
              </div>
            </div>
            {!ready && <ShowGrid shows={shows && []} failed={failed} />}
            {showcases.map((showcase) => (
              <section
                key={showcase.number}
                id={showcaseId(showcase)}
                className="showcase-section"
              >
                <h2>
                  showcase {showcase.number} - {showcase.date}
                </h2>
                <ShowGrid shows={showcase.shows} />
              </section>
            ))}
            {collective.videos.length > 0 && (
              <div className="collective-videos">
                {collective.videos.map((url) => (
                  <video
                    key={url}
                    src={url}
                    controls
                    playsInline
                    preload="metadata"
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default CollectivePage;
