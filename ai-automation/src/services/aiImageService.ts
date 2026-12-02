import { config } from '../config/env.js';
import { FirestoreProduct, GeneratedImageResult } from '../types/index.js';
import { withRetry } from '../utils/retry.js';

const AI_HORDE_BASE_URL = 'https://aihorde.net/api/v2';

export function buildMarketingImagePrompt(product: FirestoreProduct): string {
  return [
    `Professional commercial product advertisement photography for ${product.name} (${product.category}),`,
    'clean minimalist modern Indian kitchen studio background,',
    'product centered with crisp AquaPure blue (#0099FF) and pure water droplet accents,',
    'modern studio rim lighting, subtle glass reflections, Indian market style,',
    'high resolution 4k editorial ecommerce ad banner, photorealistic, no distorted text',
  ].join(' ');
}

async function generateViaAiHorde(
  prompt: string
): Promise<{ buffer: Buffer; imageUrl: string; mimeType: string }> {
  const submitRes = await fetch(`${AI_HORDE_BASE_URL}/generate/async`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.aiHorde.apiKey,
      'Client-Agent': 'AquaPureAutomation:1.0:aquapure',
    },
    body: JSON.stringify({
      prompt,
      params: {
        width: 512,
        height: 512,
        steps: 18,
        n: 1,
      },
      r2: true,
    }),
  });

  if (!submitRes.ok) {
    const errText = await submitRes.text().catch(() => submitRes.statusText);
    throw new Error(`AI Horde submit ${submitRes.status}: ${errText}`);
  }

  const submitted = (await submitRes.json()) as { id?: string; message?: string };
  if (!submitted.id) {
    throw new Error(submitted.message || 'AI Horde did not return a job id');
  }

  // Poll up to ~90 seconds for free distributed worker completion
  for (let attempt = 0; attempt < 45; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const statusRes = await fetch(
      `${AI_HORDE_BASE_URL}/generate/status/${submitted.id}`
    );
    if (!statusRes.ok) continue;

    const status = (await statusRes.json()) as {
      done?: boolean;
      faulted?: boolean;
      generations?: { img?: string }[];
    };

    if (status.faulted) {
      throw new Error('AI Horde generation faulted');
    }

    const generatedUrl = status.generations?.[0]?.img;
    if (status.done && generatedUrl) {
      const imgRes = await fetch(generatedUrl);
      if (!imgRes.ok) {
        throw new Error(`Failed to download AI Horde image (${imgRes.status})`);
      }
      const contentType = imgRes.headers.get('content-type') || 'image/webp';
      const buffer = Buffer.from(await imgRes.arrayBuffer());
      return { buffer, imageUrl: generatedUrl, mimeType: contentType };
    }
  }

  throw new Error('AI Horde generation timed out');
}

export async function generateMarketingImage(
  product: FirestoreProduct
): Promise<GeneratedImageResult> {
  const prompt = buildMarketingImagePrompt(product);

  try {
    const generated = await withRetry(
      'AI Horde Image Generation',
      () => generateViaAiHorde(prompt),
      2,
      1500
    );

    return {
      buffer: generated.buffer,
      mimeType: generated.mimeType,
      prompt,
      provider: 'ai-horde',
      fallbackUrl: generated.imageUrl,
    };
  } catch (error) {
    console.warn(
      '[AI Image] Falling back to product catalog image:',
      error instanceof Error ? error.message : error
    );
    return {
      buffer: null,
      mimeType: 'image/jpeg',
      prompt,
      provider: 'product-image-fallback',
      fallbackUrl: product.image,
    };
  }
}
