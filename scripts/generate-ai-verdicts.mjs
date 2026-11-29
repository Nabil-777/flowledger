/**
 * Grounded AI Comparison Verdict Synthesizer (Gemini API Free Tier)
 * Picks up to MAX_BATCH_PER_RUN featured comparison pairs that do not yet have
 * an editorial override in data/comparisons.json, feeds ONLY verified structured facts
 * from data/tools.json, validates the response, and writes clean overrides.
 *
 * Requires env: GEMINI_API_KEY (free key from Google AI Studio).
 * Gracefully skips if GEMINI_API_KEY is unset so CI never breaks without a key.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const ROOT = path.resolve(import.meta.dirname, '..');
const TOOLS_PATH = path.join(ROOT, 'data/tools.json');
const COMPARISONS_PATH = path.join(ROOT, 'data/comparisons.json');

const MAX_BATCH_PER_RUN = Number(process.env.AI_BATCH_LIMIT || 3);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
const REQUEST_TIMEOUT_MS = 25_000;
const today = new Date().toISOString().slice(0, 10);

const VerdictResponseSchema = z.object({
  headline: z.string().min(20).max(160),
  summary: z.string().min(80).max(480),
  chooseAWhen: z.array(z.string().min(15)).min(2).max(3),
  chooseBWhen: z.array(z.string().min(15)).min(2).max(3),
  migrationNote: z.string().min(40).max(320),
});

async function synthesizeVerdict(apiKey, toolA, toolB) {
  const prompt = `You are a technical SaaS pricing analyst writing an objective comparison between ${toolA.name} and ${toolB.name}.
Use ONLY the verified JSON facts below. Do NOT invent unverified prices, features, or connector counts.
Write concisely, directly, and factually with zero marketing hype or filler.

Tool A (${toolA.name}):
${JSON.stringify({
  tagline: toolA.tagline,
  billingUnit: toolA.billing.unitLabel,
  unitExplanation: toolA.billing.unitExplanation,
  freeTier: toolA.freeTierSummary,
  selfHostable: toolA.selfHostable,
  license: toolA.licenseType,
  integrations: toolA.integrationsCount,
  tiers: toolA.billing.tiers.slice(0, 4),
  pros: toolA.pros,
  cons: toolA.cons,
  hiddenCatch: toolA.hiddenCatch,
}, null, 2)}

Tool B (${toolB.name}):
${JSON.stringify({
  tagline: toolB.tagline,
  billingUnit: toolB.billing.unitLabel,
  unitExplanation: toolB.billing.unitExplanation,
  freeTier: toolB.freeTierSummary,
  selfHostable: toolB.selfHostable,
  license: toolB.licenseType,
  integrations: toolB.integrationsCount,
  tiers: toolB.billing.tiers.slice(0, 4),
  pros: toolB.pros,
  cons: toolB.cons,
  hiddenCatch: toolB.hiddenCatch,
}, null, 2)}

Return strictly valid JSON matching this schema:
{
  "headline": "One sharp verdict sentence comparing pricing & best fit (max 140 chars)",
  "summary": "2-3 concrete sentences comparing billing mechanics and real-world trade-offs",
  "chooseAWhen": ["2 or 3 crisp bullets for choosing ${toolA.name}"],
  "chooseBWhen": ["2 or 3 crisp bullets for choosing ${toolB.name}"],
  "migrationNote": "1-2 practical tips or billing traps when switching between the two"
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  let res;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 503 && attempt === 1) {
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    break;
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini API ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }

  const parsed = JSON.parse(rawText);
  return VerdictResponseSchema.parse(parsed);
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log(
      '[sync:ai] GEMINI_API_KEY not set — skipping AI verdict synthesis (formula-generated verdicts remain active).'
    );
    return;
  }

  const toolsFile = JSON.parse(await fs.readFile(TOOLS_PATH, 'utf8'));
  const comparisonsFile = JSON.parse(await fs.readFile(COMPARISONS_PATH, 'utf8'));
  const toolMap = new Map(toolsFile.tools.map((t) => [t.slug, t]));

  const pendingPairs = comparisonsFile.featuredPairs.filter(([a, b]) => {
    const slug = `${a}-vs-${b}`;
    const reverse = `${b}-vs-${a}`;
    return !comparisonsFile.overrides[slug] && !comparisonsFile.overrides[reverse];
  });

  const batch = pendingPairs.slice(0, MAX_BATCH_PER_RUN);
  if (batch.length === 0) {
    console.log('[sync:ai] All featured comparison pairs already have editorial verdicts.');
    return;
  }

  let created = 0;
  for (const [slugA, slugB] of batch) {
    const toolA = toolMap.get(slugA);
    const toolB = toolMap.get(slugB);
    if (!toolA || !toolB) continue;

    const slug = `${slugA}-vs-${slugB}`;
    try {
      const verdict = await synthesizeVerdict(apiKey, toolA, toolB);
      comparisonsFile.overrides[slug] = {
        slug,
        toolA: slugA,
        toolB: slugB,
        ...verdict,
        updatedAt: today,
        source: 'ai-synthesized',
      };
      created++;
      console.log(`[sync:ai] Synthesized grounded verdict for ${slug}`);
    } catch (err) {
      console.warn(`[sync:ai] Failed on ${slug}: ${err.message}`);
    }
  }

  if (created > 0) {
    comparisonsFile.updatedAt = today;
    await fs.writeFile(
      COMPARISONS_PATH,
      JSON.stringify(comparisonsFile, null, 2) + '\n',
      'utf8'
    );
  }

  console.log(
    `[sync:ai] Done — added ${created} new verdicts (${pendingPairs.length - created} remaining in queue).`
  );
}

main().catch((err) => {
  console.error('[sync:ai] Error:', err);
  process.exit(1);
});
