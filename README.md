# FlowLedger — Workflow Automation & AI Agent Pricing Ledger

Programmatic SEO comparison engine + live interactive billing-unit calculator built with **Astro, React, and Tailwind CSS** on a **$0/month free-tier stack**.

## Architecture

- **Single source of truth (`data/tools.json`):** Models 12 workflow & AI agent platforms (Zapier, Make, n8n Cloud, n8n Self-Hosted, Activepieces, Latenode, Pabbly Connect, Gumloop, Pipedream, Lindy, Dify, Windmill) with exact billing units (`per_action_task`, `per_module_credit`, `per_workflow_execution`, `per_cpu_second`, `self_hosted_vps`, `per_compute_credit`, `per_ai_credit`).
- **Programmatic SEO pages (~60 static routes):**
  - `/` — Interactive 12-platform Cost Ledger with live proportional cost bars & expandable math breakdowns
  - `/tools/[slug]` — Individual pricing breakdowns, hidden catches, capabilities & GitHub telemetry
  - `/compare/[a]-vs-[b]` — 30 high-intent head-to-head pages with interactive 2-tool duel calculators & `FAQPage` JSON-LD
  - `/alternatives/[slug]` — Dynamic "Best [Tool] Alternatives" pages ranked by real monthly cost savings
  - `/updates` — Automated GitHub release & vendor pricing drift feed
  - `/methodology` — Transparent calculation formulas & FTC affiliate disclosure
- **Automated weekly content pipeline (`.github/workflows/weekly-sync.yml`):**
  1. `npm run sync:github` — Fetches live GitHub stars, forks, and latest releases via public REST API ($0).
  2. `npm run sync:pricing` — Monitors official vendor pricing pages for text/price drift via SHA-256 hashing ($0).
  3. `npm run sync:ai` — Optionally uses a free-tier `GEMINI_API_KEY` to synthesize grounded comparison verdicts for new matchups (max 3/week).
  4. `npm run validate && npm test` — Blocks bad automated runs before commit/deploy.

## Local Development

```bash
npm install
npm run dev
```

## Run Automation Pipeline Manually

```bash
npm run sync:github
npm run sync:pricing
# Optional: GEMINI_API_KEY=your_key npm run sync:ai
npm run validate
npm test
npm run build
```

## Launch Checklist ($10 Domain + $0/mo Hosting)

1. **Customize Brand & Affiliate Links:**
   - Edit `src/config/site.ts` (update `name`, `url`, and `selfHostPartner.url` with your Hostinger/Railway/DigitalOcean affiliate link).
   - Update `affiliateUrl` inside `data/tools.json` once approved for recurring partner programs:
     - **Make:** PartnerStack (20% recurring)
     - **n8n Cloud:** n8n Affiliate Program (30% recurring)
     - **Latenode:** FirstPromoter (25–30% recurring)
     - **Pabbly Connect:** Pabbly Affiliates (30% recurring)
     - **Lindy:** Lindy Affiliate Program (20% recurring)
     - **VPS Hosting (for n8n/Activepieces/Dify/Windmill self-hosting):** Hostinger / DigitalOcean / Railway
   - Update `site` in `astro.config.mjs` and `Sitemap:` in `public/robots.txt` to your custom domain.
2. **Deploy for $0:**
   - Push to GitHub and connect the repo to **Cloudflare Pages** or **Vercel** (build command: `npm run build`, output directory: `dist`).
   - Add `GEMINI_API_KEY` (free from Google AI Studio) to GitHub Repo → Settings → Secrets → Actions to activate weekly AI verdict synthesis.
3. **Submit & Distribute:**
   - Verify your domain in **Google Search Console** and submit `https://yourdomain.com/sitemap-index.xml`.
   - Share your interactive calculator (`Zapier vs Make vs n8n exact math`) organically in r/n8n, r/automation, r/SaaS, and X to earn initial links and traffic.
