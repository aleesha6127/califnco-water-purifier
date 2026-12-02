import { readFileSync } from 'fs';
import { resolve } from 'path';
import { runDailyInstagramPipeline } from './pipeline.js';

async function verify() {
  // 1. Validate n8n workflow JSON structure
  const workflowPath = resolve('n8n/aquapure-daily-instagram-workflow.json');
  const workflow = JSON.parse(readFileSync(workflowPath, 'utf8')) as {
    name?: string;
    nodes?: unknown[];
    connections?: Record<string, unknown>;
  };

  if (!workflow.name || !Array.isArray(workflow.nodes) || workflow.nodes.length < 3) {
    throw new Error('Invalid n8n workflow JSON structure');
  }
  console.log(`✓ n8n workflow valid (${workflow.nodes.length} nodes): ${workflow.name}`);

  // 2. Run full pipeline against Firestore
  const result = await runDailyInstagramPipeline();
  if (result.log.status !== 'success') {
    throw new Error(`Pipeline failed: ${result.log.error}`);
  }
  if (!result.product?.name || !result.log.caption || result.hashtags.length < 15) {
    throw new Error('Pipeline output missing required fields');
  }

  console.log(`✓ Firestore product selected: ${result.product.name} (${result.product.id})`);
  console.log(`✓ Image provider: ${result.imageProvider} -> ${result.log.imageUrl}`);
  console.log(`✓ Caption provider: ${result.captionProvider}`);
  console.log(`✓ Hashtags count: ${result.hashtags.length}`);
  console.log(`✓ Mode: ${result.log.mode} (saved to instagram_posts & automation_logs)`);
  console.log(`✓ Execution time: ${result.log.executionTime}ms`);
  process.exit(0);
}

verify().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
