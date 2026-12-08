# HISAB BUDDY

A calm, bilingual (Bangla + English) business ledger for online sellers in Bangladesh. Built with React, TypeScript, Tailwind CSS, Framer Motion, Recharts, Zod, and Firebase (Authentication + Cloud Firestore).

---

## Setup Guide (Step-by-Step)

### 1. Create a Firebase project & Web app
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a new project (Spark free plan works).
2. Inside the project, click **Add app** and choose **Web** (`</>`).
3. Register a nickname (for example `hisab-buddy-web`) and copy the `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

### 2. Enable Email / Password Authentication
1. In the Firebase Console, open **Authentication** -> **Sign-in method**.
2. Click **Email/Password**, enable **Email/Password**, and save.

### 3. Create Cloud Firestore
1. Open **Firestore Database** -> **Create database**.
2. Choose **Production mode**.
3. Pick `asia-south1` (Mumbai) or the region closest to Bangladesh.

### 4. Publish `firestore.rules`
Either:
- **Firebase Console**: Open **Firestore Database** -> **Rules**, paste the entire contents of `firestore.rules`, and click **Publish**.
- **Firebase CLI**:
  ```bash
  npm install -g firebase-tools
  firebase login
  firebase use --add
  firebase deploy --only firestore:rules
  ```

### 5. Run locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` values:
   ```bash
   cp .env.example .env
   ```
   *(If you are using a named Firestore database instead of `(default)`, also set `VITE_FIREBASE_DATABASE_ID`.)*
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Run unit tests and type-checking:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

