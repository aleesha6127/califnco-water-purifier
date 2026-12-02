# AquaPure Water Solutions — AI Daily Instagram Automation

Automated daily social media marketing pipeline for **AquaPure Water Solutions**. Every day at **09:00 AM IST**, the workflow selects a product from Firebase Firestore, generates a promotional AI image and Indian-localized marketing caption + 15–20 hashtags, uploads the image to public hosting, publishes to Instagram (or Simulation Mode in Firestore `instagram_posts`), and logs execution metrics to Firestore `automation_logs`.

---

## Folder Structure

```text
ai-automation/
├── .env
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── eslint.config.mjs
├── package.json
├── README.md
├── tsconfig.json
├── n8n/
│   └── aquapure-daily-instagram-workflow.json
└── src/
    ├── config/
    │   └── env.ts
    ├── services/
    │   ├── aiCaptionService.ts
    │   ├── aiImageService.ts
    │   ├── firestoreService.ts
    │   ├── imageHostingService.ts
    │   └── instagramService.ts
    ├── types/
    │   └── index.ts
    ├── utils/
    │   └── retry.ts
    ├── pipeline.ts
    ├── runOnce.ts
    ├── scheduler.ts
    ├── server.ts
    └── verify.ts
```

---

## Installation (Local Node.js)

```bash
cd D:\PROJECTS\WORK\Califnco-WaterPurifier\ai-automation
npm install
cp .env.example .env
```

---

## Docker & n8n Setup

1. Ensure Docker Desktop is running.
2. Start **n8n** and the **AquaPure AI Worker**:
   ```bash
   docker compose up -d --build
   ```
3. Open **n8n** in your browser:
   - **URL:** `http://localhost:5678`
   - **Username:** `admin` (from `N8N_BASIC_AUTH_USER`)
   - **Password:** `AquaPureAdmin123` (from `N8N_BASIC_AUTH_PASSWORD`)
4. Import the workflow:
   - In n8n → **Workflows** → **Import from File** → select `n8n/aquapure-daily-instagram-workflow.json`.
   - Toggle **Active** ON.

---

## Firebase Configuration

- Connects directly to the existing AquaPure Firebase project (`aquapure-water-solutions`).
- Reads from `products`.
- Writes simulated/published posts to `instagram_posts`.
- Writes execution history (status, timestamp, product, caption, imageUrl, error, executionTime) to `automation_logs`.

---

## Groq API Setup (Caption & Hashtags)

1. Sign in at [console.groq.com](https://console.groq.com/keys) (free tier).
2. Create an API key and set `GROQ_API_KEY` in `.env`.
3. Default model: `llama-3.3-70b-versatile`.
4. *Fallback:* If `GROQ_API_KEY` is omitted, `aiCaptionService.ts` generates a structured Indian-localized marketing caption with 15–18 curated hashtags.

---

## AI Horde Setup (Free AI Image Generation)

> **Why AI Horde instead of Hugging Face:** Hugging Face Inference Providers now require paid credits (`HTTP 402`). Per the assignment allowance for zero-cost alternatives, this project uses **AI Horde** (`aihorde.net`) — a 100% free, community-run Stable Diffusion API.

1. Works out of the box with the anonymous key `AI_HORDE_API_KEY=0000000000` (no credit card or paid credits required).
2. *(Optional)* Register for a free API key at [aihorde.net](https://aihorde.net) for faster queue priority.
3. *Fallback:* If AI Horde is temporarily busy or unreachable, `aiImageService.ts` automatically falls back to the product's catalog image without stopping the pipeline.

---

## Cloudinary / ImgBB Setup (Image Hosting)

- **Cloudinary (Preferred):** Create a free account at [cloudinary.com](https://cloudinary.com), create an unsigned upload preset, and set `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET`.
- **ImgBB (Alternative):** Get a free key at [api.imgbb.com](https://api.imgbb.com) and set `IMGBB_API_KEY`.

---

## Meta Graph API Setup (Live Instagram Posting)

1. Convert your Instagram account to a **Business** or **Creator** account and link it to a Facebook Page.
2. Create an app in [developers.facebook.com](https://developers.facebook.com) with `instagram_basic` and `instagram_content_publish` permissions.
3. Generate a long-lived Page/User Access Token and fetch your Instagram Business Account ID (`IG_USER_ID`).
4. Add `META_ACCESS_TOKEN` and `IG_USER_ID` to `.env`.

---

## Environment Variables

See `.env.example` for every variable:
- `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`
- `GROQ_API_KEY`, `GROQ_MODEL`
- `AI_HORDE_API_KEY` (`0000000000`), `AI_HORDE_MODEL`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`, `IMGBB_API_KEY`
- `META_ACCESS_TOKEN`, `IG_USER_ID`
- `CRON_SCHEDULE` (`0 9 * * *`), `CRON_TIMEZONE` (`Asia/Kolkata`), `PORT` (`5680`)

---

## How Scheduling Works

- **n8n Schedule Trigger:** Configured to `0 9 * * *` with `timezone: "Asia/Kolkata"` (09:00 AM IST daily), invoking `POST http://ai-automation-worker:5680/run-daily-instagram` with automatic 3x retries (`retryOnFail: true`).
- **Built-in Worker Cron:** `src/scheduler.ts` also runs `node-cron` at `0 9 * * *` (`Asia/Kolkata`) so the automation runs daily even outside n8n.

---

## How to Test

```bash
# 1. Typecheck & lint
npm run typecheck
npm run lint

# 2. Run full verification (validates n8n JSON + live Firestore pipeline)
npm run verify

# 3. Trigger one post manually
npm run run:once

# 4. Run scheduler + HTTP server
npm run start:server
```

---

## How to Switch from Simulation to Live Instagram Posting

Currently, when `META_ACCESS_TOKEN` and `IG_USER_ID` are empty, the pipeline runs in **Simulation Mode** (it generates the image, caption, hashtags, builds the exact Instagram payload, and saves it to Firestore `instagram_posts` with `status: "simulated_published"`).

To switch to **Live Instagram Posting**:
1. Set valid `META_ACCESS_TOKEN` and `IG_USER_ID` in `.env` (plus `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_UPLOAD_PRESET` or `IMGBB_API_KEY` for public image URLs).
2. Restart the worker (`docker compose restart` or `npm run start:server`).
3. No code changes are required — `instagramService.ts` automatically calls Meta Graph API `/media` and `/media_publish`.
