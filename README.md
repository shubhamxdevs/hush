# hush.

A personal journal, notebook, wishlist and practice tracker. This project is independent of your other repositories.

## Start with the interface

Use Node 22.14 or newer. From the folder with package.json, run these in Git Bash.

```sh
npm ci
npm run dev
```

Open the address Vite prints. The default is http://localhost:5173. No cloud credentials are needed for the device journal. Open Profile to change your name and photo. Use the layers icon in the top bar to change backgrounds. If you only want the offline edition, build with VITE_DEVICE_ONLY=true and serve dist over HTTPS. The Android service worker is enabled in production builds only.

## Appearance

Open Background in the top bar or open Settings. Choose Clean (the default), Matte, Sketch, Glass or Dot grid. Tab into the swatches, use the arrow keys to switch, then Escape to close. The sun and moon toggle light and dark independently. Both choices are remembered in this browser. Earlier Sketch preferences are preserved.

## Using it

- Today saves the text draft as you type. Add an optional mood and photo, then press Save entry or Ctrl+Enter. The year follows the device date. Choose a dot to see that day. Darker dots in Paper mean more saved items, lighter ones in Midnight mean the same. Targets do not affect the map.
- Journal shows daily writing. The date filter includes other items from that date. Use Flashback to revisit a random older memory.
- Space is a notebook. Choose New note, write freely and optionally pin it. Use Save before closing any editor. Only the Today text draft auto-saves.
- Moments shows photos across sections. Photos are converted to JPEG up to 2000 px on the longest side. Keep originals separately.
- In Wishlist, choose New category, give it your own label, then choose Add item. You can also create a category inside the item editor. Existing categories used in older items remain available. Save a film with the friend's name or a watch with a price and link. Open it again to mark it completed. Show completed brings those items back.
- Targets supports manual counters. Insights uses real entries. Archive groups entries by year. Ctrl+K searches your journal.
- Skill Enhancement starts empty. Choose Add skill, enter a name and unit, and optionally set a goal. Log progress with an amount, date and optional note. Open History to edit or remove a session. Once you have logs the unit stays fixed. Use Edit to archive a skill or restore it from Archived skills.
- Profile includes a display name, short bio and optional JPG, PNG or WebP photo up to 2 MB. Select Save changes to apply edits. Photos are cropped to a 320 by 320 JPEG stored with the profile, separate from Moments.
- Device journals and signed-in accounts use separate storage. A new account starts empty. Signing in does not copy device entries. Keep using the same browser and site address for local data.

## Connect Postgres

1. Create a new PostgreSQL database dedicated to Hush. A Neon connection URL with SSL works. Do not point the setup at Ascend or another live project.
2. Copy .env.example to .env in the project root. Fill DATABASE_URL with your connection string. Use the correct browser origin for APP_ORIGIN with no path or trailing slash. For a personal instance set SIGNUP_EMAIL to your address and register before sharing access. This is an email allowlist, not email verification.
3. In a second terminal run the following from this folder. Use db:setup for a fresh database. It applies the Prisma schema. Review future changes before updating a database that contains real entries.

```sh
npm run db:setup
npm run api
```

Leave npm run dev open. Vite proxies /api to port 4178. Choose Settings > Create account. Use a unique password and a password manager. There is no password recovery or email verification service in this version.

## Private photos

Create a separate private Cloudflare R2 bucket, with public access off. Set R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY on the backend only. Use a key scoped to that bucket with object read/write access. Restart the API. Text can sync without R2. Unsynced pictures remain on the device until the bucket works. Do not put secrets in VITE_ variables, commit .env, or paste secrets into chat.

## Hosting

Use one private GitHub repository for this entire folder. Do not commit node_modules or dist. Test locally first.

**Vercel frontend and Render API** keeps the frontend available during API cold starts.

1. Create a Render Node web service. Build with npm ci --include=dev and start with npm start. Set NODE_ENV=production, APP_ORIGIN to the exact HTTPS frontend origin and the server variables above. Use the same database you initialized. The API uses the host's PORT.
2. Copy vercel.example.json to vercel.json in the repo root. Replace the example destination host with your Render hostname, preserving /api/:path*. Commit that file. Deploy as Vite on Vercel, build npm run build, output dist. Do not set VITE_DEVICE_ONLY on this deployment. Keep all database, bucket and push secrets off the frontend.
3. Always visit the same Vercel URL or custom domain. Cookies and local data are tied to the origin. Test signup, then sign in from a second device and check that a text entry and a photo load before relying on sync.

**Single server option** Run npm ci --include=dev and npm run build, then npm start. Express serves both dist and /api. Set APP_ORIGIN to that server's public HTTPS origin. With this option a first visit waits for the server.

## Android and reminders

Install the production HTTPS site from Chrome's menu. Generate a VAPID key pair once with npm run keys. Configure the API and a separate scheduled job with the same DATABASE_URL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_CONTACT (mailto: followed by your email address). Schedule node server/remind.js every five minutes from the project root. The job requires installed dependencies and the Prisma client. A sleeping web service will not run a timer itself. The separate job may have a hosting cost.

Log in and open Settings > Daily reminder. Allow notifications, pick a time and tap Set time. The scheduler uses the time zone recorded on that device, and skips days with a synced journal entry. The message is generic. Delivery depends on the network and browser. Turn reminders off before switching accounts on a shared device. The device-only preview shows the sign-in and signup designs with submission disabled. It does not connect to the API or send notifications.

## Data boundaries and maintenance

This build is intended for one owner on trusted devices. Local browser storage is not encrypted and can be cleared or evicted. Anyone with access to an unlocked browser profile could see its cached journal. Sessions expire after 30 days. Refresh login in Settings with the same account to resume syncing. Sign out before giving someone else access to the device.

Sync runs while the app is open, on saves and reconnects. Conflict copies preserve concurrent edits. Review pending changes before clearing data. For hosted installations, protect both PostgreSQL and the media bucket. The database holds profile thumbnails. Journal photos live in R2. Check your bucket for orphan files if a delete request fails. Before opening this up to other users, add account recovery, email verification, server-side quotas, an account deletion flow and a production security review.

For a disposable local PostgreSQL setup with no actual user data, start the API with default local origin, with SIGNUP_EMAIL unset, and run node server/test.js. This creates two temporary users in the database. Never run the test against a live database.
