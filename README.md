# AquaPure Water Solutions

An AI-powered water purifier management system developed as part of the Califnco Software Developer Assessment.

## Project Overview

AquaPure Water Solutions is a full-stack application consisting of:

- 📱 Mobile App (React Native + Expo)
- 💻 Admin Panel (React + Vite)
- 🤖 AI Automation Service (Node.js + TypeScript)

The system enables customers to browse water purifiers, dealers to manage orders, administrators to manage products and pricing, and an AI automation service to generate promotional content.

---

## Features

### Mobile App
- Customer login
- Browse water purifier products
- View product details
- Dealer wholesale pricing
- Responsive UI
- Firebase integration

### Admin Panel
- Secure Admin Login
- Dashboard
- Product Management
- Dealer Management
- Order Management
- Firebase Firestore integration

### AI Automation
- Daily AI-generated promotional captions
- 15–20 AI-generated hashtags
- AI-generated promotional images
- Firestore logging
- Instagram post payload generation
- Automatic fallback mechanism for image generation

---

## Tech Stack

### Frontend
- React
- React Native
- Expo
- TypeScript
- Vite

### Backend & AI
- Node.js
- TypeScript
- Firebase Firestore
- Groq API
- AI Horde (Free AI Image Generation)

### Deployment
- Vercel (Admin Panel)
- Expo EAS Build (Android APK)
- GitHub

---

## Project Structure

```
califnco-water-purifier/
│
├── admin-panel/
├── mobile-app/
├── ai-automation/
├── firestore.rules
├── firebase.json
└── README.md
```

---

## Installation

### Clone Repository

```bash
git clone https://github.com/aleesha6127/califnco-water-purifier.git
```

### Install Dependencies

#### Admin Panel

```bash
cd admin-panel
npm install
npm run dev
```

#### Mobile App

```bash
cd mobile-app
npm install
npx expo start
```

#### AI Automation

```bash
cd ai-automation
npm install
npm run verify
npm run run:once
```

---

## Environment Variables

Create a `.env` file for each project and configure the required Firebase and API credentials.

Example:

```env
FIREBASE_API_KEY=
FIREBASE_PROJECT_ID=
GROQ_API_KEY=
```

---

## Deployment

### Admin Panel

Deployed using Vercel.

Live URL:

https://admin-panel-inky-eight.vercel.app/

---

## AI Automation Workflow

1. Fetch product data from Firestore.
2. Generate promotional caption using Groq.
3. Generate promotional image using AI Horde.
4. Store generated post in Firestore.
5. Log automation results in `automation_logs`.

---

## Screenshots

Add screenshots of:

- Mobile App
- Admin Dashboard
- AI Automation
- Firestore Collections

---

## Future Improvements

- Instagram Graph API Integration
- Push Notifications
- Analytics Dashboard
- Scheduled Cloud Functions
- Multi-language Support

---

## Author

**Aleesha Anas**

GitHub: https://github.com/aleesha6127

LinkedIn: https://www.linkedin.com/in/aleesha-anas-a7553533b/

---

## License

This project was developed for the Califnco Software Developer Assessment.
