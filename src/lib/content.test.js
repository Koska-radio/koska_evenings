import { contentUrl, DEFAULT_CONTENT, parseContent, resized } from "./content";

const IMAGE = "https://res.cloudinary.com/x/image/upload/v12/a%20b.png";

const parse = (raw) => {
  const warnings = [];
  return { content: parseContent(raw, (w) => warnings.push(w)), warnings };
};

test("uses every valid field", () => {
  const raw = {
    background: IMAGE,
    logo: IMAGE,
    offAirCover: IMAGE,
    aboutImage: IMAGE,
    sms: { heading: "H", description: "D", button: "B" },
    showcase: {
      title: "New",
      text: ["One", "Two"],
      links: [{ label: "site", url: "artist.example" }],
    },
  };
  const { content, warnings } = parse(raw);
  expect(warnings).toEqual([]);
  expect(content).toEqual({
    ...raw,
    showcase: {
      ...raw.showcase,
      links: [{ label: "site", url: "https://artist.example/" }],
    },
  });
});

test("one wrong field falls back alone and is reported", () => {
  const { content, warnings } = parse({ logo: "koska.png", background: IMAGE });
  expect(content).toEqual({ ...DEFAULT_CONTENT, background: IMAGE });
  expect(warnings).toEqual(['"logo" must be a full https:// address']);
});

test("empty background, null showcase and null sms switch those off", () => {
  const { content, warnings } = parse({
    background: "",
    showcase: null,
    sms: null,
  });
  expect(content.sms).toBeNull();
  expect(content.background).toBe("");
  expect(content.showcase).toBeNull();
  expect(warnings).toEqual([]);
});

test.each([null, [], "text", 3])("%p gives the built-in content", (raw) => {
  const { content, warnings } = parse(raw);
  expect(content).toEqual(DEFAULT_CONTENT);
  expect(warnings).toHaveLength(1);
});

test.each([
  "text",
  {},
  { title: "T" },
  { title: "T", text: "one string" },
  { title: "T", text: [1] },
])("showcase %p falls back", (showcase) => {
  const { content, warnings } = parse({ showcase });
  expect(content.showcase).toEqual(DEFAULT_CONTENT.showcase);
  expect(warnings).toHaveLength(1);
});

test.each([
  [[{ label: "ok", url: "https://a.example/" }, { label: "no url" }, null], 1],
  ["not a list", 0],
  [null, 0],
])("drops broken links from %p", (links, kept) => {
  const { content, warnings } = parse({
    showcase: { title: "T", text: ["a"], links },
  });
  expect(content.showcase.links).toHaveLength(kept);
  expect(warnings).toHaveLength(1);
});

test("each sms text falls back alone", () => {
  const sms = { heading: "Texts", button: "x".repeat(31) };
  const { content, warnings } = parse({ sms });
  expect(content.sms).toEqual({ ...DEFAULT_CONTENT.sms, heading: "Texts" });
  expect(warnings).toEqual([
    '"sms.button" must be a text of at most 30 characters',
  ]);
  expect(parse({ sms: "text" }).content.sms).toEqual(DEFAULT_CONTENT.sms);
});

test("the address changes every 5 minutes, so edits show up", () => {
  const start = 1798588200000; // a multiple of 5 minutes
  expect(contentUrl(start)).toMatch(/\/raw\/upload\/v1798588200\/koska-c/);
  expect(contentUrl(start + 299999)).toBe(contentUrl(start));
  expect(contentUrl(start + 300000)).not.toBe(contentUrl(start));
});

test("resizes Cloudinary images only", () => {
  expect(resized(IMAGE, 200)).toBe(
    "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,w_200,c_limit/v12/a%20b.png",
  );
  expect(resized("/static/logo.webp", 200)).toBe("/static/logo.webp");
});
