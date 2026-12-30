# Editing the site's graphics and Home text

Everything here changes **without a deploy**. Shows, mixes, covers and tracklists are not here: edit those in evenings.fm.

The site reads one file in Cloudinary: **`koska-content.json`**. Every page load uses it, and an edit shows up **within about 5 minutes** (reload the page).

## Change a graphic

1. Upload the new image to Cloudinary.
2. Copy its URL. It must contain a version number, like `/v1798583321/`. Without one, people who visited before can keep seeing the old image for up to 30 days.
3. Paste it into `koska-content.json` and upload that file again (below).

Any size works: the site asks Cloudinary for a smaller version.

## Update `koska-content.json`

1. Download the current file from Cloudinary, so you don't undo someone else's change.
2. Edit it and check it at [jsonlint.com](https://jsonlint.com).
3. Upload it to Cloudinary under **exactly the same name**, replacing the old one. Its URL must end in `/koska-content.json`. If Cloudinary added random letters to the name, the site won't find it.

Keep a copy of the last working version.

## The fields

```json
{
  "background": "https://res.cloudinary.com/.../v123/background.png",
  "logo": "https://res.cloudinary.com/.../v123/logo.png",
  "offAirCover": "https://res.cloudinary.com/.../v123/off-air.png",
  "aboutImage": "https://res.cloudinary.com/.../v123/about.png",
  "sms": {
    "heading": "text me when KR is live",
    "description": "At most one text a day. Reply S to stop.",
    "button": "Verify number"
  },
  "showcase": {
    "title": "Koska Radio presents ...",
    "text": ["First paragraph.", "Second paragraph."],
    "links": [{ "label": "instagram", "url": "https://www.instagram.com/..." }]
  }
}
```

| Field | What it is | To switch it off |
|---|---|---|
| `background` | Behind every page | `""` gives a white page |
| `logo` | Top left, shown 32 px high | |
| `offAirCover` | Square cover in the player when nothing is on air | |
| `aboutImage` | Next to "About Us" | |
| `sms` | Texts of the SMS signup in the footer (Home and Archive). At most 80, 200 and 30 characters. Keep "at most one text a day" and "Reply S to stop" in the description | `null` hides the signup |
| `showcase` | Text under the player on Home | `null` hides it |

Leave a field out to use the site's standard version. The showcase has none: without it, or with a mistake in its `title` or `text`, that section is hidden.

## If something goes wrong

- **One field is wrong:** only that field falls back to the built-in version.
- **The file is missing or isn't valid JSON:** the whole site uses the built-in version. The player and schedule keep working.
- **To see why:** open the site, open the browser console (F12) and look for `koska-content.json` or `built-in site content`.
