# FlowLedger — Workflow Automation & AI Agent Pricing Ledger

[![Live Demo](https://img.shields.io/badge/Live%20Demo-flowledger.vercel.app-00BABC?style=flat&logo=vercel&logoColor=white)](https://flowledger.vercel.app)
[![Weekly Sync CI](https://github.com/Nabil-777/flowledger/actions/workflows/weekly-sync.yml/badge.svg)](https://github.com/Nabil-777/flowledger/actions/workflows/weekly-sync.yml)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-00BABC.svg)](LICENSE)

Interactive **workflow automation & AI agent cost calculator** and **programmatic comparison engine** (live as **SaaSBurn** at [flowledger.vercel.app](https://flowledger.vercel.app)). Built with **Astro**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Zod** validation to compare real monthly platform invoices alongside OpenAI, Claude, Gemini, and DeepSeek API token bills across **12 automation platforms** using exact vendor billing math.

![FlowLedger Interactive Cost Calculator](docs/screenshots/hero.png)

---

## Architecture & Automated Data Pipeline

```mermaid
flowchart LR
    Cron["GitHub Actions Cron\n(weekly-sync.yml)"] --> GH["sync:github\n(Stars, Forks & Releases)"]
    Cron --> Drift["sync:pricing\n(SHA-256 Vendor Drift Check)"]
    Cron --> AI["sync:ai\n(Grounded Comparison Verdicts)"]
    GH & Drift & AI --> Data[("data/tools.json\nSingle Source of Truth")]
    Data --> Val["Zod Schema Validation\n& Unit Tests (tsx --test)"]
    Val --> Astro["Astro Static Build\n(~60 Programmatic Pages + JSON-LD)"]
    Astro --> Vercel["Vercel Edge CDN\n(flowledger.vercel.app)"]
```

---

## Key Engineering Features

- **Exact Multi-Model Billing Engine (`data/tools.json`):** Models 12 workflow & AI platforms (Zapier, Make, n8n Cloud, n8n Self-Hosted, Activepieces, Latenode, Pabbly Connect, Gumloop, Pipedream, Lindy, Dify, Windmill) across 7 distinct billing units (`per_action_task`, `per_module_credit`, `per_workflow_execution`, `per_cpu_second`, `self_hosted_vps`, `per_compute_credit`, `per_ai_credit`).
- **Interactive React 19 Ledger + Shareable Scenarios:** Adjust monthly workflow volume, step depth, billing cycle, self-hosted ops overhead, and LLM token spend with proportional savings bars, expandable invoice math, and URL-encoded scenario sharing.
- **Programmatic Architecture (~60 Static Routes + i18n):**
  - `/` — Interactive 12-platform Cost Ledger & ROI estimator (EN / FR / DE / ES / AR)
  - `/tools/[slug]` — Platform billing breakdowns, hidden pricing catches, capabilities & GitHub telemetry
  - `/compare/[a]-vs-[b]` — 30 head-to-head duel pages with 2-tool calculators & `FAQPage` JSON-LD
  - `/alternatives/[slug]` — Ranked cost-saving alternatives per platform
  - `/updates` — Automated GitHub release & vendor pricing drift radar
  - `/methodology` — Transparent billing formulas & calculation assumptions
- **Zero-Cost Automated Freshness Pipeline:** Weekly GitHub Actions workflow syncs live GitHub telemetry, hashes vendor pricing pages for drift detection, validates everything against strict Zod schemas, and runs automated tests before committing updates.

---

## Local Development

```bash
# Install dependencies
npm install

# Start Astro dev server
npm run dev
```

### Data Sync, Validation & Testing

```bash
# Run automated telemetry & pricing checks
npm run sync:github
npm run sync:pricing

# Validate Zod schemas, run tests, and build static site
npm run validate
npm test
npm run build
```

---

## License

MIT © [Nabil Baghoughi](https://github.com/Nabil-777)
