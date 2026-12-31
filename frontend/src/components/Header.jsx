import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { cagr, margin, money, percent, prettyDate, yoy } from '../lib/format.js';
import { buildSummary } from '../lib/buildSummary.js';
import { Card, Proof } from './ui.jsx';

const RISK = { 'loan-dates': 'Loan status unclear', 'unit-slip': 'A year’s unit is doubtful', 'id-conflict': 'Conflicting filing IDs' };

function Figure({ label, year, prev, field, unit, children }) {
  const value = year[field];
  const change = yoy(prev, year, field);
  return (
    <Card>
      <p className="text-sm font-medium text-slate-600">{value < 0 ? 'Loss' : label}, FY {year.fy}</p>
      <p className={`mt-2 break-words text-3xl font-bold tabular-nums ${value < 0 ? 'text-red-700' : ''}`}>{money(value, unit)}</p>
      <p className={`mt-1 text-sm font-medium ${change.pct == null ? 'text-slate-600' : change.pct >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{change.text}</p>
      {children}
      <div className="mt-3"><Proof id={year.id} /></div>
    </Card>
  );
}

export default function Header({ story, years, unit, onShowIssues, printing }) {
  const [allDirectors, setAllDirectors] = useState(false);
  const { company, directors, dataIssues } = story;
  const present = years.map((y, i) => [y, years[i - 1]]).filter(([y]) => y.status !== 'missing');
  const [last, prev] = present.at(-1) ?? [];
  const current = directors.filter((d) => !d.left);
  const gone = directors.length - current.length;
  const risks = [...new Set(dataIssues.map((i) => RISK[i.code]).filter(Boolean))];
  const serious = dataIssues.some((i) => i.severity === 'high');
  const long = cagr(years);
  const recent = cagr(years, 3);
  const Icon = dataIssues.length ? ShieldAlert : ShieldCheck;

  return (
    <header>
      <h1 title={company.name} className="line-clamp-3 break-words text-3xl font-extrabold tracking-tight sm:text-4xl">{company.name}</h1>
      <p className="mt-2 text-slate-600">
        {company.incorporated ? <>Incorporated {prettyDate(company.incorporated)} <Proof id={company.incorporationId} /></> : 'Incorporation date not in this data'}
      </p>
      <section aria-labelledby="one-minute" className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 sm:p-6">
        <h2 id="one-minute" className="text-sm font-bold uppercase tracking-wide text-indigo-800">1-minute story</h2>
        <p className="mt-2 max-w-3xl break-words text-lg leading-relaxed">{buildSummary(story, years, unit).join(' ')}</p>
      </section>
      <button type="button" onClick={onShowIssues}
        className={`mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl border px-4 py-3 text-left sm:w-auto ${serious ? 'border-amber-300 bg-amber-50 text-amber-950' : 'border-slate-300 bg-white'}`}>
        <Icon aria-hidden className="size-5 shrink-0" />
        <span>
          <strong>{dataIssues.length} data {dataIssues.length === 1 ? 'issue' : 'issues'} detected</strong>
          {risks.length > 0 && <span className="block text-sm">{risks.join(' · ')}</span>}
        </span>
      </button>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {last ? (
          <>
            <Figure label="Revenue" field="revenue" year={last} prev={prev} unit={unit}>
              <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
                {recent && <div className="flex justify-between gap-2"><dt className="text-slate-600">3-year CAGR</dt><dd className="font-semibold tabular-nums">{percent(recent.pct)}</dd></div>}
                {long && long.years !== recent?.years && <div className="flex justify-between gap-2"><dt className="text-slate-600">{long.years}-year CAGR, from FY {long.from}</dt><dd className="font-semibold tabular-nums">{percent(long.pct)}</dd></div>}
              </dl>
            </Figure>
            <Figure label="Profit" field="profit" year={last} prev={prev} unit={unit}>
              <dl className="mt-3 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-slate-600">Net profit margin</dt><dd className="font-semibold tabular-nums">{percent(margin(last))}</dd></div>
                {margin(prev) != null && <div className="mt-1 flex justify-between gap-2"><dt className="text-slate-600">FY {prev.fy}{prev.estimated ? ' (estimate)' : ''}</dt><dd className="tabular-nums">{percent(margin(prev))}</dd></div>}
              </dl>
            </Figure>
          </>
        ) : <Card className="md:col-span-2"><p className="text-slate-600">No accounts in this data, so there is no revenue or profit to show.</p></Card>}
        <Card>
          <p className="text-sm font-medium text-slate-600">Current directors, as per filings</p>
          <ul className="mt-2 space-y-1">
            {(allDirectors || printing ? current : current.slice(0, 3)).map((d, i) => (
              <li key={d.joinedId + d.name + i} title={d.name} className="truncate text-lg font-semibold">{d.name}</li>
            ))}
            {!current.length && <li className="text-slate-600">None on file</li>}
          </ul>
          {current.length > 3 && !printing && (
            <button type="button" onClick={() => setAllDirectors(!allDirectors)} className="min-h-10 text-sm font-semibold text-indigo-700">
              {allDirectors ? 'Show fewer' : `Show all ${current.length}`}
            </button>
          )}
          {gone > 0 && <p className="mt-2 text-sm text-slate-600">{gone} former {gone === 1 ? 'director has' : 'directors have'} left.</p>}
        </Card>
      </div>
      {last && <p className="mt-3 text-sm text-slate-600">Latest accounts in this data are for the year ended 31 March {Number(last.fy.slice(0, 4)) + 1}.</p>}
    </header>
  );
}
