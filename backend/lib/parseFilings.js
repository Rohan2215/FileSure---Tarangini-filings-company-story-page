/**
 * Pure data layer: raw filings in, clean company story out.
 * No React, no DOM, no I/O, and the input is never mutated.
 * All money in the output is in ₹ lakhs.
 */

const LAKHS_PER_UNIT = { rupees: 1 / 100000, lakhs: 1, crores: 100 };
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

const round = (n) => Math.round(n * 1e4) / 1e4;
const rupeesToLakhs = (n) => round(n / 100000);

export function toLakhs(value, unit) {
  if (!(unit in LAKHS_PER_UNIT)) throw new Error(`Unknown unit: ${unit}`);
  if (!Number.isFinite(value)) throw new Error(`Not a number: ${value}`);
  return round(value * LAKHS_PER_UNIT[unit]);
}

/** Accepts YYYY-MM-DD or DD/MM/YYYY and returns ISO YYYY-MM-DD. */
export function parseDate(text) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!iso && !dmy) throw new Error(`Unrecognised date: ${text}`);
  const [y, m, d] = iso ? iso.slice(1) : [dmy[3], dmy[2], dmy[1]];
  const out = `${y}-${m}-${d}`;
  const check = new Date(`${out}T00:00:00Z`);
  if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== out) {
    throw new Error(`Impossible date: ${text}`);
  }
  return out;
}

const fyStart = (fy) => Number(fy.slice(0, 4));
const fyLabel = (start) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

export function prettyDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

const list = (all) => {
  const items = all.length > 6 ? [...all.slice(0, 5), `${all.length - 5} more`] : all;
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
};

function issue(code, severity, ids, title, whatWeFound, howWeHandledIt) {
  return { code, severity, filingId: ids.join(', '), filingIds: ids, title, whatWeFound, howWeHandledIt };
}

const sameContent = (a, b) => {
  const strip = ({ filed, raw, ...rest }) => JSON.stringify(rest, Object.keys(rest).sort());
  return strip(a) === strip(b);
};

function dedupe(records, issues) {
  const seen = new Map();
  const unique = [];
  const copies = [];
  for (const rec of records) {
    const first = seen.get(rec.id);
    if (!first) {
      seen.set(rec.id, rec);
      unique.push(rec);
    } else if (first.date === rec.date && sameContent(first, rec)) {
      copies.push([first, rec]);
    } else {
      issues.push(issue('id-conflict', 'high', [rec.id], 'One filing ID, two different contents',
        `${rec.id} appears more than once with different details.`,
        'Kept the first copy. Check the source document.'));
    }
  }
  if (copies.length) {
    issues.push(issue('duplicate', 'low', copies.map(([a]) => a.id), 'Same filing listed twice',
      copies.slice(0, 3).map(([a, b]) => `${a.id} appears twice, dated "${a.raw.filed}" and "${b.raw.filed}". Both are ${prettyDate(a.date)} and the contents match.`).join(' ') + (copies.length > 3 ? ` ${copies.length - 3} more duplicates like this.` : ''),
      `Removed ${copies.length} duplicate and counted the filing once.`));
  }
  return unique;
}

/** One canonical set of accounts per financial year. */
function pickAccounts(accounts, issues) {
  const byYear = accounts.reduce((m, a) => m.set(a.financial_year, [...(m.get(a.financial_year) ?? []), a]), new Map());
  const canonical = new Map();
  for (const [fy, group] of byYear) {
    const ranked = [...group].sort((a, b) =>
      Number(b.note === 'Revised') - Number(a.note === 'Revised') || b.date.localeCompare(a.date));
    const [winner, ...losers] = ranked;
    canonical.set(fy, { ...winner, superseded: losers });
    if (losers.length) {
      const describe = (r) => `revenue ₹${toLakhs(r.revenue, r.unit)} lakh, profit ₹${toLakhs(r.profit, r.unit)} lakh`;
      issues.push(issue('revised', 'medium', [winner.id, ...losers.map((l) => l.id)],
        `FY ${fy} accounts were filed again`,
        `${winner.id} (${winner.note === 'Revised' ? 'marked "Revised"' : 'filed later'}: ${describe(winner)}) replaces ${list(losers.map((l) => `${l.id} (${describe(l)})`))}.`,
        `Used ${winner.id}. ${list(losers.map((l) => l.id))} is superseded and left out of charts and totals.`));
    }
  }
  return canonical;
}

