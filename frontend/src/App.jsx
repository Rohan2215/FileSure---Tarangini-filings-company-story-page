import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { FlaskConical, Info, Printer } from 'lucide-react';
import { buildTimeline } from './lib/buildTimeline.js';
import { prettyDate, viewYears } from './lib/format.js';
import { fetchStory } from './lib/api.js';
import { usePrinting } from './hooks/usePrinting.js';
import Header from './components/Header.jsx';
import Timeline from './components/Timeline.jsx';
import AuditTrail from './components/AuditTrail.jsx';
import Tester from './components/Tester.jsx';
import { Card, Modal, ProofContext, Switch } from './components/ui.jsx';

const FinancialChart = lazy(() => import('./components/FinancialChart.jsx'));
function Story({ story }) {
  const [unit, setUnit] = useState('lakhs');
  const [adjust, setAdjust] = useState(true);
  const [auditOpen, setAuditOpen] = useState(false);
  const years = useMemo(() => viewYears(story.years, adjust), [story, adjust]);
  const groups = useMemo(() => buildTimeline(story, years, unit), [story, years, unit]);
  const printing = usePrinting();
  const slips = story.years.filter((y) => y.status === 'suspect');

  const showIssues = () => {
    setAuditOpen(true);
    document.getElementById('audit').scrollIntoView();
  };

  return (
    <>
      <div className="sticky print:hidden top-0 z-10 border-b border-slate-200 bg-slate-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Switch label="Money unit" value={unit} onChange={setUnit} options={[['lakhs', '₹ Lakhs'], ['crores', '₹ Crores']]} />
          {slips.length > 0 && (
            <Switch label={`How to read FY ${slips.map((s) => s.fy).join(', ')}`} value={adjust} onChange={setAdjust}
              options={[[true, 'Adjusted'], [false, 'Raw']]} />
          )}
        </div>
        {slips.length > 0 && (
          <p className="mx-auto max-w-5xl px-4 pb-2 text-xs text-amber-900">
            FY {slips.map((s) => s.fy).join(', ')}: {adjust ? 'our estimate, reading lakhs as crores' : 'shown as filed, unit looks wrong'}.
          </p>
        )}
      </div>
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        {slips.length > 0 && (
          <p className="hidden text-sm print:block">
            FY {slips.map((s) => s.fy).join(', ')}: {adjust ? 'shown as our estimate, reading lakhs as crores.' : 'shown as filed; the unit looks wrong.'}
          </p>
        )}
        <Header story={story} years={years} unit={unit} onShowIssues={showIssues} printing={printing} />
        {years.length > 0 && (
          <Card>
            <h2 className="mb-3 text-xl font-bold">Revenue and profit</h2>
            <Suspense fallback={<p className="h-80 text-slate-600">Loading chart…</p>}><FinancialChart years={years} unit={unit} printing={printing} /></Suspense>
          </Card>
        )}
        <Card>
          <h2 className="mb-3 text-xl font-bold">The story, year by year</h2>
          <Timeline groups={groups} printing={printing} />
          <p className="mt-3 text-sm text-slate-600">Events other than yearly results are placed by filing date. Financial years run April to March.</p>
        </Card>
        <Card id="audit" className="scroll-mt-32"><AuditTrail issues={story.dataIssues} open={auditOpen} onToggle={setAuditOpen} printing={printing} /></Card>
        <p className="text-sm text-slate-600">These filings cannot show supplier payments, total debt, ownership split or company value. Proof goes to the filing record; source documents and page numbers are not in this data.</p>
      </main>
    </>
  );
}

function SourceFiling({ story, id, onClose }) {
  const matches = story.filings.filter((f) => f.id === id);
  return (
    <Modal title={`Source filing ${id}`} onClose={onClose}>
      {matches.slice(0, 3).map((filing, n) => (
        <dl key={n} className="text-sm">
          {Object.entries(filing).filter(([k, v]) => v !== null && k !== 'filedAsWritten').map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7rem_1fr] gap-2 border-t border-slate-100 py-2">
              <dt className="break-words text-slate-600">{k.replaceAll('_', ' ')}</dt>
              <dd className="min-w-0 break-words font-medium">{Array.isArray(v) ? v.join(', ') : String(v)}</dd>
            </div>
          ))}
        </dl>
      ))}
    </Modal>
  );
}

export default function App() {
  const [test, setTest] = useState(null); // null = the Tarangini data
  const [testerOpen, setTesterOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [proofId, setProofId] = useState(null);
  const [bundled, setBundled] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const story = test ? test.story : bundled.story ?? null;

  useEffect(() => {
    let active = true;
    setBundled({ status: 'loading' });
    fetchStory().then((result) => { if (active) setBundled(result); });
    return () => { active = false; };
  }, [attempt]);

  const run = (result) => {
    const next = result.status === 'empty' ? null : result.story;
    setTest((t) => ({ story: next, run: (t?.run ?? 0) + 1 }));
    setTesterOpen(false);
    window.scrollTo(0, 0);
  };

  return (
    <ProofContext.Provider value={setProofId}>
      <p className="hidden px-4 text-xs print:block">
        Company brief printed {prettyDate(new Date().toLocaleDateString('en-CA'))}. {test ? 'TEST MODE: built from pasted input.' : `Demonstration data. ${bundled.story?.company.disclaimer ?? ''}`}
      </p>
      <div className="flex print:hidden flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2 text-sm text-white">
        <p className="flex min-w-0 items-center gap-2">
          <Info aria-hidden className="size-4 shrink-0" />
          {test ? <strong>Test mode: showing your input</strong> : <span className="break-words">Demonstration data. {bundled.story?.company.disclaimer}</span>}
        </p>
        <div className="flex gap-2">
          {test && <button type="button" onClick={() => setTest(null)} className="min-h-10 rounded-lg bg-white px-3 font-semibold text-slate-900">Back to Tarangini</button>}
          {story && (
            <button type="button" onClick={() => window.print()} className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-500 px-3 font-semibold">
              <Printer aria-hidden className="size-4" />Print Brief
            </button>
          )}
          <button type="button" onClick={() => setTesterOpen(true)} className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-500 px-3 font-semibold">
            <FlaskConical aria-hidden className="size-4" />Test custom JSON
          </button>
        </div>
      </div>
      {story ? <Story key={test?.run ?? 0} story={story} /> : (
        <main className="mx-auto max-w-5xl px-4 py-16 text-center">
          {test && (
            <>
              <h1 className="text-2xl font-bold">No filings to show</h1>
              <p className="mt-2 text-slate-600">The input is empty. Add filings to see a company story.</p>
            </>
          )}
          {!test && bundled.status === 'loading' && <p role="status" className="text-slate-600">Loading filings…</p>}
          {!test && bundled.status === 'error' && (
            <div role="alert">
              <h1 className="text-2xl font-bold">Could not load the filings</h1>
              <p className="mt-2 text-slate-600">{bundled.errors[0]}</p>
              <button type="button" onClick={() => setAttempt(attempt + 1)} className="mt-4 min-h-11 rounded-xl bg-indigo-700 px-5 font-semibold text-white">Try again</button>
            </div>
          )}
        </main>
      )}
      {testerOpen && <Tester initial={draft} setDraft={setDraft} onRun={run} onClose={() => setTesterOpen(false)} />}
      {proofId && story && <SourceFiling story={story} id={proofId} onClose={() => setProofId(null)} />}
    </ProofContext.Provider>
  );
}
