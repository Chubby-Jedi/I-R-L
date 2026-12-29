# Turn on Google sign-in and cloud saves

You need a Supabase account and a Google account. Google and Supabase move their menus around, so a name may differ slightly from what is written here.

**What is secret:** the Google client secret goes into Supabase and nowhere else. The Supabase `secret` / `service_role` key and database password are never needed by this game. Do not put any of them in GitHub.

Throughout, `YOUR-REF` is your Supabase project's id, and the site address is `https://chubby-jedi.github.io/I-R-L/`. Change it if yours differs.

## 1. Supabase: make the project and the tables

1. At [supabase.com/dashboard](https://supabase.com/dashboard), choose **New project**. Pick a region near your players and save the database password in a password manager.
2. Open **SQL Editor**. Paste all of `supabase/1-schema.sql` and press **Run**.
3. Do the same with `supabase/2-catalog.sql`.
   Already set up? After an update that changes these files, run both again, in the same order, **before** the new site goes live. They can be run any number of times and never delete a player's progress.
4. Note your **Project URL**, which looks like `https://YOUR-REF.supabase.co`.

## 2. Google: make the sign-in client

1. At [console.cloud.google.com](https://console.cloud.google.com/), create a project named I-R-L.
2. Open **Google Auth Platform**. Under **Branding**, fill in the app name, support email and contact email.
3. Under **Audience**, choose **External**.
4. Under **Data Access**, keep only the basic scopes: `openid`, `userinfo.email`, `userinfo.profile`.
5. Under **Clients**, choose **Create client**, then **Web application**.
   - **Authorized JavaScript origins:** `https://chubby-jedi.github.io` (no path). For local testing, also add `http://localhost:8080`.
   - **Authorized redirect URIs:** `https://YOUR-REF.supabase.co/auth/v1/callback`
6. Copy the **Client ID** and **Client secret**.
7. When it works and you want other people in, go to **Audience** and choose **Publish app**.

## 3. Supabase: connect Google

1. **Authentication > Sign In / Providers > Google:** switch it on, paste the Client ID and Client secret, and save.
2. **Authentication > URL Configuration:**
   - **Site URL:** `https://chubby-jedi.github.io/I-R-L/`
   - **Redirect URLs:** add `https://chubby-jedi.github.io/I-R-L/` and, for local testing, `http://localhost:8080/`
3. Switch off sign-in methods you do not use, such as Email.

## 4. The game: point it at your project

Open **Project Settings > API Keys** and copy the **Publishable key** (`sb_publishable_...`). The older `anon` `public` key also works. This key is meant to be public: the database rules are what protect the data.

Put both values in `js/data/cloud.js`:

```js
export const CLOUD = { url: 'https://YOUR-REF.supabase.co', key: 'sb_publishable_...' };
```

## 5. Check it with your own account

1. Run it locally at `http://localhost:8080/`, sign in, and choose **Move my progress**.
2. Sign in from a different browser. The same hero should appear.
3. Claim a Journey reward in one browser, then try in the other. It should refuse.
4. In Supabase, **Advisors > Security** should show no table without row-level security. It will list warnings that signed-in users can run functions such as `claim_journey`. Those are intended: they are the only way to change anything.

## 6. Beta testers and their feedback

- **Letting testers in:** in Google Auth Platform under **Audience**, either publish the app or add each tester as a test user. Otherwise Google turns them away.
- **Reading feedback:** only accounts you list can. Sign in to the game once, find your username under **Fellowship > My profile**, then run this in the SQL Editor with your own username:

```sql
insert into public.admins select user_id from public.profiles where username = 'your.username' on conflict do nothing;
```

Reload the game. Settings now has **Read tester feedback**. To take it back, delete the row from `admins`.

## After every update to items, activities or journeys

```bash
node tools/build-catalog-sql.mjs
```

Then run the new `2-catalog.sql` in the SQL Editor **before** the new version goes live. Running either file again keeps all player data.

## Good to know

- **Email addresses** are kept by Supabase Auth, as sign-in requires. The game never reads, shows or shares them. Players appear by a username they can change, starting as something like `hero.4f2a91c0`.
- **What the server enforces:** prices, levels needed, one Journey reward per local day by the server's clock, who may read what, and a ceiling on coins and XP based on the recorded history. **What it cannot know:** whether somebody really washed the dishes. A determined cheat could still invent check-ins, but it affects only their own save, since nothing is ranked or sold.
- **Invites:** the server counts friends, days and rewards, and refuses self-invites, second invites, accounts older than a week or older than the inviter, and more than ten a day per inviter. It cannot tell two Google accounts of one person apart. The rewards are cosmetic, so there is little to win.
- **Feedback** is stored without check-ins, balances or email. Screenshots are redrawn on the device first, which removes the place and time a photo may carry.
- **Backups:** `save_backups` keeps one copy a day for 14 days. Only you can read it, from the dashboard.
- **Free projects** on Supabase may be paused after a period without use. The game then keeps working on each device and syncs when the project is back.
- **Deleting a player** under **Authentication > Users** removes everything of theirs.
