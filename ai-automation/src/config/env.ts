import dotenv from 'dotenv';

dotenv.config();

export const config = {
  firebase: {
    apiKey: process.env.FIREBASE_API_KEY || 'AIzaSyBMppZ2nsF9GYre30KWk613siGa5aZJV_o',
    authDomain:
      process.env.FIREBASE_AUTH_DOMAIN || 'aquapure-water-solutions.firebaseapp.com',
    projectId: process.env.FIREBASE_PROJECT_ID || 'aquapure-water-solutions',
    storageBucket:
      process.env.FIREBASE_STORAGE_BUCKET || 'aquapure-water-solutions.firebasestorage.app',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '211001088742',
    appId:
      process.env.FIREBASE_APP_ID || '1:211001088742:web:19bca5abec86e355c13927',
  },
  groq: {
    apiKey: (process.env.GROQ_API_KEY || '').trim(),
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
  },
  aiHorde: {
    apiKey: (process.env.AI_HORDE_API_KEY || '0000000000').trim(),
    model: process.env.AI_HORDE_MODEL || 'stable_diffusion',
  },
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    uploadPreset: (process.env.CLOUDINARY_UPLOAD_PRESET || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  imgbb: {
    apiKey: (process.env.IMGBB_API_KEY || '').trim(),
  },
  instagram: {
    accessToken: (process.env.META_ACCESS_TOKEN || '').trim(),
    igUserId: (process.env.IG_USER_ID || '').trim(),
  },
  scheduler: {
    cron: process.env.CRON_SCHEDULE || '0 9 * * *',
    timezone: process.env.CRON_TIMEZONE || 'Asia/Kolkata',
    port: Number(process.env.PORT || 5680),
  },
};
