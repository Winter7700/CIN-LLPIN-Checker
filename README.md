# CIN & LLPIN Checker

A responsive, browser-based format checker for Indian corporate identifiers. Built with React, Vite, JavaScript and Tailwind CSS for the FileSure AI Builder Internship assignment.

## Run on Windows

Install Node.js 20.19+ or 22.12+ and open this folder in VS Code. In the PowerShell terminal run

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. Paste one identifier per line, then select **Validate identifiers**. **Load example** fills the input with synthetic examples. Ctrl+Enter also validates.

```powershell
npm test
npm run build
npm run preview
```

## Deploy to Vercel

Live on : https://cin-llpin-checker-ochre.vercel.app

Push this folder to a GitHub repository. In Vercel, import the repository and select the project directory if it is nested. Choose the Vite preset, build command `npm run build` and output directory `dist`. No environment variables or backend are required. The app runs entirely in the browser.

To publish a new repository using the GitHub CLI after installing and signing in to `gh`, run these commands from this folder

```powershell
git init
git add .
git commit -m "Build CIN and LLPIN checker"
gh repo create filesure-cin-checker --public --source . --remote origin --push
```

## What the checks mean

**Valid format** means the identifier matches the implemented rules. It does not establish that the entity exists, is active, or has the current attributes shown. Check the [MCA master data services](https://www.mca.gov.in/) for official records. The tool does not call MCA or use a private registry.

A CIN has 21 characters in the order `L/U + 5 digits + 2 letters + 4 digits + 3 letters + 6 digits`. The fields indicate listing, industry, state, year, company category and registration sequence. The state and category must appear in the supported tables. Historical state aliases are accepted and labeled. The year must be at least 1850 and no later than the current local year. The lower bound is a conservative plausibility policy based on the first Indian joint-stock companies legislation, not an MCA-issued universal cutoff. An all-zero registration sequence is rejected as a placeholder. Industry digits are checked for shape only, not against a complete NIC edition.

An LLPIN has three letters, an ASCII hyphen and four digits, such as `AAA-1234`. An all-zero sequence is rejected as a placeholder. An LLPIN does not encode state, year, listing or company category, so those fields are unavailable. For invalid inputs, details are withheld and the error explains the detected problems. Ambiguous short inputs are classified using their visible structure.

Input is trimmed and ASCII letters are uppercased. Blank lines are ignored. Duplicates are grouped case-insensitively, with occurrence counts. Summary totals count unique identifiers. For invalid identifiers, the entity column reflects the likely identifier family when recognizable. Copy and CSV export include all results regardless of the current filter. CSV fields are escaped and formula-like values are prefixed to reduce spreadsheet injection risk.

## Architecture

- `src/lib/validation.js` contains pure validation, decoding and batch grouping functions.
- `src/validation.worker.js` runs batch validation off the UI thread.
- `src/lib/export.js` handles tabular export and spreadsheet-safe cells.
- `src/main.jsx` provides the input, guide, summary, filters and paginated results.
- `src/styles.css` imports Tailwind and defines responsive component styles.
- `tests/validation.test.js` covers valid and malformed inputs, historical codes, normalization, year boundaries, duplicates, CSV safety and a 50,000-row batch.

- `.github/workflows/ci.yml` runs tests and a production build on pushes and pull requests.

The worker keeps validation off the main thread and pagination limits rendered rows. Very large inputs and exports still depend on browser memory. All identifiers remain in the browser. No registry request is made.

## Research and rule references

- [MCA corporate data dictionary](https://www.mcacdm.nic.in/docs/metadata.pdf) — CIN field positions.
- [MCA monthly information bulletin, state abbreviations](https://www.mca.gov.in/bin/dms/getdocument?mds=txTYdsRdDC%252BtNEfohyF1SQ%253D%253D&type=open) — current state codes.
- [Delhi government ASI instruction manual](https://delhiplanning.delhi.gov.in/sites/default/files/Planning/asi_instruction_manual_2015-16.pdf) — historical company ownership codes.
- [Ujjivan Small Finance Bank CIN guide](https://www.ujjivansfb.bank.in/banking-blogs/banking-services/cin-number-format-decode-example) — OPC and CIN field examples.
- [MCA list of LLPs](https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2010.pdf) — examples of LLPIN structure.
- [MCA Form 3 LLP guidance](https://www.mca.gov.in/content/mca/global/en/help-faq/faqs/e-filing2/revised-filing-steps-faqs-of-form-3-llp.html) — LLPIN examples.

The state and type tables are maintained in one place. Legacy aliases support older records. New or uncommon codes may require updating the tables after checking an authoritative source.
