# TrustLayer

TrustLayer is a frontend-only, evidence-first invoice review copilot prototype for the AntBox Product Intern assignment. Reviewers can inspect synthetic scenarios, correct extracted values, resolve evidence-backed exceptions, set a human approval threshold, make reasoned decisions and inspect the resulting local audit history.

## Technology

- React + TypeScript + Vite
- React Router
- Lucide icons
- Browser local storage for invoices, settings and audit events; IndexedDB for uploaded PDF/image documents
- Deterministic validation rules; uploaded documents are **not** processed by OCR or a real AI service
- No external backend, authentication or payment integration

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Node.js 22.12 or newer is required.

## Build and preview

```bash
npm run build
npm test
npm run lint
npm run preview
```

The build creates the static site in `dist/`.

## Guided tour

Open the landing page and select **Try Demo** or **Get Started**. The eight-step tour can be navigated, skipped, closed or replayed. It previews synthetic data without writing tour activity into the audit log.

## Demo data

Open **Test Data** to download the sample JSON, export the current browser state, import a schema-validated JSON export, or reset synthetic demo records after confirmation. Reset preserves user-uploaded invoice records and their audit events. Uploaded source files remain in browser-local IndexedDB and are not embedded in JSON exports.

The settings page changes the reviewer display name, default currency and approval threshold. Invoices in another currency are flagged; the prototype does not apply exchange rates. Seeded sample records are synthetic, and the audit log starts empty so it does not claim that demo actions already occurred.

## Deploy to Vercel

### Git-based deployment

1. Import `adityash8997/trustsaathi` in the Vercel dashboard.
2. Select **Vite** as the framework preset if it is not detected automatically.
3. Keep the project root at the repository root.
4. The checked-in `vercel.json` selects Node.js 22.12+, runs `npm ci` and `npm run build`, publishes `dist`, and rewrites client-side routes to the app entry point.
5. Deploy. Direct navigation and refreshes on routes such as `/invoices` and `/review/INV-1001` are supported.

### Vercel CLI

```bash
npx vercel
npx vercel --prod
```

The first command links the local project to a Vercel project; the second deploys the production build. No secrets or environment variables are required.

No login, environment variables, serverless functions or database are required.

## Prototype limitations

- Uploaded documents use a deterministic manual-review fallback; this prototype does not run OCR.
- Browser storage is device-local and is not a production database. Clearing browser storage removes local records and uploaded files.
- There is no authentication, role enforcement, server-side persistence or immutable/central audit infrastructure.
- Approval is only for a next workflow stage. No payment or external financial action can be performed.
- GST fields are illustrative and do not represent a compliance validation.
