# I-R-L

Level up your real life.

Do something good in real life, check it off, earn coins and XP, and dress up a hero who grows with you. Plain HTML, CSS and JavaScript. No build step, no accounts, no ads, nothing for sale.

## Run it

JavaScript modules need a web server, so opening `index.html` directly will not work.

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## How it plays

- **Rewards** follow effort: Quick 2 coins, Easy 5, Moderate 10, Demanding 15, Heroic 20, Grand goal 50. The hero and the activity's stat each gain the same amount of XP.
- **Schedules:** daily (resets at local midnight), weekly (resets Monday), repeatable (cooldown plus a daily reward limit), one time.
- **Honest play:** each category has its own daily coin limit (40 to 60). Anything beyond a limit is still recorded in your history, without a reward.
- **Undo:** the latest activity can be undone for 10 minutes, unless its coins are spent.
- **Stats and titles:** each category trains a stat. Stat levels unlock titles and items that are never sold.
- **Days off** cost nothing. There are no streaks to break.

## Where things live

| Path | What it holds |
| --- | --- |
| `js/data/config.js` | Rewards, limits, XP curve, weekly goals |
| `js/data/activities.js` | Categories and starter activities |
| `js/data/cosmetics.js` | Shop catalogue, prices, rarities |
| `js/data/character.js` | Free character options |
| `js/data/artwork.js` | How each picture file fits the hero |
| `js/data/progression.js` | Titles and achievements |
| `js/core/game.js` | The rules, as pure functions |
| `js/core/save.js` | Save format, validation, storage |
| `js/core/avatar.js` | Stacks the pixel layers into a hero |
| `js/core/art.js` | Painted backgrounds |
| `js/ui/heroes.js` | Loads the artwork and animates heroes |
| `js/social/` | Demo Fellowship, and the only code allowed to share anything |
| `assets/pixel/` | One transparent PNG per item and per feature |
| `js/ui/` | Screens, dialogs and effects |

### Artwork

Every cosmetic is a separate layer, never a finished character. To replace one, save a new PNG over the old file: same name, same size (160 x 304, or 256 x 304 for wide items), fully opaque or fully clear pixels. Positions are in `art-tests/template-v2/template.json`.

To add a cosmetic, add a line to `cosmetics.js` and its picture at `assets/pixel/items/<slot>/<id>.png`. The tests fail if either half is missing. Never rename an id that has shipped, because saves refer to it.

A backend can later replace the `localStorage` object passed to `createStore()`, though the store would need to become asynchronous.

## Saves

Progress is kept in this browser only. Settings has export and import. Imports are checked, unknown items are dropped, and the save being replaced is kept as a backup. Clearing browser data erases progress.

## Test

The rules need only Node 20 or later:

```bash
npm test
```

The browser tests play the app in Chromium:

```bash
npm i --no-save playwright && npx playwright install chromium
```

```bash
npm run test:browser
```

They split into `play`, `wardrobe` and `layout`, for example `node tests/browser.mjs wardrobe`.

`node tools/build-preview.mjs <folder>` makes a copy for hosting elsewhere. Add `showcase` to unlock everything in it.

## Deploy to GitHub Pages

1. Push to `main`.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`.

All paths are relative, so it works under `/I-R-L/`. `.nojekyll` tells Pages to serve the files as they are.

## Credits

Artwork is original. Fonts are Alegreya and Alegreya Sans, under the SIL Open Font License (see `assets/fonts`).
