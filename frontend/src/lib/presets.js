/** The three one-click inputs for the edge-case tester. */
const empty = () => '{}';

const malformed = () => JSON.stringify({
  company: 'Broken Data Private Limited',
  filings: [
    { id: 'X1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 'twelve', profit: null },
    { id: '', form: 'Accounts', filed: '31/02/2023', financial_year: '2023', unit: 'dollars', revenue: 10, profit: 1 },
  ],
}, null, 2);

function veryLong() {
  const company = `${'Shree Venkateswara Integrated Sustainable Packaging and Logistics Solutions '.repeat(3)}Private Limited`;
  const filings = [{ id: 'L0', form: 'Incorporation', filed: '1960-05-01', directors: ['Venkatanarasimharajuvaripeta'.repeat(3)], capital_inr: 100000 }];
  for (let start = 1960; start <= 2024; start++) {
    const fy = `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
    const revenue = 50 + (start - 1960) * 40;
    filings.push({ id: `A${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: fy, unit: 'lakhs', revenue, profit: start % 7 === 0 ? -5 : revenue / 10 });
    filings.push({ id: `R${start}`, form: 'Annual return', filed: `${start + 1}-11-28`, financial_year: fy, shareholders: 2 + (start % 9) });
    for (let k = 0; k < 6; k++) {
      filings.push({ id: `D${start}-${k}`, form: 'Director joined', filed: `${start}-0${k + 4}-15`, name: `Director ${start}-${k} Lakshminarasimha Subrahmanyeswara Venkata Ramanathan` });
    }
  }
  return JSON.stringify({ company, filings }, null, 1);
}

export const PRESETS = [
  ['Empty input', empty],
  ['Malformed input', malformed],
  ['Very long input (500+)', veryLong],
];
