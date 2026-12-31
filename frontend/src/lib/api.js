/** The only place the frontend talks to the backend. Never throws. */
async function call(options) {
  try {
    const response = await fetch('/api/story', options);
    const body = await response.json();
    if (body?.status) return body;
    throw new Error('Unexpected reply');
  } catch {
    return { status: 'error', errors: ['Could not reach the server. Check your connection and try again.'] };
  }
}

export const fetchStory = () => call();
export const analyseJson = (text) => call({ method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: text });
