# SaaSBurn Launch, Affiliate & Traffic Playbook

Everything you need to go from local build to live US revenue on a **$10 domain + $0/month hosting stack**.

---

## Phase 1: Custom Domain & $0 Deploy (Day 1 — 20 minutes)

1. **Buy a domain (~$10/yr):**
   - Best registrars: **Cloudflare Registrar** (at-cost pricing, ~$10.44 for `.com`) or **Porkbun**.
   - Naming ideas: `flowledger.dev`, `runledger.com`, `taskcost.io`, `workflowtally.com`, `flowbill.io`.
2. **Update domain in 3 files:**
   - `src/config/site.ts` -> update `name`, `url`, `email`, `twitterHandle`
   - `astro.config.mjs` -> update `site`
   - `public/robots.txt` -> update `Sitemap:` URL
3. **Push to GitHub & deploy free:**
   - Create a GitHub repository and push this folder (`git remote add origin ... && git push -u origin main`).
   - Connect the repo to **Cloudflare Pages** (recommended — unlimited free bandwidth) or **Vercel Hobby**:
     - Build command: `npm run build`
     - Output directory: `dist`
   - Attach your custom domain.
4. **Turn on automated weekly syncing ($0):**
   - Get a free Gemini API key at https://aistudio.google.com/apikey
   - In GitHub Repo -> **Settings -> Secrets and variables -> Actions**, add `GEMINI_API_KEY`.
   - Every Monday at 08:00 UTC, `.github/workflows/weekly-sync.yml` automatically updates GitHub stars/releases, checks vendor pricing drift, synthesizes up to 3 new grounded comparison verdicts, validates everything, and triggers a fresh deploy.
5. **Turn on free analytics & price alerts:**
   - Create a free **Cloudflare Web Analytics** site and paste the token into `SITE.analytics.cloudflareBeaconToken` in `src/config/site.ts`.
   - Create a free **Buttondown** or **Formspree** endpoint and paste the URL into `SITE.alerts.formActionUrl` in `src/config/site.ts`.
6. **Submit to Search Engines:**
   - Verify your domain in **Google Search Console** & **Bing Webmaster Tools**, then submit `https://www.saasburn.com/sitemap-index.xml`.

---

## Phase 2: Recurring Affiliate Program Applications (Week 1)

Apply **only after** your custom domain is live and indexed/accessible. When networks ask *"How will you promote us?"*, paste a tailored version of:

> *"I run SaaSBurn (https://www.saasburn.com), an independent workflow automation pricing calculator and programmatic comparison site for US founders, agencies, and technical ops teams. Visitors enter their monthly runs and step counts to compare exact costs across Zapier, Make, n8n, Activepieces, Latenode, and other platforms, then click through to start free trials on the most cost-effective platform for their workload."*

### Priority Programs to Apply For

| Platform | Network / Signup | Commission | Target Placement |
| :--- | :--- | :--- | :--- |
| **Make** | PartnerStack (`make.com/en/partners/affiliate`) | ~20% recurring (24 mo) | `data/tools.json` (`make`) |
| **n8n Cloud** | n8n Affiliate Program (`n8n.io/affiliates`) | ~30% recurring | `data/tools.json` (`n8n-cloud`) |
| **Latenode** | FirstPromoter (`latenode.com/affiliate-program`) | 25%–30% recurring | `data/tools.json` (`latenode`) |
| **Pabbly Connect** | Pabbly Affiliates (`pabbly.com/affiliate`) | ~30% recurring | `data/tools.json` (`pabbly-connect`) |
| **Lindy** | Lindy Affiliate Program (`lindy.ai`) | ~20% recurring | `data/tools.json` (`lindy`) |
| **Hostinger VPS / DigitalOcean / Railway** | Direct / Impact | $50+ CPA or 20%–30% recurring | `src/config/site.ts` (`selfHostPartner.url`) + self-hosted tools in `data/tools.json` |

---

## Phase 3: Ready-to-Post First Traffic Templates (Weeks 1–3)

*Rule #1: Never spam. Always share real transparent math and invite feedback on pricing edge cases—communities love fixing math inaccuracies and will link back to you.*

### 1. Hacker News (`Show HN`)
**Title:** `Show HN: I built a workflow automation cost calculator comparing billing units across 12 tools`

