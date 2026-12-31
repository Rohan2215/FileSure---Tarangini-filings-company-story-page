/** Server-side use cases. No HTTP and no React in here. */
import raw from '../data/filings.json' with { type: 'json' };
import { parseFilings } from './parseFilings.js';
import { readJson, validateInput } from './validateInput.js';

/** The bundled company, checked the same way as pasted input. */
export function getBundledStory() {
  const checked = validateInput(raw);
  if (checked.status !== 'ok') throw new Error(`Bundled filings.json is invalid: ${checked.errors?.join(' ')}`);
  return { status: 'ok', story: parseFilings(checked.data) };
}

/** Text in; { status: 'ok', story } | { status: 'empty' } | { status: 'error', errors } out. */
export function analyseText(text) {
  const result = readJson(text);
  if (result.status !== 'ok') return result;
  try {
    return { status: 'ok', story: parseFilings(result.data) };
  } catch (e) {
    return { status: 'error', errors: [`Could not process this input. ${e.message}`] };
  }
}
