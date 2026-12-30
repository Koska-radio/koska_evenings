// The editable site content: graphics, the texts on Home and the Archive's collectives. It's one JSON
// file in Cloudinary, so it changes without a deploy.
// Editor guide: .github/content-guide.md.

import { fetchJson, parseLink } from "./http";
import { formatPeriod } from "./time";

const CLOUDINARY = "https://res.cloudinary.com/br85x1f8";
const IMAGES = `${CLOUDINARY}/image/upload`;
const REFRESH_MS = 5 * 60 * 1000;

/**
 * Used for every field that is missing or wrong in the content file. There is no
 * backup showcase: an old one would be worse than none.
 */
export const DEFAULT_CONTENT = {
  background: `${IMAGES}/v1798583321/koska-2-aesthetics-fw.png`,
  logo: `${IMAGES}/v1798588484/koska.webp`,
  offAirCover: `${IMAGES}/v1798588485/schedule_background.png`,
  aboutImage: `${IMAGES}/v1798634411/meaow_footer.png`,
  sms: {
    heading: "text me when KR is live",
    description: "At most one text a day. Reply S to stop.",
    button: "Verify number",
  },
  showcase: null,
  collectives: [],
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
const isFullUrl = (value) =>
  isText(value) && /^https:\/\//.test(value) && parseLink(value) !== null;

function parseLinks(links, warn) {
  const valid = (Array.isArray(links) ? links : []).filter(
    (link) => isText(link?.label) && isText(link?.url) && parseLink(link.url),
  );
  if (valid.length !== links?.length) {
    warn('every item in "links" needs a "label" and a "url"');
  }
  return valid.map(({ label, url }) => ({ label, url: parseLink(url).href }));
}

function parseShowcase(showcase, warn) {
  const { title, text, links = [] } = isObject(showcase) ? showcase : {};
  if (!isText(title) || !Array.isArray(text) || !text.every(isText)) {
    warn('"showcase" needs a "title" and a "text" list of paragraphs');
    return DEFAULT_CONTENT.showcase;
  }
  return { title, text, links: parseLinks(links, warn) };
}

// A real calendar day, written like 2027-01-31.
const isDay = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(`${value}T00:00:00Z`).toJSON()?.startsWith(value) === true;

// One showcase of a collective: its day, or days if `to` is given. `date` is
// what visitors see, for when the days themselves aren't the real date.
function parseDays(showcase) {
  const { from, to = from, date } = showcase ?? {};
  if (!isDay(from) || !isDay(to) || from > to) return null;
  return { from, to, date: isText(date) ? date : formatPeriod(from, to) };
}

/**
 * The Archive's collectives, each with its showcases. The number of a showcase is
 * its place in the list, so a wrong one is left out without renumbering the rest.
 */
function parseCollectives(collectives, warn) {
  if (!Array.isArray(collectives)) {
    warn('"collectives" must be a list');
    return DEFAULT_CONTENT.collectives;
  }
  const valid = [];
  for (const [index, collective] of collectives.entries()) {
    const { slug, name, image, showcases } = collective ?? {};
    const { text = [], links = [], videos = [] } = collective ?? {};
    const problem =
      (!(isText(slug) && /^[a-z0-9-]+$/.test(slug)) &&
        'needs a "slug" of small letters, numbers and dashes') ||
      (valid.some((other) => other.slug === slug) &&
        'has the same "slug" as another one') ||
      (!isText(name) && 'needs a "name"') ||
      (!isFullUrl(image) && 'needs an "image" with a full https:// address') ||
      (!Array.isArray(showcases) && 'needs a "showcases" list') ||
      (!(Array.isArray(text) && text.every(isText)) &&
        'needs "text" to be a list of paragraphs') ||
      (!(Array.isArray(videos) && videos.every(isFullUrl)) &&
        'needs "videos" to be a list of full https:// addresses');
    if (problem) {
      warn(`item ${index + 1} in "collectives" ${problem}`);
      continue;
    }
    valid.push({
      slug,
      name,
      image,
      text,
      links: parseLinks(links, warn),
      videos,
      showcases: showcases.flatMap((showcase, i) => {
        const number = String(i + 1).padStart(2, "0");
        const days = parseDays(showcase);
        if (days) return [{ number, ...days }];
        warn(
          `showcase ${number} of "${name}" needs a "from" day (and "to", if it lasts longer) like 2027-01-31`,
        );
        return [];
      }),
    });
  }
  return valid;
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
    if (isFullUrl(raw[field])) content[field] = raw[field];
    else if (field === "background" && raw[field] === "") content[field] = "";
    else if (raw[field] !== undefined) {
      warn(`"${field}" must be a full https:// address`);
    }
  }
  if (raw.showcase === null) content.showcase = null;
  else if (raw.showcase !== undefined) {
    content.showcase = parseShowcase(raw.showcase, warn);
  }
  if (raw.collectives !== undefined) {
    content.collectives = parseCollectives(raw.collectives, warn);
  }
  if (raw.sms === null) content.sms = null;
  else if (raw.sms !== undefined) content.sms = parseSms(raw.sms, warn);
  return content;
}

export const fetchContent = async (signal) =>
  parseContent(await fetchJson(contentUrl(), { signal }));
