import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import { config } from '../config/env.js';
import {
  AutomationLogRecord,
  FirestoreProduct,
  InstagramPublishResult,
} from '../types/index.js';

const app = getApps().length === 0 ? initializeApp(config.firebase) : getApp();
export const db = getFirestore(app);

const FALLBACK_CATALOG_PREVIEW: FirestoreProduct[] = [
  {
    id: 'aq-001',
    name: 'AquaPure Aura Alkaline Countertop Purifier',
    description:
      'Compact 5-stage countertop purifier with alkaline mineral balancer, smart LED filter life indicator, and zero-plumbing faucet diverter setup.',
    price: 12999,
    category: 'Water Purifiers',
    image:
      'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
    capacity: '15 L/hr',
    warranty: '2 Years',
    features: ['5-Stage Alkaline Filtration', 'Smart LED Filter Alert', 'Zero-Plumbing Setup'],
  },
  {
    id: 'aq-011',
    name: 'AquaPure ProMax RO+UV+UF Mineralizer 12L',
    description:
      '8-stage RO + UV-C + UF purifier with copper-mineralizer and TDS controller for borewell & tanker water across India.',
    price: 18999,
    category: 'RO Systems',
    image:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    capacity: '12 L Tank',
    warranty: '2 Years',
    features: ['RO + UV-C + UF', 'Copper & Zinc Mineralizer', 'High-TDS Borewell Ready'],
  },
];

export async function fetchProductsFromFirestore(): Promise<FirestoreProduct[]> {
  const snap = await getDocs(collection(db, 'products'));
  if (!snap.empty) {
    return snap.docs.map((item) => ({
      ...(item.data() as Omit<FirestoreProduct, 'id'>),
      id: item.id,
    }));
  }
  return FALLBACK_CATALOG_PREVIEW;
}

export async function selectRandomProduct(): Promise<FirestoreProduct> {
  const products = await fetchProductsFromFirestore();
  const randomIndex = Math.floor(Math.random() * products.length);
  return products[randomIndex];
}

export async function saveInstagramPostToFirestore(
  product: FirestoreProduct,
  payload: InstagramPublishResult
): Promise<void> {
  const docId = `ig-${payload.postDate.slice(0, 10)}-${product.id}-${Date.now().toString().slice(-4)}`;
  await setDoc(doc(db, 'instagram_posts', docId), {
    id: docId,
    productId: product.id,
    productName: product.name,
    productImage: payload.imageUrl,
    priceInr: product.price,
    title: `${product.name} • Daily AI Campaign`,
    postDate: payload.postDate,
    caption: payload.caption,
    hashtags: payload.hashtags,
    imageUrl: payload.imageUrl,
    status: payload.status,
    mode: payload.mode,
    postId: payload.postId,
    scheduledTime: payload.scheduledTime,
    scheduledFor: payload.postDate,
    createdAt: new Date().toISOString(),
  });
}

export async function writeAutomationLog(log: AutomationLogRecord): Promise<void> {
  await setDoc(doc(db, 'automation_logs', log.id), log);
}
