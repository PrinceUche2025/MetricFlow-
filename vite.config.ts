import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

function briefApiPlugin(): Plugin {
  const handler = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    if (req.url !== '/api/brief' || req.method !== 'POST') {
      next();
      return;
    }

    const apiKey =
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.VITE_GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'Server GEMINI_API_KEY is not configured',
        }),
      );
      return;
    }

    let body = '';
    req.on?.('data', (chunk: Buffer | string) => {
      body += chunk.toString();
    });
    req.on?.('end', async () => {
      try {
        const { prompt } = JSON.parse(body || '{}') as { prompt?: string };
        if (!prompt) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Missing prompt' }));
          return;
        }

        const model =
          (process.env.GEMINI_MODEL ||
            process.env.VITE_GEMINI_MODEL ||
            'gemini-3.5-flash-lite')
            .trim()
            .replace(/^models\//, '');
        const upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.25,
              },
            }),
          },
        );

        res.statusCode = upstream.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(await upstream.text());
      } catch {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Upstream Gemini request failed' }));
      }
    });
  };

  return {
    name: 'metricflow-brief-api',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  Object.assign(process.env, env);

  return {
    plugins: [react(), tailwindcss(), briefApiPlugin()],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
  };
});