### 6. Push to GitHub
```bash
git init
git add .
git commit -m "Initial HISAB BUDDY release"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 7. Deploy to Netlify (Static Site)
1. Log in to [Netlify](https://app.netlify.com/) and choose **Add new site** -> **Import an existing project**.
2. Connect your GitHub repository. `netlify.toml` automatically sets:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node version: `20`
   - SPA fallback redirect (`/* -> /index.html`, status `200`) and strict CSP/security headers.
3. In **Site configuration** -> **Environment variables**, add:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID` (leave blank if using `(default)`)
4. Click **Deploy site**.

### 8. Authorize your Netlify domain in Firebase
1. Copy your live Netlify URL (for example `hisab-buddy.netlify.app`) and any custom domain.
2. Open Firebase Console -> **Authentication** -> **Settings** -> **Authorized domains**.
3. Click **Add domain** and add your Netlify / custom domain.

### 9. Recommended Optional Hardening
- **Firebase App Check**: Register your site with reCAPTCHA v3 / Enterprise in Firebase App Check and enforce it on Firestore and Authentication.
- **Email enumeration protection**: Keep Firebase Authentication's Email Enumeration Protection enabled (default on newer projects).
- **Translated email templates**: Customize the Verification and Password Reset email templates in Firebase Authentication -> **Templates**.
- **Budget alerts**: Set a free-tier usage alert in Google Cloud Billing so unexpected spikes notify you early.

---

## 10. How to Add a New Feature

Every feature lives in its own folder under `src/features/` and registers in `src/features/navRegistry.ts` and `src/routes.tsx`:

1. Copy `src/features/_template/` to a new folder, e.g. `src/features/expenses/`.
2. Rename `TemplatePage` -> `ExpensesPage` and `templateManifest` -> `expensesManifest` with a unique `id`, `path` (`/expenses`), `icon`, `labelKey`, and `order`.
3. Add the matching `labelKey` (e.g. `'nav.expenses'`) to **both** `src/i18n/en.ts` and `src/i18n/bn.ts`.
4. Add the navigation item to `navRegistry` in `src/features/navRegistry.ts` and its `React.lazy` import to `src/routes.tsx` (keep `navRegistry` free of page imports so route chunks stay split).
5. If your new feature stores data in a new Firestore subcollection under `/businesses/{uid}/...`, add a matching rules block (including `allow delete: if false;`) to `firestore.rules` and deploy it.

---

## 11. Installable App (PWA) Guide

HISAB BUDDY is an **installable Progressive Web App (PWA)** — one **Download App** button installs the same live web application directly from your browser onto Android, iPhone/iPad, Windows, Mac, Linux, and Chromebook without any app store. It is **not** a Google Play Store or Apple App Store listing.

> **Important Note on Preview vs Live URL:** Inside embedded preview iframes (such as the Google AI Studio workspace preview), browsers suppress `beforeinstallprompt` and home-screen installation. Deploy to your **live HTTPS Netlify URL** to test real installation across phones and computers.

### How to Install on Each Device
- **Android (Chrome / Edge / Samsung Internet)**: Open your live HTTPS URL and tap **Download App** (below **Create an account** on the login page, or **Install app** in the sidebar), then confirm **Install**.
- **iPhone & iPad (Safari / iOS 16.4+)**: Open the link in **Safari**, tap **Download App**, and follow the 3-step guide (**Share** -> **Add to Home Screen** -> **Add**). When opening from the Home Screen icon the first time, log in once (iOS keeps standalone storage separate from Safari; your Firestore data syncs immediately).
- **Facebook / Instagram / TikTok In-App Browsers**: Tap the top-right three-dot menu -> **Open in browser** (Chrome or Safari), then tap **Download App**.
- **Windows / Linux / Chromebook (Chrome or Edge)**: Click **Download App** or the install icon in the address bar.
- **macOS Safari 17+**: Choose **File -> Add to Dock** in the Safari menu bar.

### How to Uninstall
- **Android**: Long-press the **HISAB BUDDY** icon -> **Uninstall** (or drag to Uninstall).
- **iPhone / iPad**: Long-press the **HISAB BUDDY** icon -> **Remove Bookmark / Delete Bookmark**.
- **Desktop Chrome / Edge**: Open the installed app -> top-right `...` menu -> **Uninstall HISAB BUDDY**.
- **macOS Dock**: Right-click the Dock icon -> **Options -> Remove from Dock**.

### Automatic Updates & Unsaved Form Protection
- The Workbox service worker caches only the static app shell (`js`, `css`, `html`, icons, fonts) and **never intercepts or caches Firebase Auth/Firestore API requests**.
- Updates use prompt mode (`registerType: 'prompt'`): when a new deploy is detected on startup, tab focus, or hourly checks, a calm **"A new version is ready"** toast appears with an **Update** button. Active unsaved forms are never force-reloaded.

### Verifying PWA & Bundle Performance Locally
1. Run a production build and inspect the bundle treemap (`dist/stats.html`):
   ```bash
   npm run build
   npm run analyze
   ```
2. Preview locally or open your deployed HTTPS site in Chrome DevTools:
   - **Application -> Manifest**: verify all icons (`48`–`512`, `maskable-icon-512x512.png`), `start_url: /?source=pwa`, `display: standalone`, and shortcuts.
   - **Application -> Service Workers**: verify `/sw.js` is active and Firestore requests bypass Workbox cleanly.
   - **Lighthouse (Mobile preset)**: run **Performance** and **PWA** checks against your production preview/Netlify URL.

### Optional Future Store Packaging
If you later decide to distribute via app stores while keeping the same codebase:
- **Google Play Store**: wrap your live HTTPS PWA URL with [PWABuilder](https://www.pwabuilder.com/) as a Trusted Web Activity (TWA).
- **Apple App Store**: wrap the built `dist/` bundle with [Capacitor](https://capacitorjs.com/).

---

## 12. Return Deduction Rule (Live Calculation)

- **Matched returns only**: A return is deducted from Total Revenue, Total Profit, charts, and customer/product rankings **only if** it matches a saved sale in the app. Unmatched returns are still saved and visible under **Returns** (and listed under *Recorded but not deducted* on the Total Revenue and Total Profit pages), but deduct `৳0`.
- **How matching works**:
  1. If a return was linked via **Pick from a saved sale** (`linkedSaleId`) and that sale exists and is not yet matched by an earlier return, it matches that sale.
  2. Otherwise it matches the oldest unmatched saved sale with the same normalized phone number (Bangla/English digits normalized, `+8801XXXXXXXXX` matched with `01XXXXXXXXX`) and normalized product name (trimmed, collapsed spaces, case-insensitive).
  3. One sale can be matched by at most one return (processed chronologically by `createdAt`), and deductions are capped at the matched sale's `sellingPrice` and `profit` using integer paisa arithmetic.
- **Calculated live, never stored**: Match status (`deducted` / `not_deducted`) and deducted amounts are never written to Firestore (`effectiveReturns` in `src/lib/calc.ts` computes them live on every device). Editing a sale or return updates all totals and charts everywhere automatically.

---

## 13. Troubleshooting

- **Blank page after deploy**: Confirm all six `VITE_FIREBASE_*` environment variables are set in Netlify (and redeploy after adding them) and that `netlify.toml` SPA redirects are active.
- **`permission-denied` errors**: Ensure `firestore.rules` was published to the active Firestore database, the user is signed in, and `ownerId` matches `request.auth.uid`.
- **`auth/unauthorized-domain`**: Add your Netlify domain (or `localhost`) under Firebase Console -> Authentication -> Settings -> Authorized domains.
- **`auth/operation-not-allowed`**: Enable **Email/Password** in Firebase Console -> Authentication -> Sign-in method.
