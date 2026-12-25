# CampusConnect — Smart Lost & Found Portal

A responsive university lost-and-found web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Firebase** (Authentication, Cloud Firestore, and Cloud Storage). Ready for static deployment on **AWS Amplify Hosting**.

## Features

- **Landing Page & Live Campus Feed** — Hero search bar, popular quick tags, live KPI summary from Firestore, and recent listings.
- **Firebase Authentication** — Email/Password registration, login, logout, email verification banner with refresh, and Google Sign-In.
- **Lost & Found Reporting** — Submit lost or found item reports with building, room/area, date, category, verification question, and optional photo upload.
- **Firebase Storage Image Uploads** — Client- and rule-validated uploads (JPG, PNG, WebP, GIF up to 4 MB), safe MIME-derived extensions, and automatic cleanup on replace/delete.
- **Search & Multi-Filter Directory** — Keyword search plus category, building, `lost`/`found` type, status (`active`, `claimed`, `returned`), sort order, and grid/list views.
- **Item Details & Smart Matching** — Full item view with opposite-type match suggestions based on category, building, keywords, and date.
- **Claim Verification Workflow** — Private claim requests on active found items, duplicate-claim guard, owner-only approve/decline actions, and requester claim withdrawal.
- **Student Dashboard (My Reports)** — Track filed reports, edit/delete your own items with inline confirmation, mark items returned (locking further edits), review incoming claims, and view match alerts.
- **Hardened Security Rules** — Least-privilege Firestore and Storage rules with verified-email write gates, PII isolation, and zero `allow read, write: if true` rules.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
- **Backend / Cloud Services**: Firebase Authentication, Cloud Firestore, Firebase Storage (Web SDK v13)
- **Linting & Rules Verification**: TypeScript (`tsc --noEmit`), ESLint, `@firebase/eslint-plugin-security-rules`
- **Hosting**: AWS Amplify Hosting (static SPA build via `amplify.yml`)

## Folder Structure

```text
├── design/                     # Original UI reference files
├── src/
│   ├── assets/images/          # Bundled hero visual asset
│   ├── components/             # Reusable UI components
│   │   ├── ErrorBoundary.tsx   # Top-level crash recovery UI
│   │   ├── Footer.tsx          # Site footer with quick links & desk hours
│   │   ├── ItemCard.tsx        # Grid & list item cards + status/type badges
│   │   ├── ItemMedia.tsx       # Safe image rendering with category icon fallback
│   │   ├── Navbar.tsx          # Sticky desktop/mobile navigation bar
│   │   └── Toast.tsx           # Action feedback notifications
│   ├── data/
│   │   └── seedData.ts         # Categories, buildings, field limits, smart-match helpers (no mock DB records)
│   ├── firebase/
│   │   ├── config.ts           # Firebase SDK init using VITE_FIREBASE_* env vars
│   │   ├── errors.ts           # Structured Firestore error logging & user-friendly messages
│   │   └── services.ts         # Auth-gated Firestore & Storage CRUD helpers
│   ├── hooks/
│   │   └── useCampusStore.ts   # Centralized Auth, Firestore, and Storage state hook
│   ├── types/
│   │   └── campus.ts           # TypeScript interfaces matching Firestore schemas
│   ├── views/
│   │   ├── AuthView.tsx        # Sign in, register, email verification & account view
│   │   ├── DashboardView.tsx   # My reports, claim requests & match alerts
│   │   ├── HomeView.tsx        # Landing page, hero search & recent items
│   │   ├── ItemDetailsView.tsx # Item detail, owner actions, claim form & matches
│   │   ├── ReportFormView.tsx  # Create/edit lost or found item + photo upload
│   │   └── SearchItemsView.tsx # Search & multi-filter catalog
│   ├── App.tsx                 # Hash-based router & view orchestration
│   ├── index.css               # Tailwind CSS v4 theme tokens (navy, sky blue, white)
│   └── main.tsx                # Entry point wrapped in ErrorBoundary
├── .env.example                # Public client env var template (no secrets)
├── .gitignore                  # Excludes .env, local Firebase config, keys & build artifacts
├── amplify.yml                 # AWS Amplify Hosting build specification
├── eslint.config.js            # ESLint security rules config
├── firebase-blueprint.json     # Firestore entity schemas & paths
├── firestore.rules             # Cloud Firestore security rules
├── security_spec.md            # Security invariants & audit matrix
├── storage.rules               # Firebase Storage security rules
├── index.html                  # HTML entry point & fonts
├── package.json                # Dependencies & scripts
├── tsconfig.json               # TypeScript compiler config
└── vite.config.ts              # Vite build config
```

