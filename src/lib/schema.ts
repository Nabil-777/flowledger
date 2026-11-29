import { z } from 'zod';

export const BillingModelSchema = z.enum([
  'per_action_task',
  'per_module_credit',
  'per_workflow_execution',
  'self_hosted_vps',
  'per_cpu_second',
  'per_compute_credit',
  'per_ai_credit',
]);

export const PricingTierSchema = z.object({
  name: z.string(),
  includedUnits: z.number().nonnegative(),
  monthlyPrice: z.number().nonnegative(),
  annualPrice: z.number().nonnegative(),
  maxSteps: z.number().int().positive().optional(),
  overagePer1k: z.number().nonnegative().optional(),
  overagePerUnit: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export const GitHubMetricsSchema = z.object({
  repo: z.string(),
  stars: z.number().int().nonnegative(),
  forks: z.number().int().nonnegative(),
  openIssues: z.number().int().nonnegative(),
  latestRelease: z.string().nullable(),
  latestReleaseDate: z.string().nullable(),
  license: z.string().nullable(),
  syncedAt: z.string(),
});

export const ToolSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  shortName: z.string(),
  tagline: z.string(),
  category: z.enum(['classic-saas', 'open-source', 'developer', 'ai-native']),
  website: z.string().url(),
  pricingUrl: z.string().url(),
  affiliateUrl: z.string().url(),
  affiliateCta: z.string(),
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
    model: BillingModelSchema,
    unitLabel: z.string(),
    unitExplanation: z.string(),
    pricingVerifiedAt: z.string(),
    aiMultiplier: z.number().positive().default(1),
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
  github: GitHubMetricsSchema.nullable(),
});

export const ToolsFileSchema = z.object({
  updatedAt: z.string(),
  tools: z.array(ToolSchema).min(2),
});

export const ComparisonOverrideSchema = z.object({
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
});

export const ComparisonsFileSchema = z.object({
  updatedAt: z.string(),
  featuredPairs: z.array(z.tuple([z.string(), z.string()])),
  overrides: z.record(z.string(), ComparisonOverrideSchema),
});

export const EcosystemUpdateSchema = z.object({
  id: z.string(),
  date: z.string(),
  toolSlug: z.string(),
  toolName: z.string(),
  type: z.enum(['release', 'pricing-watch', 'ecosystem']),
  title: z.string(),
  summary: z.string(),
  url: z.string().url(),
});

export const UpdatesFileSchema = z.object({
  updatedAt: z.string(),
  updates: z.array(EcosystemUpdateSchema),
});

export type Tool = z.infer<typeof ToolSchema>;
export type PricingTier = z.infer<typeof PricingTierSchema>;
export type ComparisonOverride = z.infer<typeof ComparisonOverrideSchema>;
export type EcosystemUpdate = z.infer<typeof EcosystemUpdateSchema>;
