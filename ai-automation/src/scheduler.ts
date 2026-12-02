import cron from 'node-cron';
import { config } from './config/env.js';
import { runDailyInstagramPipeline } from './pipeline.js';

export function startDailyScheduler() {
  console.log(
    `[Scheduler] Registered daily Instagram job at "${config.scheduler.cron}" (${config.scheduler.timezone})`
  );

  return cron.schedule(
    config.scheduler.cron,
    async () => {
      console.log(`[Scheduler] Triggering daily job at ${new Date().toISOString()}`);
      try {
        const res = await runDailyInstagramPipeline();
        console.log(
          `[Scheduler] Success (${res.log.mode}) for ${res.product?.name} in ${res.log.executionTime}ms`
        );
      } catch (err) {
        console.error('[Scheduler] Execution failed (will continue next day):', err);
      }
    },
    {
      timezone: config.scheduler.timezone,
    }
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startDailyScheduler();
}