## Firestore Data Schema

- **`users/{userId}`** *(private — owner read/write only, list disabled)*:
  `uid`, `name`, `email`, `createdAt` (+ optional `studentId`, `department`, `year`, `updatedAt`)
- **`items/{itemId}`** *(public catalog — no personal email or student ID PII)*:
  `itemId`, `userId`, `itemName`, `category`, `description`, `location`, `reportDate`, `itemType` (`lost` | `found`), `imageUrl`, `status` (`active` | `claimed` | `returned`), `createdAt` (+ optional metadata)
- **`claims/{claimId}`** *(private — visible strictly to `ownerId` and `requesterId`)*:
  `claimId`, `itemId`, `ownerId`, `requesterId`, `message`, `status` (`pending` | `approved` | `declined`), `createdAt` (+ optional metadata)

## Local Installation

### Prerequisites
- Node.js 18+ (or Bun)
- A Firebase project

### Steps

1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd <your-repo-folder>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` (never commit `.env` to GitHub):
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase **Web App** values (found in **Firebase Console → Project settings → Your apps → Web app**):
   ```env
   VITE_FIREBASE_API_KEY="your_firebase_api_key"
   VITE_FIREBASE_AUTH_DOMAIN="your_project_id.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="your_project_id"
   VITE_FIREBASE_STORAGE_BUCKET="your_project_id.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="your_sender_id"
   VITE_FIREBASE_APP_ID="your_app_id"
   VITE_FIREBASE_DATABASE_ID="(default)"
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Run verification checks**
   ```bash
   npm run lint
   npm run build
   npx eslint firestore.rules storage.rules
   ```

## Firebase Setup Instructions

1. **Create a Firebase project** at [console.firebase.google.com](https://console.firebase.google.com/) and register a **Web app**.
2. **Enable Authentication**:
   - Open **Authentication → Sign-in method**.
   - Enable **Email/Password** and **Google**.
   - Under **Authentication → Settings → Authorized domains**, add `localhost` and your deployed AWS Amplify domain.
3. **Create Cloud Firestore**:
   - Open **Firestore Database → Create database**.
   - Deploy `firestore.rules` (via Firebase Console **Firestore → Rules** or `firebase deploy --only firestore:rules`).
   - If you use a named database instead of `(default)`, set `VITE_FIREBASE_DATABASE_ID` in `.env`.
4. **Initialize Firebase Storage**:
   - Open **Storage → Get started**.
   - Paste and publish `storage.rules` in **Storage → Rules** (limits uploads to verified owners, `<= 4 MB`, `jpeg`/`png`/`webp`/`gif`, blocks directory listing and overwrites).

## Deploying to AWS Amplify Hosting

1. Push this repository to GitHub.
2. In **AWS Amplify Console**, choose **Create new app → GitHub** and select the repository and branch.
3. Amplify automatically detects `amplify.yml` (`npm install` → `npm run build`, output directory `dist`).
4. Add the `VITE_FIREBASE_*` environment variables under **App settings → Environment variables**.
5. Add your assigned `*.amplifyapp.com` domain to **Firebase Console → Authentication → Settings → Authorized domains**.

## Security Notes

- **Never commit** `.env`, `firebase-applet-config.json`, Firebase Admin SDK JSON keys, private keys, or passwords — all are excluded by `.gitignore`.
- This is a client-side React + Vite application; it uses only the Firebase Web SDK and never embeds Firebase Admin credentials.
- Review `firestore.rules`, `storage.rules`, and `security_spec.md` before sharing the app broadly.
