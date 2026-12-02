export interface FirestoreProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  dealerPrice?: number;
  category: string;
  image: string;
  rating?: number;
  stock?: number;
  capacity?: string;
  warranty?: string;
  features?: string[];
}

export interface GeneratedCaptionResult {
  caption: string;
  hashtags: string[];
  provider: 'groq' | 'template-fallback';
}

export interface GeneratedImageResult {
  buffer: Buffer | null;
  mimeType: string;
  prompt: string;
  provider: 'ai-horde' | 'product-image-fallback';
  fallbackUrl: string;
}

export interface HostedImageResult {
  imageUrl: string;
  provider: 'cloudinary' | 'imgbb' | 'product-source-fallback';
}

export interface InstagramPublishResult {
  mode: 'live' | 'simulation';
  postId: string;
  status: 'published' | 'simulated_published';
  imageUrl: string;
  caption: string;
  hashtags: string[];
  postDate: string;
  scheduledTime: string;
}

export interface AutomationLogRecord {
  id: string;
  status: 'success' | 'failed';
  timestamp: string;
  product: {
    id: string;
    name: string;
    category: string;
    price: number;
  } | null;
  caption: string;
  imageUrl: string;
  error: string | null;
  executionTime: number;
  mode: 'live' | 'simulation';
  hashtagsCount: number;
}
