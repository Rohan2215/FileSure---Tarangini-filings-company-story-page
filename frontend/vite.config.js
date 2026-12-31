import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import api from '../api/story.js';

/** Serves api/story.js during `dev` and `preview`, so one command runs both halves locally. */
function localApi() {
  const handle = async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const reply = await api.fetch(new Request('http://localhost/api/story', {
      method: req.method, body: hasBody ? Buffer.concat(chunks) : undefined,
    }));
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    res.end(await reply.text());
  };
  const mount = (server) => { server.middlewares.use('/api/story', (req, res, next) => handle(req, res).catch(next)); };
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss(), localApi()],
  build: { outDir: 'dist', emptyOutDir: true },
});
