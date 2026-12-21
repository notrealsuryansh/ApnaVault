# ApnaVault

ApnaVault is an Android and web app for organizing personal and household documents.

- Android downloads: see the Releases tab. A fresh install signed with the current key cannot update an APK installed under a different signing key.
- Web development: copy `.env.example` to `.env.local`, fill in your own Supabase project URL, project ID and anonymous/publishable key, then run `npm ci` and `npm run dev`.
- The Android source uses Capacitor. Run `npm run build`, then `npx cap sync android`. Production signing credentials and deployment configuration are not included.
