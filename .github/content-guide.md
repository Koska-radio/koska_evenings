# Editing the site's graphics, Home text and Archive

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
  },
  "collectives": [
    {
      "slug": "systm",
      "name": "SYSTM",
      "image": "https://res.cloudinary.com/.../v123/systm-1.jpg",
      "text": ["First paragraph.", "Second paragraph."],
      "links": [{ "label": "instagram", "url": "https://www.instagram.com/..." }],
      "videos": ["https://res.cloudinary.com/.../v123/video.mp4"],
      "showcases": [
        { "from": "2025-08-01", "to": "2025-12-31", "date": "1 January 2026" },
        { "from": "2027-01-31" }
      ]
    }
  ]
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
| `collectives` | The artists and collectives in the Archive, with their showcases (see below) | `[]` shows only the past shows |

Leave a field out to use the site's standard version. The showcase has none: without it, or with a mistake in its `title` or `text`, that section is hidden.

## Add a showcase to the Archive

**The artist or collective is already there:** add one line at the end of its `showcases`, for example `{ "from": "2027-01-31" }`. The site numbers them in the order of the list: showcase 01, showcase 02 and so on.

- **`from`** and **`to`**: the first and last day (Brussels time). For one day, leave `to` out. If the showcase runs past midnight, set `to` to the next day.
- **`date`** (optional): the date visitors see, if it should differ from the days above.

**A new artist or collective:** add a block to `collectives`.

- **`slug`**: the page address, so `systm` gives `/Archive/systm`. Small letters, numbers and dashes. Don't change it later, or shared links break.
- **`image`**: one large landscape image (16:9, about 1920 × 1080).
- **`text`**, **`links`** and **`videos`** are optional.

The shows join by themselves: **every show that starts on those days, once its slot is over and you've published its mix in evenings.** A showcase appears in the Archive with its first show. A show on any other day appears only under "Past shows".

Keep a mix's title or cover the same as its show in the evenings schedule. That's how the site knows when it aired.

A showcase or collective with a mistake is left out; the others still show.

## If something goes wrong

- **One field is wrong:** only that field falls back to the built-in version.
- **The file is missing or isn't valid JSON:** the whole site uses the built-in version. The player and schedule keep working.
- **To see why:** open the site, open the browser console (F12) and look for `koska-content.json` or `built-in site content`.
