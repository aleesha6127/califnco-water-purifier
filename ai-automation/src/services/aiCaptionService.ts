import { config } from '../config/env.js';
import { FirestoreProduct, GeneratedCaptionResult } from '../types/index.js';
import { formatInr, withRetry } from '../utils/retry.js';

const BASE_HASHTAGS = [
  '#AquaPure',
  '#AquaPureIndia',
  '#WaterPurifier',
  '#ROSystem',
  '#HealthyWater',
  '#CleanWater',
  '#SafeDrinkingWater',
  '#HomeAppliances',
  '#IndianHomes',
  '#PureHydration',
  '#WaterFiltration',
  '#HealthyLivingIndia',
  '#SmartHomeIndia',
  '#KitchenEssentials',
  '#DrinkPure',
];

function buildCuratedHashtags(product: FirestoreProduct): string[] {
  const categoryTag = `#${product.category.replace(/[^a-zA-Z0-9]/g, '')}`;
  const extras = [
    categoryTag,
    '#MineralWater',
    '#TDSControl',
    '#MadeForIndia',
  ];
  const combined = Array.from(new Set([...BASE_HASHTAGS, ...extras]));
  return combined.slice(0, 18);
}

function buildFallbackCaption(product: FirestoreProduct): GeneratedCaptionResult {
  const priceText = formatInr(product.price);
  const deliveryLine =
    product.price > 999
      ? '🚚 FREE Pan-India Delivery + 18% GST Invoice!'
      : '🚚 Fast Pan-India Delivery at just ₹99!';
  const benefits =
    product.features && product.features.length > 0
      ? product.features.map((f) => `✅ ${f}`).join('\n')
      : [
          `✅ ${product.capacity ?? 'High-Flow'} purification for Indian water`,
          `✅ ${product.warranty ?? '1 Year'} AquaPure warranty & doorstep support`,
          '✅ Certified multi-stage protection against TDS, bacteria & chlorine',
        ].join('\n');

  const caption = [
    `💧 Upgrade to Pure, Healthy Water with ${product.name}!`,
    '',
    product.description,
    '',
    '✨ Key Benefits:',
    benefits,
    '',
    `💰 Special Price: ${priceText}`,
    deliveryLine,
    '',
    '👉 Order today on the AquaPure Mobile App or book a free doorstep TDS check! 💙',
  ].join('\n');

  return {
    caption,
    hashtags: buildCuratedHashtags(product),
    provider: 'template-fallback',
  };
}

export async function generateMarketingCaptionAndHashtags(
  product: FirestoreProduct
): Promise<GeneratedCaptionResult> {
  if (!config.groq.apiKey) {
    return buildFallbackCaption(product);
  }

  try {
    return await withRetry('Groq AI Caption Generation', async () => {
      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.groq.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: config.groq.model,
            temperature: 0.7,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content:
                  'You are a social media copywriter for AquaPure Water Solutions in India. Return valid JSON with keys "caption" (string with emojis, Product Name, Key Benefits, INR Price, and Call To Action) and "hashtags" (array of 15 to 20 relevant hashtags starting with #).',
              },
              {
                role: 'user',
                content: JSON.stringify({
                  productName: product.name,
                  category: product.category,
                  description: product.description,
                  priceInr: formatInr(product.price),
                  capacity: product.capacity,
                  warranty: product.warranty,
                  features: product.features,
                }),
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        const text = await response.text().catch(() => response.statusText);
        throw new Error(`Groq API ${response.status}: ${text}`);
      }

      const json = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const raw = json.choices?.[0]?.message?.content;
      if (!raw) throw new Error('Empty response from Groq API');

      const parsed = JSON.parse(raw) as {
        caption?: string;
        hashtags?: string[];
      };

      const hashtags = Array.isArray(parsed.hashtags) && parsed.hashtags.length >= 15
        ? parsed.hashtags.slice(0, 20).map((t) => (t.startsWith('#') ? t : `#${t}`))
        : buildCuratedHashtags(product);

      if (!parsed.caption?.trim()) {
        throw new Error('Missing caption in Groq JSON response');
      }

      return {
        caption: parsed.caption.trim(),
        hashtags,
        provider: 'groq',
      };
    });
  } catch (error) {
    console.warn(
      '[AI Caption] Falling back to template generator:',
      error instanceof Error ? error.message : error
    );
    return buildFallbackCaption(product);
  }
}
