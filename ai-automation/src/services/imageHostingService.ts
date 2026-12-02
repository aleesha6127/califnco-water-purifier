import { config } from '../config/env.js';
import { GeneratedImageResult, HostedImageResult } from '../types/index.js';
import { withRetry } from '../utils/retry.js';

export async function uploadPromotionalImage(
  image: GeneratedImageResult
): Promise<HostedImageResult> {
  // Option 1: Cloudinary (unsigned upload preset)
  if (config.cloudinary.cloudName && config.cloudinary.uploadPreset) {
    try {
      const uploadedUrl = await withRetry('Cloudinary Upload', async () => {
        const form = new FormData();
        form.append('upload_preset', config.cloudinary.uploadPreset);
        if (image.buffer) {
          const blob = new Blob([new Uint8Array(image.buffer)], {
            type: image.mimeType,
          });
          form.append('file', blob, `aquapure-${Date.now()}.png`);
        } else {
          form.append('file', image.fallbackUrl);
        }

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/image/upload`,
          { method: 'POST', body: form }
        );
        if (!res.ok) {
          throw new Error(`Cloudinary ${res.status}: ${await res.text()}`);
        }
        const data = (await res.json()) as { secure_url?: string };
        if (!data.secure_url) throw new Error('Cloudinary did not return secure_url');
        return data.secure_url;
      });

      return { imageUrl: uploadedUrl, provider: 'cloudinary' };
    } catch (error) {
      console.warn(
        '[Image Hosting] Cloudinary failed, trying ImgBB/fallback:',
        error instanceof Error ? error.message : error
      );
    }
  }

  // Option 2: ImgBB
  if (config.imgbb.apiKey) {
    try {
      const uploadedUrl = await withRetry('ImgBB Upload', async () => {
        const form = new FormData();
        form.append('key', config.imgbb.apiKey);
        form.append(
          'image',
          image.buffer ? image.buffer.toString('base64') : image.fallbackUrl
        );

        const res = await fetch('https://api.imgbb.com/1/upload', {
          method: 'POST',
          body: form,
        });
        if (!res.ok) {
          throw new Error(`ImgBB ${res.status}: ${await res.text()}`);
        }
        const data = (await res.json()) as { data?: { url?: string } };
        if (!data.data?.url) throw new Error('ImgBB did not return image url');
        return data.data.url;
      });

      return { imageUrl: uploadedUrl, provider: 'imgbb' };
    } catch (error) {
      console.warn(
        '[Image Hosting] ImgBB failed, using fallback URL:',
        error instanceof Error ? error.message : error
      );
    }
  }

  // Fallback when no image hosting credentials are configured
  return {
    imageUrl: image.fallbackUrl,
    provider: 'product-source-fallback',
  };
}
