import type { Tool, ComparisonOverride } from './schema';
import {
  calculateToolCost,
  formatMoney,
  type CostEstimate,
  type WorkloadInput,
} from './pricing-engine';
import {
  getAllTools,
  getComparisonOverride,
  getFeaturedComparisonPairs,
  getToolBySlug,
} from './data';

export interface BenchmarkRow {
  label: string;
  input: WorkloadInput;
  costA: CostEstimate;
  costB: CostEstimate;
  winner: 'A' | 'B' | 'tie';
  monthlySavings: number;
  savingsPct: number;
}

export interface ComparisonRecord {
  slug: string;
  toolA: Tool;
  toolB: Tool;
  headline: string;
  summary: string;
  chooseAWhen: string[];
  chooseBWhen: string[];
  migrationNote: string;
  benchmarks: BenchmarkRow[];
  faqs: Array<{ question: string; answer: string }>;
  updatedAt: string;
  source: 'curated' | 'ai-synthesized' | 'formula-generated';
}

const STANDARD_BENCHMARKS: Array<{ label: string; input: WorkloadInput }> = [
  {
    label: 'Light (1,500 runs × 4 steps)',
    input: { runsPerMonth: 1500, stepsPerWorkflow: 4, hasAiSteps: false, billingCycle: 'annual' },
  },
  {
    label: 'Agency (8,000 runs × 6 steps)',
    input: { runsPerMonth: 8000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
  },
  {
    label: 'AI Agent (5,000 runs × 10 steps + AI)',
    input: { runsPerMonth: 5000, stepsPerWorkflow: 10, hasAiSteps: true, billingCycle: 'annual' },
  },
  {
    label: 'High Volume (40,000 runs × 7 steps)',
    input: { runsPerMonth: 40000, stepsPerWorkflow: 7, hasAiSteps: false, billingCycle: 'annual' },
  },
];

export function buildComparison(toolA: Tool, toolB: Tool): ComparisonRecord {
  const slug = `${toolA.slug}-vs-${toolB.slug}`;
  const reverseSlug = `${toolB.slug}-vs-${toolA.slug}`;
  const override: ComparisonOverride | undefined =
    getComparisonOverride(slug) ?? getComparisonOverride(reverseSlug);

  const benchmarks: BenchmarkRow[] = STANDARD_BENCHMARKS.map(({ label, input }) => {
    const costA = calculateToolCost(toolA, input);
    const costB = calculateToolCost(toolB, input);
    const diff = Math.abs(costA.monthlyCost - costB.monthlyCost);
    const maxCost = Math.max(costA.monthlyCost, costB.monthlyCost);
    const savingsPct = maxCost > 0 ? Math.round((diff / maxCost) * 100) : 0;
    const winner =
      costA.monthlyCost < costB.monthlyCost
        ? 'A'
        : costB.monthlyCost < costA.monthlyCost
          ? 'B'
          : 'tie';
    return {
      label,
      input,
      costA,
      costB,
      winner,
      monthlySavings: Math.round(diff * 100) / 100,
      savingsPct,
    };
  });

  const agencyRow = benchmarks[1];
  const cheaperAtAgency =
    agencyRow.winner === 'A' ? toolA : agencyRow.winner === 'B' ? toolB : null;
  const pricierAtAgency =
    agencyRow.winner === 'A' ? toolB : agencyRow.winner === 'B' ? toolA : null;

  const isReversedOverride = override && override.slug === reverseSlug;

  const headline =
    override && !isReversedOverride
      ? override.headline
      : cheaperAtAgency && pricierAtAgency
        ? `${cheaperAtAgency.name} saves ~${agencyRow.savingsPct}% over ${pricierAtAgency.name} on multi-step agency workloads`
        : `${toolA.name} vs ${toolB.name}: comparing ${toolA.billing.unitLabel.toLowerCase()} against ${toolB.billing.unitLabel.toLowerCase()}`;

  const summary =
    override && !isReversedOverride
      ? override.summary
      : `${toolA.name} meters usage by ${toolA.billing.unitLabel.toLowerCase()} while ${toolB.name} bills by ${toolB.billing.unitLabel.toLowerCase()}. At 8,000 six-step workflows per month (annual billing), ${toolA.name} estimates around ${formatMoney(agencyRow.costA.monthlyCost)}/mo versus ${formatMoney(agencyRow.costB.monthlyCost)}/mo on ${toolB.name}.`;

  const chooseAWhen =
    override && !isReversedOverride
      ? override.chooseAWhen
      : override && isReversedOverride
        ? override.chooseBWhen
        : [...toolA.bestFor, toolA.pros[0]];

  const chooseBWhen =
    override && !isReversedOverride
      ? override.chooseBWhen
      : override && isReversedOverride
        ? override.chooseAWhen
        : [...toolB.bestFor, toolB.pros[0]];

  const migrationNote =
    override?.migrationNote ??
    `Before switching between ${toolA.name} and ${toolB.name}, test one high-frequency workflow first. Watch for billing traps: ${toolA.name} — ${toolA.hiddenCatch} ${toolB.name} — ${toolB.hiddenCatch}`;

  const faqs = [
    {
      question: `Is ${toolA.name} or ${toolB.name} cheaper for multi-step workflows?`,
      answer: `On a 6-step workflow running 8,000 times per month (annual billing), ${toolA.name} costs roughly ${formatMoney(agencyRow.costA.monthlyCost)}/mo (${agencyRow.costA.tierName}) compared to ${formatMoney(agencyRow.costB.monthlyCost)}/mo (${agencyRow.costB.tierName}) on ${toolB.name}. Use the live calculator above to model your exact step count.`,
    },
    {
      question: `How do ${toolA.name} and ${toolB.name} differ in billing units?`,
      answer: `${toolA.name} charges per ${toolA.billing.unitLabel.toLowerCase()}: ${toolA.billing.unitExplanation} ${toolB.name} charges per ${toolB.billing.unitLabel.toLowerCase()}: ${toolB.billing.unitExplanation}`,
    },
    {
      question: `Can I self-host ${toolA.name} or ${toolB.name} to avoid monthly SaaS fees?`,
      answer:
        toolA.selfHostable && toolB.selfHostable
          ? `Yes, both ${toolA.name} (${toolA.licenseType}) and ${toolB.name} (${toolB.licenseType}) support self-hosting on your own Docker VPS.`
          : toolA.selfHostable
            ? `${toolA.name} can be self-hosted (${toolA.licenseType}), whereas ${toolB.name} is cloud-only.`
            : toolB.selfHostable
              ? `${toolB.name} can be self-hosted (${toolB.licenseType}), whereas ${toolA.name} is cloud-only.`
              : `Neither ${toolA.name} nor ${toolB.name} offers a self-hosted community edition; consider n8n Self-Hosted, Activepieces, or Windmill if you want flat VPS billing.`,
    },
  ];

  return {
    slug,
    toolA,
    toolB,
    headline,
    summary,
    chooseAWhen,
    chooseBWhen,
    migrationNote,
    benchmarks,
    faqs,
    updatedAt: override?.updatedAt ?? toolA.billing.pricingVerifiedAt,
    source: override ? override.source : 'formula-generated',
  };
}

export function getAllComparisons(): ComparisonRecord[] {
  const pairs = getFeaturedComparisonPairs();
  const records: ComparisonRecord[] = [];
  for (const [slugA, slugB] of pairs) {
    const toolA = getToolBySlug(slugA);
    const toolB = getToolBySlug(slugB);
    if (toolA && toolB) {
      records.push(buildComparison(toolA, toolB));
    }
  }
  return records;
}

export function getComparisonsForTool(toolSlug: string): ComparisonRecord[] {
  return getAllComparisons().filter(
    (c) => c.toolA.slug === toolSlug || c.toolB.slug === toolSlug
  );
}

export function getComparisonBySlug(slug: string): ComparisonRecord | undefined {
  return getAllComparisons().find((c) => c.slug === slug);
}

export function getRankedAlternatives(targetTool: Tool): Array<{
  tool: Tool;
  agencyEstimate: CostEstimate;
  aiEstimate: CostEstimate;
  targetAgencyCost: number;
  monthlySavings: number;
  savingsPct: number;
}> {
  const agencyInput = STANDARD_BENCHMARKS[1].input;
  const aiInput = STANDARD_BENCHMARKS[2].input;
  const targetAgencyCost = calculateToolCost(targetTool, agencyInput).monthlyCost;

  return getAllTools()
    .filter((t) => t.slug !== targetTool.slug)
    .map((tool) => {
      const agencyEstimate = calculateToolCost(tool, agencyInput);
      const aiEstimate = calculateToolCost(tool, aiInput);
      const monthlySavings = Math.round((targetAgencyCost - agencyEstimate.monthlyCost) * 100) / 100;
      const savingsPct =
        targetAgencyCost > 0
          ? Math.round(((targetAgencyCost - agencyEstimate.monthlyCost) / targetAgencyCost) * 100)
          : 0;
      return {
        tool,
        agencyEstimate,
        aiEstimate,
        targetAgencyCost,
        monthlySavings,
        savingsPct,
      };
    })
    .sort((a, b) => a.agencyEstimate.monthlyCost - b.agencyEstimate.monthlyCost);
}