/**
 * A year under 10% of BOTH neighbours, which fits again when multiplied
 * by 100, looks like crores typed as lakhs.
 */
function detectUnitSlips(years, issues) {
  const present = years.filter((y) => y.status !== 'missing');
  for (let i = 1; i < present.length - 1; i++) {
    const [prev, cur, next] = [present[i - 1], present[i], present[i + 1]];
    if (cur.unit !== 'lakhs') continue;
    const low = cur.revenue < 0.1 * prev.revenue && cur.revenue < 0.1 * next.revenue;
    const scaled = cur.revenue * 100;
    const fits = scaled >= 0.5 * Math.min(prev.revenue, next.revenue)
      && scaled <= 2 * Math.max(prev.revenue, next.revenue);
    if (!low || !fits) continue;
    cur.status = 'suspect';
    cur.adjusted = { revenue: round(cur.revenue * 100), profit: round(cur.profit * 100) };
    const drop = (100 * (1 - cur.revenue / prev.revenue)).toFixed(1);
    issues.push(issue('unit-slip', 'high', [cur.id], `FY ${cur.fy} unit looks wrong`,
      `${cur.id} says revenue ${cur.reported.revenue} lakhs, a ${drop}% drop from FY ${prev.fy} (₹${prev.revenue} lakh), followed by ₹${next.revenue} lakh in FY ${next.fy}. The figures were very likely meant as crores.`,
      'Kept the figures as filed. A switch shows them read as crores, labelled as our estimate. Confirm against the source document.'));
  }
}

function checkLoans(records, issues) {
  const open = records.filter((r) => r.form === 'Loan registered');
  const closed = records.filter((r) => r.form === 'Loan repaid');
  const used = new Set();
  const loans = open.map((reg) => {
    const rep = closed.find((c) => !used.has(c) && c.lender === reg.lender && c.amount_inr === reg.amount_inr);
    if (rep) used.add(rep);
    const base = {
      lender: reg.lender, amount: rupeesToLakhs(reg.amount_inr),
      registeredId: reg.id, registered: reg.date,
      repaidId: rep?.id ?? null, repaid: rep?.date ?? null,
      status: rep ? 'repaid' : 'open',
    };
    if (rep && rep.date < reg.date) {
      base.status = 'contradictory';
      const months = Math.round((Date.parse(reg.date) - Date.parse(rep.date)) / (86400000 * 30.44));
      issues.push(issue('loan-dates', 'high', [reg.id, rep.id], 'Loan repaid before it was registered',
        `The ₹${round(base.amount / 100)} crore ${reg.lender} loan was registered on ${prettyDate(reg.date)} (${reg.id}), but its repayment is dated ${prettyDate(rep.date)} (${rep.id}), about ${months} months earlier. A wrong year is one possible cause. It could also belong to an earlier loan that is not in this data.`,
        'Shown as "status unclear". We do not call it repaid or outstanding, and we have not changed either date.'));
    }
    return base;
  });
  return loans;
}

