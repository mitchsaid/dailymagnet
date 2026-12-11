# Daily Magnet

**Play it:** https://mitchsaid.github.io/dailymagnet/

A web toy: a tabloid front-page magnet frame on a fridge door. Drag word magnets onto the front page to write your own outrageous Mzansi tabloid headlines.

![Daily Magnet](docs/screenshot.png)

## Features
- **Word magnets** in 4 sizes and 4 colours. Big words snap onto the three headline rows, and small words onto the sub-headline lines. A dropped word slides over to make room for its neighbours.
- **Daily word pack**: about 47 words each day from a bank of about 250 (SA slang, kasi life, tokoloshes, mamazala). **New words** deals a fresh pack.
- **Page colour toggle**: a white or black front page.
- **Photo pocket**: tap it, or drop a picture on it, to add a photo. It gets a newsprint halftone effect.
- **Save page** downloads the front page as a PNG. **Share link** encodes the page in the URL (photos aren't included).
- Your page is remembered in the browser. Double-tap a word to send it back to the fridge.
- Works with mouse, touch and keyboard: arrow keys move a word, Enter snaps it, Delete sends it back.

## Run it
It's a static site with no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

GitHub Pages works too: deploy from the branch root.

## Files
- `index.html`: the page
- `css/style.css`: styles
- `js/words.js`: the word bank and the starter front page (edit this to add words)
- `js/app.js`: dragging, snapping, packs, photo, export, sharing, saving
- `mockup/`: the original static mockup
