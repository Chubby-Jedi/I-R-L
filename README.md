# I-R-L

Level up your real life.

Do something good in real life, check it off, earn coins and XP, and dress up a hero who grows with you. Plain HTML, CSS and JavaScript. No build step, no ads, nothing for sale. Accounts are optional.

## Run it

JavaScript modules need a web server, so opening `index.html` directly will not work.

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## How it plays

- **Rewards** follow effort: Quick 2 coins, Easy 5, Moderate 10, Demanding 15, Heroic 20, Grand goal 50. The hero and the activity's stat each gain the same amount of XP.
- **Schedules:** daily (resets at local midnight), weekly (resets Monday), repeatable (cooldown plus a daily reward limit), one time.
- **Honest play:** each category has its own daily coin limit (40 to 60). The deed that reaches the limit pays what is left of it, with full XP, and says so first. Anything after that is still recorded in your history, without a reward.
- **Undo:** the latest activity can be undone for 10 minutes, unless its coins are spent.
- **Stats and titles:** each category trains a stat from level 1 to 100. Levels 5, 10, 20, 30, 40, 50, 60, 75, 90 and 100 each give a title. Levels 3, 7, 14, 50 and 100 give items that are never sold.
- **Same deed, other words:** typing "post office" counts as the catalog activity, with its cooldown and limits. Near misses are suggested first. The database applies the same rule to accounts.
- **Quests** are suggested each day, week and month from a catalog of 551 activities, only from the interests a player picks when there are any, and matched to how often each deed happens in real life.
- **Paths** are 56 chains of three to five tiers. Each takes one step a day at most, waits as long as it has to, and pays a prize for every finished tier. Health paths use a goal the player sets. Any catalog activity can be logged at any time.
- **Adventurer's Journey** gives one reward on each day a player shows up. Missed days change nothing.
- **Pins:** the pin on any activity puts it on the Daily, Weekly or Monthly tab of Home until it is taken off. It never changes what the activity pays, only offers what fits how often it pays, and has nothing to do with favorites. Goals of the week can be pinned too, up to six, for one week.
- **Own tasks** can be edited, archived and deleted under Activities, My own. History stays. A looser limit starts once the day, week or month that was already paid for is over (`js/core/custom.js`, and `irl.judge` in the database).
- **Exceptional Effort** adds 25% to a deed from today, three times a day at most, once per activity. Exercise, food, sleep, spending and screen time are left out. The numbers are in `BOOST` in `js/data/config.js`, and again in the `boost_rules` table, which `tools/build-catalog-sql.mjs` fills from there.
- **Colors:** hats, tops, armor, legwear, shoes, gloves, capes, wings and horns can be recolored for free, in up to three parts. Colors are saved per item and never make a new item.
- **Collections** counts every item once, from the catalog. Friend rewards and retired or limited items are shown beside the total and never hold it back.
- **Invites** need an account. A friend counts after a finished hero and five paid deeds on three different days, by the server's clock.
- **Wishlist:** the heart on any item saves it. One wish is featured on Home with its price or what it still needs. A wish clears itself once the item is owned.
- **Weekly recap** under Progress adds up any week in the history and compares it with the week before.
- **Challenges** are optional and shared by two to five friends for one week. Each hero's part has a limit, so nobody can carry or farm one. The server counts them, tells members a name and a number, and never which activities. Finished challenges earn three cosmetics. Guests see a marked demo without rewards. The numbers are in `js/data/challenges.js`.
- **Stronghold:** five rooms with three stages each, and places for furniture. Trying a piece costs nothing, saving keeps only what is owned, and nothing in it changes the game. Friends see it only after its owner switches that on.
- **Quest Journal** shows due dates, pins and suggestions by day, week and month. A date that goes by costs nothing. Three tasks can be today's focus.
- **Themed sets** count what is already owned. Three of the eight are starter sets at first-week prices. The scene behind a set is optional. The sixth piece brings a title and an aura that are never sold.
- **Pets** can be petted, played with and dressed up. There is no hunger and no reward, so there is nothing to miss.
- **Dressing Room:** try any mix on, see what it costs, buy only after a confirmation, or save it as a plan.
- **Days off** cost nothing. There are no streaks to break.

## Where things live

