# MindGate

**Understand. Develop. Demonstrate.**

MindGate is a human assessment and development platform designed to make demonstrated thinking capabilities more understandable, developable, and demonstrable.

## Product scope

Stage One focuses on MindGate Personal: secure accounts, structured open-ended assessments, evidence-based AI observations, personal history, and development activities. Enterprise capabilities are accommodated in the architecture but are not part of the initial release.

MindGate is not an IQ test, personality label, wealth predictor, or definitive measure of a person's worth or future success. Reports must distinguish observed evidence from inference and communicate uncertainty.

## Technology

- Next.js App Router, React, TypeScript
- Tailwind CSS
- Supabase (Postgres and Auth)
- Server-side AI provider adapter (initial provider to be configured)
- Vercel deployment
- Vitest and Playwright for testing

## Local development

1. Install Node.js 20.9 or later.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and fill in values locally.
4. Start the development server: `npm run dev`
5. Open http://localhost:3000.

Never commit `.env.local`, service-role keys, AI provider keys, or other secrets.

## Engineering principles

- Preserve the existing Supabase project and reconcile its schema before applying changes.
- All schema changes must be versioned as migrations.
- Never expose privileged credentials in browser code.
- Enforce user ownership and tenant boundaries at the database layer.
- Keep assessment history immutable and version questions, rubrics, prompts, and frameworks.
- Evaluate answers independently before producing a combined report.
- Treat AI output as fallible and never present it as a validated scientific or employment prediction.

See `docs/architecture/overview.md` for the initial architecture and `docs/engineering/decisions.md` for approved decisions.
