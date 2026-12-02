import { runDailyInstagramPipeline } from './pipeline.js';

async function main() {
  console.log('[AquaPure AI Automation] Starting single pipeline execution...');
  const result = await runDailyInstagramPipeline();
  console.log(
    JSON.stringify(
      {
        status: result.log.status,
        mode: result.log.mode,
        product: result.log.product,
        imageProvider: result.imageProvider,
        captionProvider: result.captionProvider,
        hostingProvider: result.hostingProvider,
        hashtagsCount: result.hashtags.length,
        executionTimeMs: result.log.executionTime,
        imageUrl: result.log.imageUrl,
        logId: result.log.id,
      },
      null,
      2
    )
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('[AquaPure AI Automation] Execution failed:', err);
  process.exit(1);
});
