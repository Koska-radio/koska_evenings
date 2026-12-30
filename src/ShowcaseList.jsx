import React from "react";
import { Link } from "react-router-dom";

/** A showcase's place on its collective's page. */
export const showcaseId = ({ number }) => `showcase-${number}`;

/** A collective's showcases: "showcase 01 - 1 January 2027". */
function ShowcaseList({ slug, showcases }) {
  return (
    <ul className="showcase-list">
      {showcases.map((showcase) => (
        <li key={showcase.number}>
          <Link to={`/Archive/${slug}#${showcaseId(showcase)}`}>
            showcase {showcase.number} - {showcase.date}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default ShowcaseList;
