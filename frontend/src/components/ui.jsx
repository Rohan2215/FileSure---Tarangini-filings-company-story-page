import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/** Opens the source filing. Provided by App, used by every ID badge. */
export const ProofContext = createContext(() => {});

export function Proof({ id }) {
  const open = useContext(ProofContext);
  if (!id) return null;
  return (
    <button type="button" onClick={() => open(id)} aria-label={`View source filing ${id}`}
      className="inline-flex min-h-7 max-w-full items-center truncate rounded-md border border-indigo-200 bg-indigo-50 px-2 font-mono text-xs text-indigo-800 hover:bg-indigo-100">
      {id}
    </button>
  );
}

export const Card = ({ className = '', ...props }) => (
  <div className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 ${className}`} {...props} />
);

export function Switch({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
      {options.map(([key, text]) => (
        <button key={String(key)} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${value === key ? 'bg-indigo-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  const cls = 'min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium disabled:opacity-40';
  return (
    <div className="mt-4 flex items-center justify-between gap-2">
      <button type="button" className={cls} disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="text-sm text-slate-600">Page {page + 1} of {pages}</span>
      <button type="button" className={cls} disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

export function usePages(items, size) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(items.length / size);
  const safe = Math.min(page, Math.max(pages - 1, 0));
  return { shown: items.slice(safe * size, (safe + 1) * size), page: safe, pages, onPage: setPage };
}

/** Native modal: focus trapping and Escape come with it. side="right" makes a drawer. */
export function Modal({ title, onClose, side, children }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  const place = side === 'right'
    ? 'ml-auto mr-0 my-0 h-dvh max-h-dvh w-full max-w-lg sm:rounded-l-2xl'
    : 'm-auto w-[calc(100%-2rem)] max-w-md max-h-[80dvh] rounded-2xl';
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className={`${place} bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50`}>
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => ref.current.close()} className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-slate-100">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
