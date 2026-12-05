# RackIt Web

The RackIt marketplace as a web app: the same screens, features and design as the Android app
(React + Vite + three.js). Runs entirely in the browser; data is saved in the browser
(localStorage, photos in IndexedDB).

## Deploy to Vercel
1. On vercel.com: **Add New → Project → Import** the `RackIt` GitHub repo.
2. Set **Root Directory** to `web` (Vercel detects Vite automatically).
3. Click **Deploy**. Every push to `main` redeploys.

## Run locally
```
cd web
npm install
npm run dev
```

## Shared accounts and listings with Supabase (optional)

Without keys the site runs in **demo mode**: everything stays in the visitor's browser. Add a free Supabase project and everyone shares the same accounts, listings, photos, reviews, saved items and live chat.

1. Go to https://supabase.com, sign in, and click **New project** (free plan is fine). Pick a region close to Liberia (e.g. Frankfurt or London).
2. Open **SQL Editor → New query**, paste everything from `web/supabase/schema.sql`, and click **Run**. This creates the tables, security rules, live updates and the `photos` storage bucket.
3. Open **Authentication → Sign In / Providers → Email** and turn **off "Confirm email"**. (RackIt signs people in with phone + PIN, which Supabase stores as a private email login.)
4. Open **Project Settings → API** and copy the **Project URL** and the **anon / publishable key**.
5. In Vercel open your RackIt project → **Settings → Environment Variables** and add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon key
6. **Deployments → ⋯ → Redeploy**. The site is now in cloud mode: the demo listings and "Reset demo data" disappear, and new sign-ups are real accounts.

For local testing, copy `.env.example` to `.env.local`, fill in the two values, and run `npm run dev`.

**Security note:** a 4-digit PIN is easy to guess. Supabase rate-limits sign-in attempts, but before a big launch consider longer PINs or SMS codes (Supabase Phone auth with Twilio).