| Path | What it holds |
| --- | --- |
| `js/data/config.js` | Rewards, limits, XP curve, weekly goals |
| `js/data/activities.js` | Categories and starter activities |
| `js/data/catalog.js` | The 551 activity catalog, and the ids that were folded into others |
| `js/data/paths.js` | Paths and their tiers |
| `js/data/legacy.js` | The frequencies from before version 3, to recognize activities nobody edited |
| `js/data/cosmetics.js`, `collection.js` | Shop items, prices, rarities |
| `js/data/journeys.js` | Login reward collections. Add an entry to start another |
| `js/data/cloud.js` | Public address and key for cloud saves. Empty means device only |
| `js/data/character.js` | Free character options |
| `js/data/artwork.js` | How each picture file fits the hero |
| `js/data/progression.js` | Titles and achievements |
| `js/core/game.js` | The rules, as pure functions |
| `js/core/colors.js`, `js/data/dyes.js`, `swatches.js` | Item colors: the rules, which paint each item is made of, and the palette |
| `js/core/boost.js`, `js/core/collection.js` | Exceptional Effort, and the collection counts |
| `js/data/referrals.js`, `js/ui/invite.js` | Friend rewards. The rules that matter are in `supabase/1-schema.sql` |
| `js/data/challenges.js`, `js/core/challenges.js`, `js/ui/challenges.js` | Fellowship challenges. The rules that count are in `supabase/1-schema.sql` |
| `js/core/wishes.js`, `js/core/recap.js` | Wishlist and weekly recap, each with a screen of the same name in `js/ui/` |
| `js/ui/party.js`, `js/ui/steady.js` | Celebrations, and what keeps taps from getting lost or counted twice |
| `js/data/frames.js`, `covers.js` | Written by `tools/build-frames.mjs` and `tools/build-covers.mjs`: where each item sits in its picture, and what hides it. Run both after changing artwork |
| `js/ui/feedback.js` | The tester feedback form and the admin's reading page |
| `js/core/quests.js`, `journey.js` | Suggested quests and login rewards |
| `js/cloud/` | Google sign-in, syncing, joining two devices' progress |
| `supabase/` | Database rules and the setup guide |
| `css/look.css` | The 2.0 look: colors, shapes, navigation and the layout of every screen. Loaded last |
| `tools/build-boot.mjs`, `js/data/artversion.js` | **Run it after any change to `js/`, `css/` or `assets/`.** It writes the version of every file into `index.html`, so players get new files at once and keep the rest. A unit test fails if it was forgotten |
| `sw.js`, `js/ui/keepfiles.js` | Keeps the game's files on the player's device, which makes coming back quick. Without it the game loads the ordinary way |
| `js/ui/patch.js` | Changes only the parts of a screen that are different, so buttons stay put under the finger |
| `js/data/handling.js`, `js/ui/motion.js`, `js/ui/handfx.js` | How each held item is used, how the arm moves, and the small effects that go with it |
| `js/ui/graphics.js` | Low, Medium and High graphics, kept per device |
| `js/data/light.js`, `js/ui/relight.js` | The light in each scene and room, and what puts it on the hero. The picture files stay unlit |
| `tools/paint-backgrounds.mjs`, `tools/backgrounds/` | Paints the 960 x 600 backgrounds from code. Also notes where moving water is open, in `js/data/water.js`. Painters think in 480 x 300 places of two by two pixels |
| `tools/scenes/*.blood` | Scene studies written in Blood, made while the look was decided. The game does not load them |
| `js/data/stronghold.js` | Rooms, their stages and slots, and every decoration. To add one: a row here, its drawing in `tools/stronghold/decor.mjs`, then `node tools/build-stronghold.mjs` and `node tools/build-catalog-sql.mjs`. Rules are in `js/core/stronghold.js`, screens in `js/ui/stronghold.js` and `room.js` |
| `js/core/journal.js`, `js/ui/journal.js` | The Quest Journal: due dates, today's focus, calendar and filters. It never pays anything itself |
| `js/data/sets.js`, `js/core/dressing.js`, `js/ui/dressing.js` | Themed sets, and the Dressing Room with planned outfits |
| `js/data/pets.js`, `js/ui/petmoves.js`, `js/ui/pets.js` | Each pet's character, its moves, and its accessories (drawn by `tools/hero-art/petgear.mjs`) |
| `js/ui/festival.js`, `js/ui/party.js` | The big moments: which one plays, and the pixel scene drawn for each |
| `js/data/trails.js`, `tools/stronghold/trails.mjs` | The painted trail behind each category's Paths |
| `js/core/nextup.js`, `js/ui/progress.js` | The five parts of the Progress page, and what is closest to done |
| `js/data/aliases.js`, `js/core/match.js` | Other words for the same activity, and how typed text is matched |
| `js/data/ambience.js`, `praise.js` | What moves in each background, and completion messages |
| `js/core/save.js` | Save format, validation, storage |
| `js/core/avatar.js` | Stacks the pixel layers into a hero |
| `js/core/art.js` | Turns heroes and backgrounds into page elements |
| `js/ui/heroes.js` | Loads the artwork and animates heroes |
| `js/social/` | Demo Fellowship, and the only code allowed to share anything |
| `assets/pixel/` | One transparent PNG per item and per feature |
| `js/ui/` | Screens, dialogs and effects |

