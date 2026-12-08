# RackIt mobile (iPhone + Android)

React Native + Expo version of RackIt. Same Supabase backend and features as the web app
(`../web`): phone + password accounts, listings with up to 8 photos, search and filters, live chat with offers,
photos and typing indicators, saved items, seller profiles and reviews, L$/US$ switch.

Added for the App Store: in-app **Delete account**, **Report** listings and users, **Block** users,
Terms acceptance at sign-up, and links to the privacy policy and terms (`web/public/privacy.html`, `terms.html`).

## Build for iPhone without a Mac (Expo cloud builds)

You need a free account at https://expo.dev and Node.js on your Windows PC.

```bash
cd mobile
npm install
npx eas-cli@latest login
npx eas-cli@latest init                       # links the project to your Expo account (first time only)
npx eas-cli@latest build --platform ios --profile production
```

When asked, sign in with your Apple Developer account and let Expo create the certificates
and provisioning profile. The bundle ID is `com.freedomstudio.rackit`.

Then send the build to App Store Connect:

```bash
npx eas-cli@latest submit --platform ios --latest
```

Before running `submit`, put the app's **Apple ID** (a number in App Store Connect →
App Information) in `eas.json` → `submit.production.ios.ascAppId`.

Android: `npx eas-cli@latest build --platform android --profile production` makes an `.aab` for Google Play.

## Backend changes this app needs (one time)

1. Run the new **Reports** section at the end of `web/supabase/schema.sql` in the Supabase SQL Editor.
2. Deploy the account-deletion function: `supabase functions deploy delete-account` (keep JWT verification on).

## Develop

```bash
npm install
npx expo start          # needs a development build because of native modules
npm run typecheck
```

The Supabase URL and public anon key are in `.env` and `eas.json`. They are safe to ship;
data is protected by Row Level Security.
