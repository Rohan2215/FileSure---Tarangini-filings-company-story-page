import { useState } from 'react';
import { Bar, CartesianGrid, Cell, ComposedChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { margin, money, percent } from '../lib/format.js';

const REVENUE = '#4338ca';
const PROFIT = '#0f766e';
const LOSS = '#b91c1c';
const RECENT = 12;

function Details({ active, payload, unit }) {
  const y = active && payload?.[0]?.payload;
  if (!y) return null;
  return (
    <div className="max-w-60 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg">
      <p className="font-bold">FY {y.fy}</p>
      {y.status === 'missing' ? <p>Accounts missing</p> : (
        <>
          <p>Revenue <strong>{money(y.revenue, unit)}</strong></p>
          <p>{y.profit < 0 ? 'Loss' : 'Profit'} <strong>{money(y.profit, unit)}</strong></p>
          <p>Net margin <strong>{percent(margin(y))}</strong></p>
          <p className="mt-1 text-xs text-slate-600">Filed as {y.reported.revenue} / {y.reported.profit} {y.reported.unit} ({y.id})</p>
          {y.status === 'suspect' && <p className="text-xs font-semibold text-amber-800">{y.estimated ? 'Our estimate, read as crores' : 'Unit looks wrong'}</p>}
          {y.status === 'revised' && <p className="text-xs">Revised filing</p>}
        </>
      )}
    </div>
  );
}

const Hatch = ({ id, color }) => (
  <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="6" height="6" fill="#fff" /><rect width="3" height="6" fill={color} />
  </pattern>
);

export default function FinancialChart({ years, unit, printing }) {
  const [all, setAll] = useState(false);
  const data = all || printing ? years : years.slice(-RECENT);
  const gaps = data.filter((y) => y.status === 'missing');
  const suspects = data.filter((y) => y.status === 'suspect');
  // Round axis steps, with only as much room below zero as the losses need.
  const values = data.flatMap((y) => [y.revenue ?? 0, y.profit ?? 0]);
  const max = Math.max(...values, 1);
  const step = [1, 2, 2.5, 5, 10].map((m) => m * 10 ** Math.floor(Math.log10(max / 4))).find((s) => s >= max / 4);
  const top = step * Math.ceil(max / step);
  const min = Math.min(...values);
  const bottom = min < 0 ? Math.min(min * 1.3, -top * 0.04) : 0;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const fill = (y, base, pattern) => (y.status === 'suspect' ? `url(#${pattern})` : base);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm print:hidden">
        {[['Revenue', REVENUE], ['Profit', PROFIT], ['Loss', LOSS]].map(([name, color]) => (
          <span key={name} className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: color }} />{name}</span>
        ))}
        {suspects.length > 0 && <span className="text-slate-600">Striped: doubtful unit</span>}
        {years.length > RECENT && !printing && (
          <button type="button" onClick={() => setAll(!all)} className="min-h-10 font-semibold text-indigo-700">
            {all ? `Show last ${RECENT} years` : `Show all ${years.length} years`}
          </button>
        )}
      </div>
      <div className="mt-3 overflow-x-auto print:hidden">
        <div style={{ minWidth: all ? data.length * 32 : undefined }}>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={data} margin={{ top: 12, right: 4, left: 0 }} barGap={1} barCategoryGap="18%">
              <defs><Hatch id="h-rev" color={REVENUE} /><Hatch id="h-pro" color={PROFIT} /></defs>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="fy" tickFormatter={(f) => `’${f.slice(-2)}`} tick={{ fontSize: 11 }} interval="preserveStartEnd" tickLine={false} />
              <YAxis domain={[bottom, top]} ticks={ticks} tickFormatter={(v) => money(v, unit).replace('₹', '')} tick={{ fontSize: 11 }} width={58} axisLine={false} tickLine={false} />
              {gaps.map((g) => <ReferenceArea key={g.fy} x1={g.fy} x2={g.fy} fill="#e2e8f0" fillOpacity={0.6}
                label={{ value: 'No accounts', angle: -90, fontSize: 11, fill: '#334155' }} />)}
              <Tooltip content={<Details unit={unit} />} cursor={{ fill: '#6366f1', fillOpacity: 0.08 }} />
              <ReferenceLine y={0} stroke="#64748b" />
              <Bar dataKey="revenue" isAnimationActive={false} radius={[3, 3, 0, 0]}>
                {data.map((d) => <Cell key={d.fy} fill={fill(d, REVENUE, 'h-rev')} stroke={d.status === 'suspect' ? REVENUE : 'none'} />)}
              </Bar>
              <Bar dataKey="profit" isAnimationActive={false}>
                {data.map((d) => <Cell key={d.fy} fill={fill(d, d.profit < 0 ? LOSS : PROFIT, 'h-pro')} stroke={d.status === 'suspect' ? PROFIT : 'none'} />)}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      {/* On paper a table is clearer than a chart, and it cannot be mis-sized. */}
      <table className="mt-3 hidden w-full text-sm tabular-nums print:table">
        <thead><tr className="text-left">{['Year', 'Revenue', 'Profit', 'Net margin', 'Filing'].map((h) => <th key={h} className="py-1 pr-3">{h}</th>)}</tr></thead>
        <tbody>
          {data.map((y) => (
            <tr key={y.fy} className="break-inside-avoid border-t border-slate-200">
              <td className="py-1 pr-3">FY {y.fy}{y.status === 'suspect' && (y.estimated ? ' (estimate)' : ' (unit doubtful)')}</td>
              {y.status === 'missing' ? <td colSpan={4}>Accounts missing</td> : (
                <><td className="pr-3">{money(y.revenue, unit)}</td><td className="pr-3">{money(y.profit, unit)}</td><td className="pr-3">{percent(margin(y))}</td><td>{y.id}</td></>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-slate-600 print:hidden">
        Years are labelled by the year they end. {gaps.length === 1 ? `FY ${gaps[0].fy} accounts missing.` : gaps.length > 1 ? `${gaps.length} years of accounts are missing.` : ''}
        {' '}Tap or hover a bar for details.
      </p>
    </>
  );
}
