# Supabase setup

Ten minutes, once. This is the only thing requirement 4 is waiting on.

## 1. Make the project

1. Go to **supabase.com**, sign in, **New project**
2. Name it `echo`. Pick the region closest to Philadelphia (East US)
3. Set a database password and **save it somewhere**. You will not be shown it again
4. Wait about two minutes while it provisions

## 2. Create the tables and the security rules

1. Left sidebar, **SQL Editor**, then **New query**
2. Paste the whole of `src/supabase/schema.sql` and press **Run**
3. It should say Success. If it complains that a policy already exists, the file
   has been run before and that is fine

## 3. Make the two demo accounts

Requirement 4 needs two people, so it needs two accounts.

1. Left sidebar, **Authentication**, then **Users**, then **Add user**,
   then **Create new user**
2. Make these two, ticking **Auto Confirm User** both times:
   - `joanne@echo.test`
   - `mia@echo.test`
   - use any password you will remember, the same one for both is fine

## 4. Seed the capsules

1. **SQL Editor**, new query, paste the whole of `src/supabase/seed.sql`, **Run**
2. The inserts say **"Success. No rows returned"**. That is correct: `INSERT`
   does not return rows
3. Now check it actually landed. New query, paste all of
   `src/supabase/verify.sql`, Run. You want:

   | capsules | members | presence_rows | sealed_cards | is_open |
   |---|---|---|---|---|
   | 3 | 2 | 2 | 2 | false |

   `is_open` being **false** is the seal holding.

   **If members, presence_rows or sealed_cards come back 0,** the seed looked up
   the two accounts by email, found nothing, and inserted nothing without
   erroring. Run `select email from auth.users;` and check they are exactly
   `joanne@echo.test` and `mia@echo.test`

## 5. Give the app the keys

These live on two different pages.

**The URL.** Left sidebar, **Project Settings**, then **Data API**. The box says
`https://<ref>.supabase.co/rest/v1/`. The Project URL is that **without the
`/rest/v1/`** on the end:

```
https://<ref>.supabase.co
```

**The key.** Left sidebar, **Project Settings**, then **API Keys**. Depending on
how new your dashboard is this is labelled either **anon public** (a long JWT
starting `eyJ`) or **Publishable key** (starting `sb_publishable_`). Either one
works with supabase-js. Copy that one.

**Never copy `service_role` or anything labelled Secret key.** Those bypass
every policy in `schema.sql`.

Then in this folder: `cp .env.example .env`, and paste both values in

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
```

**Never copy the `service_role` key.** It ignores every security rule in
`schema.sql`, which would make requirement 4 a lie.

4. Restart with the cache cleared, because env values are baked into the bundle:

```bash
npx expo start -c
```

## 6. Send me the two values

Paste the Project URL and the anon key back into the chat and I will wire
`usePresence` to Realtime and add the panel that shows the withheld response, so
requirement 4 can be demonstrated rather than described.

The anon key is meant to be public, it ships inside the app either way, and the
row-level security policies are what actually protect the data.

## Two things that will bite

**Realtime is opt-in per table.** The last line of `schema.sql` does it. Without
it, the other phone's arrival never arrives and requirement 4 fails silently.

**A free project pauses after about a week of no traffic.** Open the dashboard
the day before the demo to wake it. Meeting III is 30 Nov to 3 Dec.
