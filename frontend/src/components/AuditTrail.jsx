import { ChevronDown } from 'lucide-react';
import { Pager, Proof, usePages } from './ui.jsx';

const BADGE = { high: 'bg-red-100 text-red-800', medium: 'bg-amber-100 text-amber-900', low: 'bg-slate-100 text-slate-700' };

export default function AuditTrail({ issues, open, onToggle, printing }) {
  const paged = usePages(issues, 10);
  const pager = { page: paged.page, pages: paged.pages, onPage: paged.onPage };
  const shown = printing ? issues : paged.shown;
  // Paper has nothing to click, so print a plain block instead of a collapsible one.
  const Box = printing ? 'div' : 'details';
  const Heading = printing ? 'div' : 'summary';
  return (
    <Box {...(!printing && { open, onToggle: (e) => onToggle(e.currentTarget.open) })} className="group">
      <Heading className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block text-xl font-bold">Data quality and audit trail</span>
          <span className="text-sm text-slate-600">{issues.length} {issues.length === 1 ? 'issue' : 'issues'}: what we found and what we did</span>
        </span>
        <ChevronDown aria-hidden className="size-5 shrink-0 print:hidden transition group-open:rotate-180" />
      </Heading>
      {!issues.length && <p className="mt-4 text-slate-600">No issues detected by these checks. That does not prove the data is correct.</p>}
      <ul className="mt-4 divide-y divide-slate-100">
        {shown.map((i, n) => (
          <li key={n} className="min-w-0 break-inside-avoid break-words py-4 print:py-2">
            <p><span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-bold uppercase ${BADGE[i.severity]}`}>{i.severity}</span><strong>{i.title}</strong></p>
            <dl className="mt-2 text-sm">
              <dt className="font-semibold text-slate-600">What we found</dt><dd>{i.whatWeFound}</dd>
              <dt className="mt-2 font-semibold text-slate-600">How we handled it</dt><dd>{i.howWeHandledIt}</dd>
            </dl>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(printing ? i.filingIds : i.filingIds.slice(0, 6)).map((id, k) => <Proof key={id + k} id={id} />)}
              {!printing && i.filingIds.length > 6 && <span className="text-sm text-slate-600">+{i.filingIds.length - 6} more</span>}
            </div>
          </li>
        ))}
      </ul>
      {!printing && <Pager {...pager} />}
    </Box>
  );
}
