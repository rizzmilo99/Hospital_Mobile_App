# MedLedger CarePulse — Expo Go mobile app

React Native (Expo SDK 58) companion for the MedLedger multi-hospital platform. It uses the **exact same PostgreSQL API** as the web app (`/api/state`, `/api/records`, `/api/labs`, `/api/consultations`, `/api/transfers`, `/api/hospitals`, `/api/audit`).

## Run it on your phone with Expo Go

1. Install **Expo Go** from the App Store (iOS) or Google Play (Android).
2. Install dependencies once:

   ```bash
   cd mobile
   npm install
   ```

3. Start the Metro bundler:

   ```bash
   npx expo start
   ```

   - **Android:** scan the QR code inside Expo Go.
   - **iOS:** scan the QR code with the Camera app and tap “Open in Expo Go”.
   - Phone and computer must be on the same Wi-Fi. If your network blocks LAN access, use `npx expo start --tunnel`.

4. Point the app at your hospital server. The easiest path is the in-app control:
   **More → Hospital server → API base URL → Test & save server**.

   You can also edit `app.json`:

   ```json
   "extra": { "apiBaseUrl": "http://192.168.1.24:3000" }
   ```

   and restart with `npx expo start -c`.

   > Expo Go cannot reach `localhost` — on a phone, `localhost` is the phone.
   > Use your computer's LAN IP (run the web app with `npm run dev`, it listens on port 3000)
   > or a public deployment of this web app.
   >
   > The E2B sandbox preview URL is token-protected: phones receive a 403 unless you copy the
   > sandbox traffic token into `expo.extra.apiToken` (or set `EXPO_PUBLIC_API_TOKEN`) before
   > starting Metro. Without it the app stays in offline demo mode, which is fully usable.

If the server cannot be reached the app automatically falls back to the bundled demo snapshot in
`src/demoData.ts`, so every screen still works offline (mutations are then local-only).

## What is included

| Screen | Parity with the web app |
| --- | --- |
| Sign-in | Identity + clearance selection for doctors, patients, admins |
| Home | Hospital app switcher, KPI grid, consent alerts, audit ledger |
| Records | Clearance gates, audited break-glass, custom hospital schema fields, create/edit/archive |
| Labs | Reference-range visualisations, physician interpretation, share/download report, publish new results |
| Consults | Joint chart co-viewing, peer suggestions, apply recommendation to the official chart |
| Transfers | Patient-consented inter-hospital retrieval, schema mapping preview, approve/decline |
| Schema | Per-hospital custom fields, clearance thresholds, departments |
| More | Session switching, clearance simulation, server URL, full audit trail, Expo Go help |

## Project structure

```
mobile/
  App.tsx                  # app shell, header, tab bar, toast
  app.json                 # Expo config (extra.apiBaseUrl)
  src/
    api.ts                 # API client + shareable report builder
    demoData.ts            # offline snapshot of the hospital network
    store.tsx              # session, clearance rules, API sync, mutations
    theme.ts               # colours, radii, status tones
    types.ts               # shared clinical types
    ui.tsx                 # native UI kit (cards, pills, sheets, metric bars)
    screens/               # SignIn, Home, Records, Labs, Consults, Transfers, Schema, More
```

## Troubleshooting

- **“Project is incompatible with this version of Expo Go”** — Expo Go only supports the latest SDK. Update Expo Go from the store and keep `expo` on `~58.1.0`.
- **Network request failed** — the API URL is unreachable from the phone. Test it in the phone's browser, then update the URL in More; or run `npx expo start --tunnel`.
- **Stale bundle after editing env/config** — `npx expo start -c` clears the Metro cache.
- **QR code not scanning** — use `npx expo start --tunnel`, and make sure the phone is not on a guest/VPN network.
