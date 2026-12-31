/** Pure: the three-sentence "1-minute story", written only from parsed data. */
import { money } from './format.js';

const fyStart = (fy) => Number(fy.slice(0, 4));
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'];
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

const shortName = (name) => {
  const short = name.replace(/\s+(Private Limited|Pvt\.? Ltd\.?|Limited|Ltd\.?)$/i, '');
  return short.length > 60 ? `${short.slice(0, 57).trimEnd()}…` : short;
};

/** "late 2020", "early 2021" or "mid-2019". */
const season = (iso) => {
  const [year, month] = iso.split('-').map(Number);
  return `${month <= 4 ? 'early ' : month >= 9 ? 'late ' : 'mid-'}${year}`;
};

function growth(story, years, unit) {
  const name = shortName(story.company.name);
  const present = years.filter((y) => y.status !== 'missing');
  if (!present.length) return `${name} has no accounts in this data, so its performance cannot be described.`;
  const first = present[0];
  const last = present.at(-1);
  const amount = (y) => `${money(y.revenue, unit)} in FY ${y.fy}${y.status === 'suspect' ? (y.estimated ? ' (our estimate)' : ' (unit doubtful)') : ''}`;
  if (first === last) return `${name} reported revenue of ${amount(last)}, the only year of accounts on file.`;

  const unsure = [first, last].some((y) => y.status === 'suspect' && !y.estimated);
  const verb = unsure ? null : last.revenue > first.revenue ? 'grew revenue' : last.revenue < first.revenue ? 'saw revenue fall' : null;
  const opening = verb
    ? `${name} ${verb} from ${amount(first)} to ${amount(last)}`
    : `${name} reported revenue of ${amount(first)} and ${amount(last)}`;

  const profitable = present.find((y) => y.profit > 0);
  if (!profitable) return `${opening}, with no profitable year on file.`;
  // "Second year" is only safe when the accounts start in the year of incorporation.
  const inc = story.company.incorporated;
  const incFy = inc && fyStart(inc) - (Number(inc.slice(5, 7)) < 4 ? 1 : 0);
  const nth = fyStart(profitable.fy) - fyStart(first.fy);
  const when = fyStart(first.fy) === incFy && ORDINALS[nth]
    ? `in its ${ORDINALS[nth]} financial year`
    : `in FY ${profitable.fy}`;
  const laterLosses = present.filter((y) => y.profit < 0 && y.fy > profitable.fy);
  const after = laterLosses.length === 1 ? `, with a later loss in FY ${laterLosses[0].fy}`
    : laterLosses.length > 1 ? `, with ${laterLosses.length} loss-making years since` : '';
  return `${opening}, first showing a profit ${when}${after}.`;
}

function events(story, unit) {
  const parts = [];
  const { allotments, directors, company } = story;
  if (allotments.length) {
    const total = allotments.reduce((sum, a) => sum + a.raised, 0);
    const from = allotments[0].date.slice(0, 4);
    const to = allotments.at(-1).date.slice(0, 4);
    parts.push(`raised ${money(total, unit)} from share issues ${from === to ? `in ${from}` : `between ${from} and ${to}`}`);
  }
  const changes = directors.flatMap((d) => [d.joinedId !== company.incorporationId ? d.joined : null, d.left]).filter(Boolean).sort();
  if (changes.length) {
    const from = season(changes[0]);
    const to = season(changes.at(-1));
    parts.push(`changed directors ${from === to ? `in ${from}` : `between ${from} and ${to}`}`);
  }
  return parts.length ? `It ${parts.join(' and ')}.` : 'No share issues or director changes appear in this data.';
}

function flags(story) {
  const high = story.dataIssues.filter((i) => i.severity === 'high').length;
  if (!high) return 'No high-severity data flags were found, though that does not prove the data is correct.';
  return `${WORDS[high] ?? high} high-severity data ${high === 1 ? 'flag needs' : 'flags need'} source verification before lending or investing.`;
}

export function buildSummary(story, years, unit) {
  return [growth(story, years, unit), events(story, unit), flags(story)];
}
