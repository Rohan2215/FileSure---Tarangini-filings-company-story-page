import { useEffect, useRef, useState } from 'react';
import { analyseJson } from '../lib/api.js';
import { PRESETS } from '../lib/presets.js';
import { Modal } from './ui.jsx';

export default function Tester({ onClose, onRun, initial, setDraft }) {
  const [text, setText] = useState(initial);
  const [errors, setErrors] = useState([]);

  const [busy, setBusy] = useState(false);
  const open = useRef(true);
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);

  const run = async (value) => {
    setText(value);
    setDraft(value);
    setErrors([]);
    setBusy(true);
    const result = await analyseJson(value);
    if (!open.current) return; // closed while waiting
    setBusy(false);
    if (result.status === 'error') setErrors(result.errors);
    else onRun(result);
  };

  return (
    <Modal title="Test custom JSON" side="right" onClose={onClose}>
      <p className="text-sm text-slate-600">Your JSON is sent to this app’s server to be checked. It is not saved.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {PRESETS.map(([name, make]) => (
          <button key={name} type="button" disabled={busy} onClick={() => run(make())} className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-100">{name}</button>
        ))}
      </div>
      {errors.length > 0 && (
        <div role="alert" className="mt-3 max-h-52 overflow-y-auto break-words rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <p className="font-bold">{errors.length} {errors.length === 1 ? 'problem' : 'problems'}. Nothing was loaded.</p>
          <ul className="mt-1 list-disc pl-5">{errors.slice(0, 20).map((e, i) => <li key={i}>{e}</li>)}</ul>
          {errors.length > 20 && <p>and {errors.length - 20} more.</p>}
        </div>
      )}
      <label className="mt-3 block text-sm font-semibold" htmlFor="json">Your JSON</label>
      <textarea id="json" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
        placeholder='{"company": "…", "filings": [ … ]}'
        className="mt-1 h-64 w-full rounded-xl border border-slate-300 p-3 font-mono text-base sm:text-sm" />
      <button type="button" disabled={busy} onClick={() => run(text)} className="disabled:opacity-60 mt-3 min-h-11 w-full rounded-xl bg-indigo-700 font-semibold text-white hover:bg-indigo-800">{busy ? 'Checking…' : 'Run this JSON'}</button>
    </Modal>
  );
}
