# Supabase setup

Ten minutes, once. Needed for presence and for the sealed cards.

## 1. Make the project

1. Go to **supabase.com**, sign in, **New project**
2. Name it `echo`. Pick the region closest to Philadelphia (East US)
3. Set a database password and **save it somewhere**. You will not be shown it again
4. Wait about two minutes while it provisions

## 2. Create the tables and the security rules

1. Left sidebar, **SQL Editor**, then **New query**
2. Paste the whole of `src/supabase/schema.sql` and press **Run**, then do the
   same for `migration-002.sql`, `migration-003.sql` and `migration-004.sql`,
   in that order. All four are re-runnable
3. It should say Success. If it complains that a policy already exists, the file
   has been run before and that is fine

## 3. Make the two accounts

The unlock condition involves two people, so it needs two accounts.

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

A working `.env` is already committed and points at the project this app
was built against, so there is nothing to do unless you are pointing it at a
new project. In that case edit `.env` in this folder and replace both values

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
```

**Never copy the `service_role` key.** It ignores every security rule in
`schema.sql`, which is the only thing keeping the sealed cards sealed.

4. Restart with the cache cleared, because env values are baked into the bundle:

```bash
npx expo start -c
```

## 6. Check it

```bash
npm run test:db
```

Nine checks, against the real project. It signs in as both accounts and
verifies what the database actually returns: one card while sealed, both once
both are at the spot, that one client cannot write the other's presence row,
and that the arrival propagates in about a second. It resets the project to
sealed when it finishes.

## Two things that will bite

**Realtime is opt-in per table,** and `presence` needs `replica identity full`.
The last block of `schema.sql` does both. Without them the other phone's
arrival never arrives and nothing reports an error.

**A free project pauses after about a week of no traffic.** Open the dashboard
to wake it before you need it.
