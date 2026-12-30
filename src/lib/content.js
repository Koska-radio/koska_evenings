// The editable site content: graphics and the texts on Home. It's one JSON
// file in Cloudinary, so it changes without a deploy.
// Editor guide: .github/content-guide.md.

import { fetchJson, parseLink } from "./evenings";
import aboutImage from "../images/koska copy.jpg";
import logo from "../images/koska.webp";
import offAirCover from "../images/schedule_background.png";

const CLOUDINARY = "https://res.cloudinary.com/br85x1f8";
const REFRESH_MS = 5 * 60 * 1000;

/** Used for every field that is missing or wrong in the content file. */
export const DEFAULT_CONTENT = {
  background: `${CLOUDINARY}/image/upload/v1798583321/koska-2-aesthetics-fw.png`,
  logo,
  offAirCover,
  aboutImage,
  sms: {
    heading: "Get a text when we go live",
    description: "At most one text a day. Reply S to stop.",
    button: "Verify number",
  },
  showcase: {
    title: "Koska Radio presents SYSTM collective",
    text: [
      "What is systm? systm is within and between things. Things in the air or that you can hold in your hand or behind your screen or in your headphones or just in your head or that you said to your friend, in a state, last weekend. Which they wrote down, to confront you with later.",
      "I'd like to hold your hand. So we can slow dance even though I'd stumble because I'm such a terrible dancer. But you've always been so good and I'm better when I'm with you. Better together. In the friend zone.",
      "systm is an art and research community project at the juncture of music and media.",
    ],
    links: [
      {
        label: "soundcloud",
        url: "https://on.soundcloud.com/21sEcgWu5Jd5hxmqVB",
      },
      { label: "instagram", url: "https://www.instagram.com/systm.world/" },
      {
        label: "bop fantasies",
        url: "https://kioskradio.com/show/bop-fantasies",
      },
    ],
  },
};

/**
 * Cloudinary's servers keep a file for 30 days and ignore `?query` strings, but
 * any version number returns the newest file. One that changes every 5 minutes
 * therefore shows an edit within 5 minutes.
 */
export const contentUrl = (now = Date.now()) =>
  `${CLOUDINARY}/raw/upload/v${
    (Math.floor(now / REFRESH_MS) * REFRESH_MS) / 1000
  }/koska-content.json`;

// Longer texts are silently ignored by evenings' form (the heading is ours).
const SMS_LIMITS = { heading: 80, description: 200, button: 30 };

/** Asks Cloudinary for a compressed image no wider than `width`. */
export const resized = (url, width) =>
  url.replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    `$1f_auto,q_auto,w_${width},c_limit/`,
  );

const isObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isImageUrl = (value) =>
  isText(value) && /^https:\/\//.test(value) && parseLink(value) !== null;

function parseShowcase(showcase, warn) {
  const { title, text, links = [] } = isObject(showcase) ? showcase : {};
  if (!isText(title) || !Array.isArray(text) || !text.every(isText)) {
    warn('"showcase" needs a "title" and a "text" list of paragraphs');
    return DEFAULT_CONTENT.showcase;
  }
  const valid = (Array.isArray(links) ? links : []).filter(
    (link) => isText(link?.label) && isText(link?.url) && parseLink(link.url),
  );
  if (valid.length !== links?.length) {
    warn('every item in "links" needs a "label" and a "url"');
  }
  return {
    title,
    text,
    links: valid.map(({ label, url }) => ({ label, url: parseLink(url).href })),
  };
}

function parseSms(sms, warn) {
  const texts = { ...DEFAULT_CONTENT.sms };
  if (!isObject(sms)) {
    warn('"sms" must be an object');
    return texts;
  }
  for (const [field, max] of Object.entries(SMS_LIMITS)) {
    if (isText(sms[field]) && sms[field].length <= max) {
      texts[field] = sms[field];
    } else if (sms[field] !== undefined) {
      warn(`"sms.${field}" must be a text of at most ${max} characters`);
    }
  }
  return texts;
}

/**
 * Checks each field on its own, so one mistake never takes down the rest. An
 * empty "background" means a white page; a null "showcase" or "sms" hides that
 * section.
 */
export function parseContent(
  raw,
  warn = (problem) => console.warn(`koska-content.json: ${problem}`),
) {
  if (!isObject(raw)) {
    warn("this is not a JSON object");
    return DEFAULT_CONTENT;
  }
  const content = { ...DEFAULT_CONTENT };
  for (const field of ["background", "logo", "offAirCover", "aboutImage"]) {
    if (isImageUrl(raw[field])) content[field] = raw[field];
    else if (field === "background" && raw[field] === "") content[field] = "";
    else if (raw[field] !== undefined) {
      warn(`"${field}" must be a full https:// address`);
    }
  }
  if (raw.showcase === null) content.showcase = null;
  else if (raw.showcase !== undefined) {
    content.showcase = parseShowcase(raw.showcase, warn);
  }
  if (raw.sms === null) content.sms = null;
  else if (raw.sms !== undefined) content.sms = parseSms(raw.sms, warn);
  return content;
}

export const fetchContent = async (signal) =>
  parseContent(await fetchJson(contentUrl(), { signal }));
