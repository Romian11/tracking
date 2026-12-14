# FinTrack repository guide

## Project overview

FinTrack is a client-side personal finance tracker built with React 19, TypeScript and Vite. It tracks transactions, categories, budgets and analytics, and can import transaction-like SMS messages on Android. Capacitor wraps the web app in the native Android project (`com.fintrack.app`). There is no application backend in this repository.

## Features

- Dashboard with income and spending summaries, category breakdowns, and daily, weekly and monthly views.
- Manual transaction entry and Android SMS inbox scanning for bank and UPI transactions, with heuristic parsing and duplicate detection.
- Transaction history with search, sorting, categorization, custom names, deletion, exclusions and an option to move income to the next month.
- Default and custom categories, an uncategorized transaction queue, and remembered merchant categorization rules.
- Weekly and monthly category budgets, progress displays, and alerts at 80% and 100% of a limit.
- Analytics charts and historical spending and income comparisons.
- In-app and native local notifications, subject to platform support and permissions.
- Excel export of monthly category, budget and transaction data.
- Light and dark themes, privacy mode, and an option to include savings in calculations.
- Local browser or Android WebView storage for transactions and settings.

## Development commands

- `npm install` — install dependencies.
- `npm run dev` — start Vite on port 3000, bound to all interfaces.
- `npm run build` — build web assets into `dist/`.
- `npm run preview` — preview the production build.
- `npx tsc --noEmit` — check TypeScript separately; the Vite build does not run a type check.
- `npx cap sync android` — sync built web assets and plugins to Android after `npm run build`.
- `npm run open:android` — open the Android project in Android Studio.
- From `android/`, `gradlew.bat assembleDebug` builds a debug APK on Windows, given a configured Android SDK and Java environment.

PowerShell environments that block `.ps1` scripts can use `npm.cmd` and `npx.cmd` instead. No JavaScript test or lint script is configured in `package.json`; Android contains the default example tests. Run appropriate checks for the change and report any failures honestly.

## Code map

- `index.tsx`, `App.tsx` — React entry point and central state, navigation, transaction processing and persistence orchestration.
- `types.ts`, `constants.ts` — shared data models, default categories and keyword rules.
- `views/` — dashboard, transactions, uncategorized queue, management, budgets and analytics screens.
- `components/` — reusable UI components and the messaging simulator.
- `services/db.ts` — JSON persistence in browser/WebView `localStorage`; `Dashboard.tsx` also stores selected categories directly.
- `services/smsParser.ts` — heuristic SMS parsing and category suggestions.
- `services/androidSystem.ts` — JavaScript side of the Android SMS bridge and inbox scanning.
- `services/notificationService.ts` — Capacitor local notifications and web fallback.
- `android/` — Android Studio/Gradle project; `MainActivity.java` exposes `AndroidInterface` to the WebView.
- `capacitor.config.ts`, `vite.config.ts`, `index.html` — native wrapper, build configuration and global styling setup.

## Implementation notes

- Follow the existing functional React components, hooks and TypeScript models. UI uses Tailwind utility classes, Lucide icons and class-based dark mode. Tailwind and the Inter font are loaded from external services in `index.html`, so check connectivity and offline behavior when changing styling or packaging.
- State is primarily owned by `App.tsx`; follow existing callbacks and persistence flows when adding or changing features. Preserve existing localStorage keys and data compatibility, or explicitly provide a migration. Transactions use epoch milliseconds.
- SMS parsing is heuristic and handles sensitive financial data. Preserve deduplication, debit/credit handling and timestamp behavior when changing it; validate representative messages and non-transaction messages. Avoid logging or exposing real SMS content and financial data.
- Browser preview cannot fully validate SMS permissions, inbox access, native notifications or Android filesystem exports. Test native changes on an Android device or emulator with the relevant permissions. `SmsReceiver` and worker-related Java files exist, but their presence alone does not establish that background SMS processing is registered or active; inspect the manifest and call sites before relying on it.
- `views/Manage.tsx` implements spreadsheet export with `xlsx` and Capacitor Filesystem. Verify both browser and native paths when changing export behavior.
- The root README mentions `GEMINI_API_KEY`; Vite exposes it through build-time definitions, but verify actual usage before assuming an AI service is required. Never commit secrets or signing passwords. Android release signing reads `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD`; treat the existing keystore as sensitive.
- `dist/`, `node_modules/` and Android generated build outputs are artifacts, not the primary source of truth. Build and sync before checking the native wrapper. Existing Android setup documents can provide context, but check current configuration and code when they disagree.