export function parseFilings(input) {
  const issues = [];
  const normalised = input.filings.map((raw) => ({ ...raw, date: parseDate(raw.filed), raw }));
  const unique = dedupe(normalised, issues);

  // Out-of-order records, judged on the order they arrived in.
  const jumps = unique.slice(1)
    .map((r, i) => [unique[i], r])
    .filter(([a, b]) => b.date < a.date);
  const filings = [...unique].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  const accounts = filings.filter((f) => f.form === 'Accounts');
  const units = [...new Set(accounts.map((a) => a.unit))];
  if (units.length > 1) {
    const examples = units.map((u) => accounts.find((a) => a.unit === u));
    issues.push(issue('mixed-units', 'low', examples.map((e) => e.id).sort(), 'Accounts use different units',
      `Money is reported in ${list(units)}: for example ${list(examples.map((e) => `${e.id} in ${e.unit}`))}.`,
      'Converted every figure to ₹ lakhs. You can switch the page to crores, and each figure keeps its reported unit in its details.'));
  }

  const canonical = pickAccounts(accounts, issues);
  const starts = accounts.map((a) => fyStart(a.financial_year));
  const years = [];
  for (let s = Math.min(...starts); s <= Math.max(...starts); s++) {
    const fy = fyLabel(s);
    const a = canonical.get(fy);
    if (!a) {
      years.push({ fy, status: 'missing', revenue: null, profit: null, id: null });
      continue;
    }
    years.push({
      fy, id: a.id, filed: a.date, unit: a.unit,
      status: a.superseded.length ? 'revised' : 'ok',
      revenue: toLakhs(a.revenue, a.unit),
      profit: toLakhs(a.profit, a.unit),
      reported: { revenue: a.revenue, profit: a.profit, unit: a.unit },
      superseded: a.superseded.map((o) => ({
        id: o.id, revenue: toLakhs(o.revenue, o.unit), profit: toLakhs(o.profit, o.unit),
      })),
    });
  }

  years.forEach((y, i) => {
    if (y.status !== 'missing') return;
    issues.push(issue('missing-year', 'medium', [], `FY ${y.fy} accounts missing`,
      `There are accounts for FY ${years.slice(0, i).findLast((p) => p.status !== 'missing').fy} and later years, but none for FY ${y.fy} in this data.`,
      'Left an empty, shaded slot on the chart. No value is estimated. This does not show the company failed to file.'));
  });

  detectUnitSlips(years, issues);
  const loans = checkLoans(filings, issues);

  const returns = filings.filter((f) => f.form === 'Annual return');
  const returnYears = new Set(returns.map((r) => r.financial_year));
  const missingReturns = years.map((y) => y.fy).filter((fy) => !returnYears.has(fy));
  if (jumps.length || missingReturns.length) {
    const order = jumps.map(([a, b]) => `${a.id} (${prettyDate(a.date)}) is listed before ${b.id} (${prettyDate(b.date)})`);
    issues.push(issue('order-and-returns', 'low', jumps.flat().map((f) => f.id),
      'Records out of order and annual returns missing',
      `${order.length ? `${list(order)}. ` : ''}Annual returns are present for only ${returnYears.size} of ${years.length} financial years.`,
      `Sorted all filings by date. Annual returns not in this data: ${list(missingReturns.map((f) => `FY ${f}`))}.`));
  }

  const inc = filings.find((f) => f.form === 'Incorporation');
  const directors = (inc?.directors ?? []).map((name) => ({ name, joined: inc.date, left: null, joinedId: inc.id, leftId: null }));
  for (const f of filings) {
    if (f.form === 'Director joined') directors.push({ name: f.name, joined: f.date, joinedId: f.id, left: null, leftId: null });
    if (f.form === 'Director left') {
      const d = directors.find((x) => x.name === f.name && !x.left);
      if (d) Object.assign(d, { left: f.date, leftId: f.id });
    }
  }

  return {
    company: {
      name: input.company,
      disclaimer: input.note ?? null,
      incorporated: inc?.date ?? null,
      incorporationId: inc?.id ?? null,
      startingCapital: inc ? rupeesToLakhs(inc.capital_inr) : null,
    },
    years,
    directors,
    loans,
    allotments: filings.filter((f) => f.form === 'Share allotment').map((f) => ({
      id: f.id, date: f.date, shares: f.shares, raised: rupeesToLakhs(f.raised_inr),
      pricePerShare: f.raised_inr / f.shares,
    })),
    shareholders: returns.map((r) => ({ id: r.id, fy: r.financial_year, count: r.shareholders })),
    filings: filings.map(({ raw, date, ...f }) => ({ ...f, filed: date, filedAsWritten: raw.filed })),
    dataIssues: issues.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]),
  };
}
