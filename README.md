# RackIt: Liberia's second-hand marketplace (Android)

Sell what you don't need, buy for less from people near you. Native Android app built with
Kotlin + Jetpack Compose, with a three.js 3D hero and Liberian flag colours.

## Features
- **Sign up / log in** with phone number + 4-digit PIN, county, town and profile photo
- **Home:** 3D Liberian price tag, categories, "Fresh today", "Near you" (your county), deals, full feed
- **Search & filters:** keyword, category, county (all 15), condition, price range, sort; recent searches
- **Sell:** up to 8 photos (system photo picker), title, category, condition, price (L$ or US$), "open to offers", description, location, delivery; edit, bump to top, mark as sold, relist, delete
- **Item page:** photo slider + full-screen view, price, condition, views and saves, seller card, safety tips, similar items, share
- **Chat:** per-item chats, quick replies, price offers, photo messages, typing indicator, unread badges, call / WhatsApp
- **Make an offer** from the item page or chat
- **Seller profiles:** listings, sold count, verified badge, star ratings and reviews
- **Saved items** (hearts), **My listings** with view stats
- **Safety centre** with tips for meeting and paying safely
- **L$ / US$ switch** with editable exchange rate
- Animated splash, onboarding, sliding transitions, floating nav bar, stagger-in grids, bouncy buttons, confetti

Data is stored on the device with sample listings. Sample sellers reply to chats and offers automatically for demo purposes.

## Web app
The `web/` folder holds the same app for browsers (React + Vite). Deploy it free on Vercel: import this repo and set **Root Directory** to `web`. See `web/README.md`.

## Getting the APK
- **GitHub Actions:** every push to `main` builds `RackIt.apk` (Releases page / Actions artifacts)
- **Codemagic:** add this repo at codemagic.io and run the **RackIt APK** workflow (`codemagic.yaml`)
- **Android Studio:** open the folder and press Run, or `./gradlew assembleRelease`

## Credits
- 3D: [three.js](https://threejs.org) r158 (MIT), bundled in `app/src/main/assets`
- Font: Plus Jakarta Sans (SIL Open Font License)

## Next steps
- Cloud backend (Supabase / Firebase) for shared listings, real-time chat and phone OTP login
- Listing moderation and reporting
- Promoted listings for income

Demo seller names and phone numbers are fictional.
