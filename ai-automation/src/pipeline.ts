import { generateMarketingCaptionAndHashtags } from './services/aiCaptionService.js';
import { generateMarketingImage } from './services/aiImageService.js';
import {
  selectRandomProduct,
  writeAutomationLog,
} from './services/firestoreService.js';
import { uploadPromotionalImage } from './services/imageHostingService.js';
import { publishToInstagramOrSimulate } from './services/instagramService.js';
import { AutomationLogRecord, FirestoreProduct } from './types/index.js';

export interface PipelineExecutionSummary {
  log: AutomationLogRecord;
  product: FirestoreProduct | null;
  hashtags: string[];
  imageProvider: string;
  captionProvider: string;
  hostingProvider: string;
}

export async function runDailyInstagramPipeline(): Promise<PipelineExecutionSummary> {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();
  const logId = `log-${Date.now()}`;

  let selectedProduct: FirestoreProduct | null = null;
  let caption = '';
  let hashtags: string[] = [];
  let imageUrl = '';
  let mode: 'live' | 'simulation' = 'simulation';

  try {
    // 1. Randomly select one product from Firestore
    selectedProduct = await selectRandomProduct();

    // 2. Generate AI marketing image (Hugging Face or fallback)
    const generatedImage = await generateMarketingImage(selectedProduct);

    // 3. Generate AI caption + 15-20 hashtags (Groq or fallback)
    const captionResult = await generateMarketingCaptionAndHashtags(selectedProduct);
    caption = captionResult.caption;
    hashtags = captionResult.hashtags;

    // 4. Upload image to Cloudinary / ImgBB (or fallback)
    const hosted = await uploadPromotionalImage(generatedImage);
    imageUrl = hosted.imageUrl;

    // 5. Publish to Instagram (Meta Graph API or Simulation Mode -> Firestore instagram_posts)
    const publishResult = await publishToInstagramOrSimulate({
      product: selectedProduct,
      imageUrl,
      caption,
      hashtags,
    });
    mode = publishResult.mode;

    const executionTime = Date.now() - startedAt;
    const log: AutomationLogRecord = {
      id: logId,
      status: 'success',
      timestamp,
      product: {
        id: selectedProduct.id,
        name: selectedProduct.name,
        category: selectedProduct.category,
        price: selectedProduct.price,
      },
      caption,
      imageUrl,
      error: null,
      executionTime,
      mode,
      hashtagsCount: hashtags.length,
    };

    await writeAutomationLog(log);

    return {
      log,
      product: selectedProduct,
      hashtags,
      imageProvider: generatedImage.provider,
      captionProvider: captionResult.provider,
      hostingProvider: hosted.provider,
    };
  } catch (err) {
    const executionTime = Date.now() - startedAt;
    const errorMessage = err instanceof Error ? err.message : 'Unknown pipeline error';
    const failLog: AutomationLogRecord = {
      id: logId,
      status: 'failed',
      timestamp,
      product: selectedProduct
        ? {
            id: selectedProduct.id,
            name: selectedProduct.name,
            category: selectedProduct.category,
            price: selectedProduct.price,
          }
        : null,
      caption,
      imageUrl,
      error: errorMessage,
      executionTime,
      mode,
      hashtagsCount: hashtags.length,
    };

    await writeAutomationLog(failLog).catch((logErr) => {
      console.error('[Automation Log] Could not write failure log:', logErr);
    });

    throw err;
  }
}
