# QUIZ EARN — Firebase Setup & Deployment Guide

Project ID: **`sr-earn-pro`**  
Platform: **QUIZ EARN** (Complete Bengali Quiz & Online Examination Web Application)

---

## 1. Project Folder Structure

```text
/
├── firebase.json                 # Firebase Hosting, Firestore & Functions config
├── firestore.rules               # Hardened Firestore Security Rules (default-deny)
├── firestore.indexes.json        # Composite Firestore indexes
├── firebase-blueprint.json       # Entity & collection blueprint schema
├── server.ts                     # Express backend (ID token verification, server grading, admin APIs)
├── functions/
│   ├── package.json              # Firebase Cloud Functions v2 dependencies
│   ├── tsconfig.json
│   └── src/index.ts              # Cloud Functions (submitQuizAttempt, setAdminClaim)
└── src/
    ├── config/firebaseConfig.ts  # Existing Firebase project config (sr-earn-pro)
    ├── context/AppContext.tsx    # Auth, user stats, routing, toast state
    ├── services/apiClient.ts     # Bearer ID token API helper
    ├── components/
    │   ├── AdsModule.tsx         # Advertica responsive banner & Start.io module (App ID: 211435362)
    │   ├── Header.tsx            # Top 3-zone navigation bar
    │   ├── MobileBottomNav.tsx   # Mobile ergonomic bottom tab bar
    │   ├── Footer.tsx            # Links & compliance statement
    │   ├── CategoryIcon.tsx      # 11 Bengali category icons
    │   └── ErrorBoundary.tsx
    ├── data/
    │   ├── categories.ts         # 11 Bengali quiz categories
    │   ├── sampleQuestions.ts    # Sample Bengali MCQ bank with explanations
    │   └── defaultExams.ts       # Timed exam presets & default settings
    ├── pages/                    # All 14+ website pages including protected AdminPanel
    ├── types/quiz.ts
    └── utils/bengali.ts          # Bengali numerals, timers, date formatting
```

---

## 2. Firestore Database Structure

| Collection Path | Access | Purpose |
| :--- | :--- | :--- |
| `/users/{userId}` | Owner / Admin read; Owner may only edit `displayName` & `photoURL` | Private user PII + server-managed `totalPoints`, `completedQuizzes`, `role`. |
| `/users/{userId}/progress/{categoryId}` | Owner / Admin read; Server/Admin write | Highest unlocked level (1–100) and best scores per category. |
| `/admins/{adminId}` | Self read; Console/Admin SDK write | Trusted administrator UID allowlist. |
| `/leaderboard/{userId}` | Public read; Server/Admin write | Public leaderboard projection (NO emails or PII). |
| `/quiz_categories/{categoryId}` | Public read; Admin write | 11 Bengali quiz categories. |
| `/questions/{questionId}` | Admin & Server ONLY | Protected question bank containing `correctIndex` answer keys. |
| `/exam_configs/{examId}` | Public read; Admin write | Timed online exam configurations. |
| `/quiz_results/{resultId}` | Owner / Admin read; Server write | Immutable quiz result history. |
| `/exam_results/{resultId}` | Owner / Admin read; Server write | Immutable exam result history. |
| `/points_history/{entryId}` | Owner / Admin read; Server write | Immutable points ledger. |
| `/contact_messages/{messageId}` | Public create; Admin read/delete | Contact Us submissions. |
| `/settings/{docId}` | Public read; Admin write | Website, points, and advertising settings. |

---

## 3. Firebase Console Setup (`sr-earn-pro`)

1. Open [Firebase Console](https://console.firebase.google.com/) and select **`sr-earn-pro`**.
2. **Authentication → Sign-in method**:
   - Enable **Google** provider only (Email/Password is disabled and removed from the app).
3. **Authentication → Settings → Authorized domains**:
   - Add your hosting / preview domains so Google Sign-In popup works cleanly.
4. **Firestore Database**:
   - Confirm `(default)` Firestore database is created.
5. **Initial Admin Account**:
   - Create a document in `/admins/{YOUR_ADMIN_FIREBASE_UID}` (or sign in with the verified email configured in `ADMIN_EMAILS`, defaulting to `mdsagorraj2002@gmail.com`).

---

## 4. Deploy Rules, Cloud Functions & Hosting

```bash
# Install Firebase CLI once
npm install -g firebase-tools
firebase login
firebase use sr-earn-pro

# 1. Deploy Firestore Security Rules & Indexes
firebase deploy --only firestore:rules,firestore:indexes

# 2. Build & deploy Cloud Functions (requires Blaze plan)
cd functions && npm install && npm run build && cd ..
firebase deploy --only functions

# 3. Build web app & deploy to Firebase Hosting
npm run build
firebase deploy --only hosting
```

---

## 5. Advertisement Integration Status

### Advertica (Integrated)
- Implemented inside `src/components/AdsModule.tsx` (`<AdverticaBanner />`) preserving your exact publisher HTML attributes and tracking parameters (`class="a90fb953e2e"`, `data-domain="//data527.click"`, `data-affquery="/052a2058bba852540d68/90fb953e2e/?placementName=default"`).
- Uses safe single-injection script loading (`//data527.click/js/responsive.js`) and responsive mobile CSS containment to prevent horizontal overflow.
- Users are never rewarded for viewing or clicking advertisements.

### Start.io (Awaiting Official Publisher Web Tag)
- Publisher / App ID `211435362` is stored in `STARTIO_CONFIG` and in the Admin Ads panel.
- Because Start.io requires publisher dashboard onboarding and domain approval before issuing a website JavaScript placement tag, **no unverified or invented SDK URL has been added**.
- Once Start.io provides your official approved website script/tag, place it inside `StartIoAdSlot` in `src/components/AdsModule.tsx`.

---

## 6. Security Notes

- Quiz answer keys (`correctIndex`) are stripped before sending questions to browsers.
- Quiz and exam grading, timer tracking, level unlocking, and point calculations run on the server.
- Duplicate submissions are blocked with HTTP `409 Conflict` via unique attempt/session IDs.
- Payment and withdrawal features remain locked disabled (`paymentFeaturesEnabled: false`) until manually configured.
- Please review and harden `firestore.rules` before launching broadly to production traffic.
