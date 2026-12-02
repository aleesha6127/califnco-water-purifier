# AquaPure Water Solutions — Admin Panel

Web Admin Dashboard built with **React**, **Vite**, **TypeScript**, **Material UI**, **React Router**, **React Query**, **Recharts**, and **Firebase** (`aquapure-water-solutions`).

---

## Tech Stack
- React 18 + Vite 6 + TypeScript
- Material UI (MUI v6)
- React Router v7 (Protected Routes)
- TanStack React Query v5
- Recharts (Analytics Bar Chart)
- Firebase Authentication, Cloud Firestore & Firebase Storage

---

## Environment Setup
`.env` is pre-configured to match the mobile app's Firebase project (`aquapure-water-solutions`). Reference template: `.env.example`.

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=aquapure-water-solutions.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=aquapure-water-solutions
VITE_FIREBASE_STORAGE_BUCKET=aquapure-water-solutions.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=211001088742
VITE_FIREBASE_APP_ID=...
```

---

## Creating the First Admin Account

Public admin registration is disabled. Only existing Firebase users with `role: "admin"` in Firestore can sign in.

1. Open **Firebase Console** → **Authentication** → **Users** → **Add user** (enter the admin email and password, and copy the generated **User UID**).
2. Open **Firestore Database** → **`users`** collection → **Add document** with Document ID = `<uid>` and fields:

```json
{
  "uid": "<uid>",
  "role": "admin",
  "displayName": "Administrator",
  "email": "admin@example.com"
}
```

Any user without `role: "admin"` will be signed out immediately with `"Access denied. You are not an administrator."`.

---

## Run Locally
```bash
cd D:\PROJECTS\WORK\Califnco-WaterPurifier\admin-panel
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Build & Verify
```bash
npm run typecheck
npm run build
npm run preview
```

---

## Deploy to Vercel
1. `vercel.json` is included with SPA routing (`/(.*) -> /index.html`).
2. Add the `VITE_FIREBASE_*` variables from `.env.example` in Vercel Project Settings -> Environment Variables.
3. Deploy:
   ```bash
   npx vercel --prod
   ```
   Or import `admin-panel` as the Root Directory in the Vercel Dashboard with Build Command `npm run build` and Output Directory `dist`.
