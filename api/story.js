/** Vercel Function for /api/story. HTTP only; the logic lives in backend/. */
import { analyseText, getBundledStory } from '../backend/lib/storyService.js';

const MAX_BYTES = 2_000_000;
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (message, status) => reply({ status: 'error', errors: [message] }, status);

export default {
  async fetch(request) {
    try {
      if (request.method === 'GET') return reply(getBundledStory());
      if (request.method !== 'POST') return failure('Use GET or POST.', 405);
      const text = await request.text();
      if (Buffer.byteLength(text) > MAX_BYTES) return failure('Input is larger than 2 MB.', 413);
      const result = analyseText(text);
      return reply(result, result.status === 'error' ? 422 : 200);
    } catch (e) {
      console.error(e);
      return failure('The server could not process this request.', 500);
    }
  },
};
