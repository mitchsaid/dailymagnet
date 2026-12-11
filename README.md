# Daily Magnet

**Play it:** https://mitchsaid.github.io/dailymagnet/

A web toy: a tabloid front-page magnet frame on a fridge door. Drag word magnets onto the front page to write your own outrageous Mzansi tabloid headlines.

![Daily Magnet](docs/screenshot.png)

## Features
- **Word magnets** in 4 sizes and 4 colours. Big words snap onto the three headline rows, and small words onto the sub-headline lines. A dropped word slides over to make room for its neighbours.
- **Daily word pack**: about 47 words each day from a bank of about 250 (SA slang, kasi life, tokoloshes, mamazala). **New words** deals a fresh pack.
- **Make headline** writes a random tabloid headline and sub-headline for you.
- **Page colour toggle**: a black front page (the default) or a white one. On the black page, the white and black magnets swap colours.
- **Lines toggle**: show or hide the guide lines on the page. Words still snap to them either way.
- **Photo magnet**: drag it onto the page, or take it off with its ×. Tap it, or drop a picture on it, to add a photo. It gets a newsprint halftone effect.
- **Save page** downloads the front page as a PNG. **Share link** encodes the page in the URL (photos aren't included).
- Your page is remembered in the browser. Double-tap a word or the photo to send it back to the fridge.
- Works with mouse, touch and keyboard: arrow keys move a word, Enter snaps it, Delete sends it back.

## Run it
It's a static site with no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

GitHub Pages works too: deploy from the branch root.

## Releasing changes
GitHub Pages lets browsers cache files for 10 minutes. When you change the CSS or JS, bump the `?v=` number on their links in `index.html` so browsers fetch matching files.

## Files
- `index.html`: the page
- `css/style.css`: styles
- `js/words.js`: the word bank, the starter front page, and the headline templates (edit this to add words)
- `js/app.js`: dragging, snapping, packs, photo, export, sharing, saving
- `mockup/`: the original static mockup
