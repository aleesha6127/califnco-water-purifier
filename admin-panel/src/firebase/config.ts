import { getApp, getApps, initializeApp, FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig: FirebaseOptions = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyBMppZ2nsF9GYre30KWk613siGa5aZJV_o',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'aquapure-water-solutions.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'aquapure-water-solutions',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'aquapure-water-solutions.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '211001088742',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:211001088742:web:19bca5abec86e355c13927',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
