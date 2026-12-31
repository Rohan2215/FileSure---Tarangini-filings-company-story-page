/** Pure: turns the parsed story into plain-English events, grouped by financial year (April to March). */
import { money, yoy } from './format.js';

const fyOfDate = (iso) => {
  const [y, m] = iso.split('-').map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};

export function buildTimeline(story, years, unit) {
  const groups = new Map();
  const add = (fy, date, title, text, ids, tone = 'normal') => {
    if (!groups.has(fy)) groups.set(fy, []);
    groups.get(fy).push({ date, title, text, ids: ids.filter(Boolean), tone });
  };
  const at = (date, ...rest) => add(fyOfDate(date), date, ...rest);
  const { company } = story;

  if (company.incorporated) {
    at(company.incorporated, 'Company incorporated', `Started with capital of ${money(company.startingCapital, unit)}.`, [company.incorporationId]);
  }

  let hadProfit = false;
  let best = -Infinity;
  years.forEach((y, i) => {
    const end = `${Number(y.fy.slice(0, 4)) + 1}-03-31`;
    if (y.status === 'missing') {
      add(y.fy, end, 'Accounts missing', 'No accounts for this year are in the data.', [], 'warn');
      return;
    }
    const doubtful = y.status === 'suspect';
    const change = yoy(years[i - 1], y, 'revenue');
    const result = y.profit < 0 ? `lost ${money(-y.profit, unit)}` : `made a profit of ${money(y.profit, unit)}`;
    const crore = Math.floor(y.revenue / 100);
    let title = y.profit < 0 ? 'A loss-making year' : 'Yearly results';
    if (y.profit > 0 && !hadProfit) title = 'First profit';
    else if (!doubtful && crore >= 1 && y.revenue > best && crore > Math.floor(Math.max(best, 0) / 100)) title = `Revenue passes ₹${crore.toLocaleString('en-IN')} Cr`;
    if (doubtful) title = y.estimated ? 'Yearly results (our estimate)' : 'Figures with a doubtful unit';
    hadProfit ||= y.profit > 0;
    if (!doubtful) best = Math.max(best, y.revenue);
    const notes = [
      change.pct == null ? '' : ` Revenue ${change.text}.`,
      y.status === 'revised' ? ` This is the revised filing; it replaces ${y.superseded.slice(0, 3).map((s) => s.id).join(', ')}.` : '',
      doubtful ? ` Filed as ${y.reported.revenue} lakhs; it was very likely meant as crores.` : '',
    ].join('');
    add(y.fy, end, title, `Revenue was ${money(y.revenue, unit)} and the company ${result}.${notes}`, [y.id], doubtful ? 'warn' : y.profit < 0 ? 'bad' : 'normal');
  });

  for (const a of story.allotments) {
    at(a.date, `Raised ${money(a.raised, unit)}`, `Issued ${a.shares.toLocaleString('en-IN')} shares at ₹${Math.round(a.pricePerShare).toLocaleString('en-IN')} each.`, [a.id]);
  }
  for (const l of story.loans) {
    at(l.registered, 'Loan registered', `${money(l.amount, unit)} from ${l.lender}.`, [l.registeredId]);
    if (l.repaidId) {
      const bad = l.status === 'contradictory';
      at(l.repaid, bad ? 'Repayment date conflicts' : 'Loan repaid', bad
        ? `The ${l.lender} loan is marked repaid on a date before it was registered. Its status is unclear.`
        : `${money(l.amount, unit)} to ${l.lender} marked repaid.`, [l.repaidId], bad ? 'warn' : 'normal');
    }
  }
  for (const d of story.directors) {
    if (d.joinedId !== company.incorporationId) at(d.joined, 'Director joined', `${d.name} joined the board.`, [d.joinedId]);
    if (d.left) at(d.left, 'Director left', `${d.name} left the board.`, [d.leftId]);
  }
  story.shareholders.forEach((s, i) => {
    const before = story.shareholders[i - 1];
    if (before && before.count !== s.count) {
      add(s.fy, `${Number(s.fy.slice(0, 4)) + 1}-03-31`, 'Shareholder count changed', `${s.count} shareholders, compared with ${before.count} in FY ${before.fy}.`, [before.id, s.id]);
    }
  });

  return [...groups].sort(([a], [b]) => a.localeCompare(b))
    .map(([fy, events]) => ({ fy, events: events.sort((a, b) => a.date.localeCompare(b.date)) }));
}
