import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const ROOT = path.resolve(import.meta.dirname, '..');

const PricingTierSchema = z.object({
  name: z.string().min(1),
  includedUnits: z.number().nonnegative(),
  monthlyPrice: z.number().nonnegative(),
  annualPrice: z.number().nonnegative(),
  maxSteps: z.number().int().positive().optional(),
  overagePer1k: z.number().nonnegative().optional(),
  overagePerUnit: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

const ToolSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  shortName: z.string().min(1),
  tagline: z.string().min(5),
  category: z.enum(['classic-saas', 'open-source', 'developer', 'ai-native']),
  website: z.string().url(),
  pricingUrl: z.string().url(),
  affiliateUrl: z.string().url(),
  affiliateCta: z.string().min(2),
  affiliateProgram: z.object({
    hasProgram: z.boolean(),
    commissionNote: z.string(),
    isPartnerLink: z.boolean(),
  }),
  openSource: z.boolean(),
  selfHostable: z.boolean(),
  licenseType: z.string(),
  integrationsCount: z.string(),
  hasFreePlan: z.boolean(),
  freeTierSummary: z.string(),
  aiCapabilities: z.object({
    nativeAgents: z.boolean(),
    byokLlm: z.boolean(),
    mcpSupport: z.boolean(),
    humanInTheLoop: z.boolean(),
    codeSteps: z.boolean(),
  }),
  billing: z.object({
    model: z.enum([
      'per_action_task',
      'per_module_credit',
      'per_workflow_execution',
      'self_hosted_vps',
      'per_cpu_second',
      'per_compute_credit',
      'per_ai_credit',
    ]),
    unitLabel: z.string(),
    unitExplanation: z.string(),
    pricingVerifiedAt: z.string(),
    aiMultiplier: z.number().positive(),
    cpuBaseSeconds: z.number().nonnegative().optional(),
    cpuSecondsPerStep: z.number().nonnegative().optional(),
    creditsPerStep: z.number().nonnegative().optional(),
    aiCreditsPerRun: z.number().nonnegative().optional(),
    orchestrationFeePct: z.number().nonnegative().optional(),
    tiers: z.array(PricingTierSchema).min(1),
  }),
  bestFor: z.array(z.string()).min(1),
  pros: z.array(z.string()).min(2),
  cons: z.array(z.string()).min(2),
  hiddenCatch: z.string(),
  github: z
    .object({
      repo: z.string(),
      stars: z.number().int().nonnegative(),
      forks: z.number().int().nonnegative(),
      openIssues: z.number().int().nonnegative(),
      latestRelease: z.string().nullable(),
      latestReleaseDate: z.string().nullable(),
      license: z.string().nullable(),
      syncedAt: z.string(),
    })
    .nullable(),
});

const ToolsFileSchema = z.object({
  updatedAt: z.string(),
  tools: z.array(ToolSchema).min(2),
});

const ComparisonsFileSchema = z.object({
  updatedAt: z.string(),
  featuredPairs: z.array(z.tuple([z.string(), z.string()])),
  overrides: z.record(
    z.string(),
    z.object({
      slug: z.string(),
      toolA: z.string(),
      toolB: z.string(),
      headline: z.string(),
      summary: z.string(),
      chooseAWhen: z.array(z.string()).min(2),
      chooseBWhen: z.array(z.string()).min(2),
      migrationNote: z.string(),
      updatedAt: z.string(),
      source: z.enum(['curated', 'ai-synthesized']),
    })
  ),
});

const UpdatesFileSchema = z.object({
  updatedAt: z.string(),
  updates: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      toolSlug: z.string(),
      toolName: z.string(),
      type: z.enum(['release', 'pricing-watch', 'ecosystem']),
      title: z.string(),
      summary: z.string(),
      url: z.string().url(),
    })
  ),
});

async function readJson(relPath) {
  const raw = await fs.readFile(path.join(ROOT, relPath), 'utf8');
  return JSON.parse(raw);
}

async function main() {
  const toolsData = ToolsFileSchema.parse(await readJson('data/tools.json'));
  const comparisonsData = ComparisonsFileSchema.parse(await readJson('data/comparisons.json'));
  const updatesData = UpdatesFileSchema.parse(await readJson('data/ecosystem-updates.json'));

  const slugs = new Set(toolsData.tools.map((t) => t.slug));
  if (slugs.size !== toolsData.tools.length) {
    throw new Error('Duplicate tool slug detected in data/tools.json');
  }

  for (const [a, b] of comparisonsData.featuredPairs) {
    if (!slugs.has(a) || !slugs.has(b)) {
      throw new Error(`Invalid featured comparison pair [${a}, ${b}] — missing slug in tools.json`);
    }
    if (a === b) {
      throw new Error(`Self-comparison detected for ${a}`);
    }
  }

  for (const [key, override] of Object.entries(comparisonsData.overrides)) {
    if (!slugs.has(override.toolA) || !slugs.has(override.toolB)) {
      throw new Error(`Override "${key}" references unknown tool slug`);
    }
  }

  for (const update of updatesData.updates) {
    if (!slugs.has(update.toolSlug)) {
      throw new Error(`Update "${update.id}" references unknown toolSlug "${update.toolSlug}"`);
    }
  }

  console.log(
    `[validate] OK — ${toolsData.tools.length} tools, ${comparisonsData.featuredPairs.length} comparisons, ${updatesData.updates.length} updates verified.`
  );
}

main().catch((err) => {
  console.error('[validate] FAILED:', err.message);
  process.exit(1);
});
