import http from 'http';
import { config } from './config/env.js';
import { runDailyInstagramPipeline } from './pipeline.js';
import { startDailyScheduler } from './scheduler.js';

startDailyScheduler();

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'aquapure-ai-automation',
        schedule: `${config.scheduler.cron} (${config.scheduler.timezone})`,
        mode:
          config.instagram.accessToken && config.instagram.igUserId
            ? 'live'
            : 'simulation',
      })
    );
    return;
  }

  if (req.method === 'POST' && req.url === '/run-daily-instagram') {
    try {
      const result = await runDailyInstagramPipeline();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: error instanceof Error ? error.message : 'Pipeline execution failed',
        })
      );
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(config.scheduler.port, () => {
  console.log(
    `[AquaPure AI Worker] Listening on http://localhost:${config.scheduler.port}`
  );
});
