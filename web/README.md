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
