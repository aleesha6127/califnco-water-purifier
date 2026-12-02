import { config } from '../config/env.js';
import { FirestoreProduct, InstagramPublishResult } from '../types/index.js';
import { withRetry } from '../utils/retry.js';
import { saveInstagramPostToFirestore } from './firestoreService.js';

export async function publishToInstagramOrSimulate(params: {
  product: FirestoreProduct;
  imageUrl: string;
  caption: string;
  hashtags: string[];
}): Promise<InstagramPublishResult> {
  const { product, imageUrl, caption, hashtags } = params;
  const fullCaption = `${caption}\n\n${hashtags.join(' ')}`;
  const postDate = new Date().toISOString();
  const scheduledTime = '09:00 AM IST';

  if (config.instagram.accessToken && config.instagram.igUserId) {
    const livePostId = await withRetry('Meta Graph API Publish', async () => {
      // Step 1: Create IG media container
      const createRes = await fetch(
        `https://graph.facebook.com/v21.0/${config.instagram.igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: imageUrl,
            caption: fullCaption,
            access_token: config.instagram.accessToken,
          }),
        }
      );
      if (!createRes.ok) {
        throw new Error(`Meta Media Create ${createRes.status}: ${await createRes.text()}`);
      }
      const container = (await createRes.json()) as { id?: string };
      if (!container.id) throw new Error('Meta Graph API did not return creation_id');

      // Step 2: Publish IG media container
      const publishRes = await fetch(
        `https://graph.facebook.com/v21.0/${config.instagram.igUserId}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: container.id,
            access_token: config.instagram.accessToken,
          }),
        }
      );
      if (!publishRes.ok) {
        throw new Error(`Meta Media Publish ${publishRes.status}: ${await publishRes.text()}`);
      }
      const published = (await publishRes.json()) as { id?: string };
      return published.id ?? container.id;
    });

    const result: InstagramPublishResult = {
      mode: 'live',
      postId: livePostId,
      status: 'published',
      imageUrl,
      caption,
      hashtags,
      postDate,
      scheduledTime,
    };
    await saveInstagramPostToFirestore(product, result);
    return result;
  }

  // Simulation Mode: generates full payload & persists to Firestore instagram_posts
  const simulatedResult: InstagramPublishResult = {
    mode: 'simulation',
    postId: `sim_ig_${Date.now()}`,
    status: 'simulated_published',
    imageUrl,
    caption,
    hashtags,
    postDate,
    scheduledTime,
  };
  await saveInstagramPostToFirestore(product, simulatedResult);
  return simulatedResult;
}
