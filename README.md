# TrustLayer

TrustLayer is a frontend-only, evidence-first invoice review copilot prototype for the AntBox Product Intern assignment. It demonstrates invoice extraction, evidence-linked review, exception handling, human approvals and an append-only local audit history.

## Technology

- React + TypeScript + Vite
- React Router
- Lucide icons
- Browser local storage for synthetic invoices and audit events
- Deterministic mock extraction; no external AI service or backend

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Build and preview

```bash
npm run build
npm run preview
```

The build creates the static site in `dist/`.

## Guided tour

Open the landing page and select **Try Demo** or **Get Started**. The eight-step tour can be navigated, skipped, closed or replayed. It previews synthetic data without writing tour activity into the audit log.

## Demo data

Open **Test Data** to download the original seed JSON, export the current browser state, import a schema-validated JSON export, or reset the local dataset after confirmation. All records are synthetic.

## Deploy to Vercel

1. Import this repository in Vercel.
2. Select **Vite** (or let Vercel detect the project).
3. Keep the build command as `npm run build`.
4. Keep the output directory as `dist`.
5. Deploy. `vercel.json` supplies the SPA fallback for nested routes.

No login, environment variables, serverless functions or database are required.

## Prototype limitations

- Uploaded documents use a deterministic manual-review fallback; this prototype does not run OCR.
- Local storage is browser/device-local and is not a production database.
- Approval is only for a next workflow stage. No payment or external financial action can be performed.
- GST fields are illustrative and do not represent a compliance validation.