**Text:**
> Every workflow automation platform meters a completely different unit—Zapier bills per action task, Make bills per module credit (including triggers/routers), n8n bills per full execution regardless of step depth, and Latenode meters CPU seconds.
>
> I got tired of rebuilding spreadsheets every time a 10-step AI workflow blew past Zapier's task limits, so I built a static calculator that converts `(runs/month, steps/workflow, AI steps)` into each vendor's actual metering unit and shows the exact formula behind every estimate:
>
> https://www.saasburn.com/?runs=5000&steps=10&ai=1
>
> For example, 5,000 runs of a 10-step workflow burns 45,000 Zapier tasks (~$339/mo annual) vs 50,000 Make credits (~$53/mo) vs 5,000 n8n Cloud executions (~$55/mo) vs ~$6–$12/mo self-hosted on a VPS.
>
> Everything is static Astro + JSON backed by a weekly GitHub Actions sync for open-source releases (n8n, Activepieces, Dify, Windmill, Pipedream) and pricing-page drift detection. Happy to fix any tier edge cases or add platforms you use.

### 2. Reddit (`r/n8n`, `r/automation`, `r/SaaS`, `r/selfhosted`)
**Title:** `I mapped exact billing math across Zapier, Make, n8n, Activepieces, Latenode & 7 other platforms — here's how step depth explodes your bill`

**Body:**
> Most "Zapier vs Make vs n8n" articles just list the cheapest starter plan ($19 vs $9 vs $22) which is useless once you run real multi-step or AI workflows.
>
> Because every vendor charges on a different unit, the real monthly spread gets wild fast. On an **8,000 runs/mo × 6 steps** agency workflow (annual billing):
> - **Zapier:** 40,000 action tasks -> **~$339/mo**
> - **Make:** 48,000 module credits -> **~$53/mo**
> - **n8n Cloud:** 8,000 full executions -> **~$55/mo**
> - **n8n Self-Hosted:** flat 4 GB VPS -> **~$6/mo**
> - **Latenode:** ~11.8k CPU seconds (10k free) -> **~$0.22/mo**
>
> I turned the math into a free interactive calculator where you can slide your own runs/steps, toggle AI steps or open-source only, and click **"Inspect math"** on any row to audit the formula:
> https://www.saasburn.com/?runs=8000&steps=6
>
> If you spot any billing catch I missed (like Zapier's 2-step Free cap or Make's polling trigger credits), drop it in the comments and I'll add it to the methodology.

### 3. X / Twitter Thread (Attach a screenshot of `/compare/zapier-vs-make` or the Home ledger)
**Tweet 1:**
> Comparing Zapier, Make, and n8n by their "$9–$20/mo" entry price is a trap.
>
> Here is what ONE identical 10-step AI workflow running 5,000 times/month actually costs across 5 billing models:
>
> - Zapier (45k tasks): $339/mo
> - Make (50k credits): $53/mo
> - n8n Cloud (5k executions): $55/mo
> - n8n Self-Hosted (VPS): $6/mo
> - Latenode (CPU sec): ~$1/mo
>
> Why the 50x spread? Thread + free live calculator below.

**Tweet 2:**
> The secret is the metering unit:
> - Zapier counts every action step after the trigger
> - Make counts every module (triggers & iterators included)
> - n8n counts 1 full workflow run whether it has 3 nodes or 30
>
> Once you add AI loops or 8+ steps, per-task pricing explodes.

**Tweet 3:**
> I built a free, no-signup calculator covering 12 workflow & AI agent platforms (including Activepieces, Gumloop, Pipedream, Lindy, Dify, Windmill) with exact unit formulas + shareable links.
>
> Test your own runs & step count here: https://www.saasburn.com/?runs=5000&steps=10&ai=1

---

## Phase 4: Scaling With Your Optional $20 Budget (Month 2–3)

1. Open **Google Search Console -> Performance** after 30–45 days.
2. Identify queries getting impressions in positions 8–25 (e.g., `"n8n vs activepieces"`, `"cheapest zapier alternative for 50k tasks"`, `"gumloop pricing"`).
3. Spend **$5–$10 on DataForSEO API** (pay-as-you-go) to validate exact US search volumes for 50 long-tail comparison & workload pages.
4. Expand `data/tools.json` with high-demand platforms (*Kestra, Trigger.dev, Inngest, CrewAI, Langflow, Relevance AI, Albato*) and add programmatic workload pages (`/cost-for/10000-tasks`, `/cost-for/50000-tasks`).
