# Company Story

Turns a company's raw filings into a brief that a business owner can read in a minute, with the filing behind each event.
The bundled company, Tarangini Packaging Private Limited, and all its figures are made up.

**Live demo:** _add the Vercel URL here_

## Folder structure

    api/story.js          Vercel Function: GET the bundled story, POST custom JSON
    backend/
      data/filings.json   raw filings
      lib/                validation, parsing, anomaly checks
      tests/
    frontend/
      index.html, vite.config.js
      src/components/     UI
      src/lib/            API client, formatting, story text
      tests/
    vercel.json           build settings for Vercel

`api/` sits at the top level because Vercel only looks for functions there.

## Data flow

    backend:   Raw JSON -> validateInput.js -> parseFilings.js
    api:       GET / POST /api/story
    frontend:  api.js -> buildTimeline.js, buildSummary.js -> React UI

## Features

- 1-minute story, latest revenue and profit, net margin, year-on-year growth and CAGR
- Revenue and profit chart, with the missing year left empty
- Year-by-year timeline with a source filing badge on each event
- Audit trail of every data issue and how it was handled
- Lakhs/Crores switch, and Adjusted/Raw for the doubtful year
- Print Brief (also works with Ctrl/Cmd+P; choose "Save as PDF")
- Test custom JSON: empty, malformed and 500+ filing presets

## Run locally

Needs Node 22.

    npm install
    npm run dev        # http://localhost:5173, frontend and API together

## Test

    npm test

## Deploy to Vercel

Push to GitHub, then import the repository at vercel.com/new. Leave the Root Directory as the
repository root; `vercel.json` supplies the rest. Or from this folder:

    npx vercel         # preview
    npx vercel --prod  # production

## Judgement calls

- FY 2023-24 opens as "Adjusted" and is labelled an estimate. "Raw" shows it as filed.
- No year-on-year percentage is shown against a doubtful or missing figure.
- The loan is "status unclear": neither repaid nor outstanding.
- Missing years are never estimated.

## Limits

The data has no balance sheet, supplier dues, shareholding split, source documents or page numbers,
so this page makes no claim about debt, payment behaviour, ownership or value.