### Artwork

Every cosmetic is a separate layer, never a finished character. To replace one, save a new PNG over the old file: same name, same size (320 x 608, or 512 x 608 for wide items), fully opaque or fully clear pixels, at most 255 colors. Positions are in `art-tests/template-v3/template.json`. The programs that draw the current set are in `tools/hero-art/`.

To add a cosmetic, add a line to `cosmetics.js` and its picture at `assets/pixel/items/<slot>/<id>.png`. For hats, clothes, gloves, capes and wings, then run `node tools/build-dyes.mjs` so the item can be recolored. If it can be hidden under other clothes, list it in `HIDDEN_BY` in `artwork.js`. The tests fail if any of this is missing. Never rename an id that has shipped, because saves refer to it.

## Saves

Without an account, progress is kept in this browser only. With one, it is also kept in Supabase: see [supabase/SETUP.md](supabase/SETUP.md). Settings has export and import. Imports are checked, unknown items are dropped, and the save being replaced is kept as a backup. Clearing browser data erases progress.

## Test

The rules need only Node 20 or later:

```bash
npm test
```

The browser tests play the app in Chromium:

```bash
npm install && npx playwright install chromium
```

```bash
npm run test:browser
```

They split into `tasks`, `play`, `taps`, `rpg`, `journey`, `shop`, `wardrobe`, `paths`, `beta`, `colors` and `layout`, for example `node tests/browser.mjs wardrobe`.

`npm test` also checks the database rules when it finds a disposable Postgres on port 5544, and marks them as skipped when it does not. Never point it at the real project. One way to start such a database:

```bash
docker run --rm -d -p 5544:5432 -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16
```

```bash
npm run test:cloud
```

Set `PGURL` to use a database elsewhere. Sign-in is a stand-in there; the database rules are the real files. The same stand-in runs the two-browser tests:

```bash
node tests/cloud-browser.mjs
node tests/playtest.mjs     # the playtest bugs, wishlist, recap, challenges and moving scenes, on three screen sizes
node tests/realm.mjs phone   # Stronghold, Journal, sets, pets, toys, celebrations, trails, Dressing Room and Progress (or tablet, desktop)
node tests/qa.mjs iphone     # what beta players reported, goals, the home room and graphics settings (or phone, android, desktop)
node tests/heads.mjs        # every race on every screen, in browsers that misbehave
```

`node tests/preview.mjs iphone` (or `android`) tries items on under bad conditions: slow or failing downloads, too little memory, private browsing, hurried taps. It is Chromium imitating a phone, so check a real one before a release.

`node tools/build-preview.mjs <folder>` makes a copy for hosting elsewhere. Add `showcase` to unlock everything in it.

## Deploy to GitHub Pages

1. Push to `main`.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`.

All paths are relative, so it works under `/I-R-L/`. `.nojekyll` tells Pages to serve the files as they are.

## Credits

Artwork is original. Fonts are Alegreya and Alegreya Sans, under the SIL Open Font License (see `assets/fonts`). `js/vendor/supabase.js` is supabase-js 2.121.0, MIT License.
