import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Proof } from './ui.jsx';

const DOT = { normal: 'bg-indigo-700', warn: 'bg-amber-500', bad: 'bg-red-700' };
const STEP = 10;

export default function Timeline({ groups, printing }) {
  const [count, setCount] = useState(STEP);
  const shown = printing ? groups : groups.slice(-count);
  const hidden = groups.length - shown.length;
  const short = groups.length <= 12;

  return (
    <>
      {hidden > 0 && (
        <button type="button" onClick={() => setCount(count + STEP)} className="mb-4 min-h-10 w-full rounded-xl border border-slate-300 text-sm font-semibold text-indigo-700">
          Show earlier years ({hidden} more)
        </button>
      )}
      <div className="divide-y divide-slate-100">
        {shown.map((g, i) => (
          <details key={g.fy} open={printing || short || i >= shown.length - 3} className="group py-2 print:py-1">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 font-bold">
              <span>FY {g.fy}</span><ChevronDown aria-hidden className="size-4 print:hidden transition group-open:rotate-180" />
            </summary>
            <ol className="ml-1.5 mt-2">
              {(printing ? g.events : g.events.slice(0, 8)).map((e, n) => <Event key={n} e={e} />)}
            </ol>
            {!printing && g.events.length > 8 && <More events={g.events.slice(8)} />}
          </details>
        ))}
      </div>
    </>
  );
}

function More({ events }) {
  const [open, setOpen] = useState(false);
  return open ? <ol className="ml-1.5">{events.map((e, n) => <Event key={n} e={e} />)}</ol>
    : <button type="button" onClick={() => setOpen(true)} className="min-h-10 text-sm font-semibold text-indigo-700">Show {events.length} more events</button>;
}

function Event({ e }) {
  return (
    <li className="relative min-w-0 border-l-2 break-inside-avoid border-slate-200 pb-5 pl-5 last:pb-1 print:pb-2">
      <span className={`absolute -left-[7px] top-1.5 size-3 rounded-full ${DOT[e.tone]}`} />
      <h3 className="break-words font-semibold">{e.title}</h3>
      <p className="mt-0.5 max-w-2xl break-words text-slate-700">{e.text}</p>
      <div className="mt-2 flex flex-wrap gap-1.5 print:mt-0.5">
        {e.ids.length ? e.ids.map((id, i) => <Proof key={id + i} id={id} />) : <span className="text-xs text-slate-600">No filing in this data</span>}
      </div>
    </li>
  );
}
