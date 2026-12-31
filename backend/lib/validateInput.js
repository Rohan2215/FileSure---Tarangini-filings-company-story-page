/** Pure input checks that run before parseFilings. Reports every problem, not just the first. */
import { parseDate } from './parseFilings.js';

export const MAX_FILINGS = 5000;
const UNITS = ['rupees', 'lakhs', 'crores'];

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isFy = (v) => {
  const m = typeof v === 'string' && /^(\d{4})-(\d{2})$/.exec(v);
  return Boolean(m) && m[1] >= 1950 && m[1] <= 2100 && Number(m[2]) === (Number(m[1]) + 1) % 100;
};

const FIELDS = {
  Incorporation: { directors: 'names', capital_inr: 'number' },
  Accounts: { financial_year: 'fy', unit: 'unit', revenue: 'number', profit: 'number' },
  'Annual return': { financial_year: 'fy', shareholders: 'number' },
  'Share allotment': { shares: 'positive', raised_inr: 'number' },
  'Loan registered': { lender: 'text', amount_inr: 'number' },
  'Loan repaid': { lender: 'text', amount_inr: 'number' },
  'Director joined': { name: 'text' },
  'Director left': { name: 'text' },
};

const RULES = {
  number: [isNumber, 'must be a number (not text)'],
  positive: [(v) => isNumber(v) && v > 0, 'must be a number above 0'],
  text: [isText, 'must be non-empty text'],
  names: [(v) => Array.isArray(v) && v.every(isText), 'must be a list of names'],
  fy: [isFy, 'must look like "2023-24"'],
  unit: [(v) => UNITS.includes(v), `must be one of ${UNITS.join(', ')}`],
};

const fail = (errors) => ({ status: 'error', errors });

/** Returns { status: 'ok', data } | { status: 'empty' } | { status: 'error', errors }. */
export function validateInput(input) {
  if (Array.isArray(input)) {
    return input.length ? fail(['The top level must be an object with "company" and "filings", not a list.']) : { status: 'empty' };
  }
  if (!isObject(input)) return fail(['The top level must be a JSON object.']);
  if (Object.keys(input).length === 0) return { status: 'empty' };
  if (!('filings' in input)) return fail(['"filings" is missing.']);
  if (!Array.isArray(input.filings)) return fail(['"filings" must be a list.']);
  if (input.filings.length === 0) return { status: 'empty' };
  if (input.filings.length > MAX_FILINGS) return fail([`Too many filings (${input.filings.length}). The limit is ${MAX_FILINGS}.`]);

  const errors = [];
  if (!isText(input.company)) errors.push('"company" must be non-empty text.');
  input.filings.forEach((f, i) => {
    const at = `filings[${i}]`;
    if (!isObject(f)) return errors.push(`${at} must be an object.`);
    if (!isText(f.id)) errors.push(`${at}.id must be non-empty text.`);
    try { parseDate(f.filed); } catch { errors.push(`${at}.filed must be a real date, as YYYY-MM-DD or DD/MM/YYYY.`); }
    if (!Object.hasOwn(FIELDS, f.form)) return errors.push(`${at}.form is not a known form type.`);
    for (const [key, rule] of Object.entries(FIELDS[f.form])) {
      const [ok, message] = RULES[rule];
      if (!ok(f[key])) errors.push(`${at}.${key} ${message}.`);
    }
  });
  return errors.length ? fail(errors) : { status: 'ok', data: input };
}

/** Text in, validation result out. */
export function readJson(text) {
  if (!text.trim()) return { status: 'empty' };
  try {
    return validateInput(JSON.parse(text));
  } catch (e) {
    return fail([`This is not valid JSON. ${e.message}`]);
  }
}
