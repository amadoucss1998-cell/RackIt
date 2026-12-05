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

## Shared accounts and listings with Supabase 

RackIt needs a free Supabase project (without it the site shows a setup screen). Everyone then shares the same accounts, listings, photos, reviews, saved items and live chat.

1. Go to https://supabase.com, sign in, and click **New project** (free plan is fine). Pick a region close to Liberia (e.g. Frankfurt or London).
2. Open **SQL Editor → New query**, paste everything from `web/supabase/schema.sql`, and click **Run**. This creates the tables, security rules, live updates and the `photos` storage bucket.
3. Deploy the two functions (code in `web/supabase/functions`):
   - `supabase functions deploy signup --no-verify-jwt`: creates phone + password accounts that work straight away (no confirmation email) and saves the security question.
   - `supabase functions deploy recover --no-verify-jwt`: "Forgot password?" (answer the security question, choose a new password; 5 wrong answers lock it for 15 minutes).
4. Open **Project Settings → API** and copy the **Project URL** and the **anon / publishable key**.
5. In Vercel open your RackIt project → **Settings → Environment Variables** and add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon key
6. **Deployments → ⋯ → Redeploy**. The site is now live with real accounts.

For local testing, copy `.env.example` to `.env.local`, fill in the two values, and run `npm run dev`.

**Accounts:** people sign up with phone number + password (8+ characters). "Forgot password?" on the login screen uses the security question each user picks at sign-up (they can change it in Profile → Security question). As a last resort you can reset a password in Supabase → Authentication → Users.
