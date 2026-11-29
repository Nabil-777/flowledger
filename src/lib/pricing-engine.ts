import type { PricingTier, Tool } from './schema';

export interface WorkloadInput {
  runsPerMonth: number;
  stepsPerWorkflow: number;
  hasAiSteps: boolean;
  billingCycle: 'annual' | 'monthly';
  /** Optional: add realistic ~2 hrs/mo ($120/mo) DevOps maintenance overhead to self-hosted VPS tiers */
  includeSelfHostOps?: boolean;
}

export const SELF_HOST_OPS_MONTHLY_USD = 120; // ~2 hrs/mo @ $60/hr for updates, SSL, backups & monitoring

export interface CostEstimate {
  toolSlug: string;
  toolName: string;
  monthlyCost: number;
  selfHostOpsCost: number;
  effectivePer1kRuns: number;
  billableUnits: number;
  unitLabel: string;
  tierName: string;
  formulaSummary: string;
  tierNote: string | null;
  isFreeTier: boolean;
  isSelfHostedInfraOnly: boolean;
  isRuntimeEstimate: boolean;
  hasOverage: boolean;
  overageCost: number;
}

export const WORKLOAD_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  runsPerMonth: number;
  stepsPerWorkflow: number;
  hasAiSteps: boolean;
}> = [
  {
    id: 'solo',
    label: 'Solo builder',
    description: '1,500 runs × 4 steps',
    runsPerMonth: 1500,
    stepsPerWorkflow: 4,
    hasAiSteps: false,
  },
  {
    id: 'agency',
    label: 'Growing agency',
    description: '8,000 runs × 6 steps',
    runsPerMonth: 8000,
    stepsPerWorkflow: 6,
    hasAiSteps: false,
  },
  {
    id: 'ai-agent',
    label: 'AI agent pipeline',
    description: '5,000 runs × 10 steps + AI',
    runsPerMonth: 5000,
    stepsPerWorkflow: 10,
    hasAiSteps: true,
  },
  {
    id: 'scale',
    label: 'High-volume ops',
    description: '40,000 runs × 7 steps',
    runsPerMonth: 40000,
    stepsPerWorkflow: 7,
    hasAiSteps: false,
  },
];

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function tierPrice(tier: PricingTier, cycle: 'annual' | 'monthly'): number {
  return cycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
}

/**
 * Pure, deterministic pricing engine for workflow automation & AI agent tools.
 * Every billing model translates (runsPerMonth, stepsPerWorkflow, hasAiSteps)
 * into that vendor's exact metering unit before matching tiers and overages.
 */
export function calculateToolCost(tool: Tool, input: WorkloadInput): CostEstimate {
  const runs = Math.max(1, Math.round(input.runsPerMonth));
  const steps = Math.max(2, Math.round(input.stepsPerWorkflow));
  const cycle = input.billingCycle;
  const { billing } = tool;

  let billableUnits = 0;
  let formulaSummary = '';

  switch (billing.model) {
    case 'per_action_task': {
      const actionSteps = Math.max(1, steps - 1);
      billableUnits = runs * actionSteps;
      formulaSummary = `${runs.toLocaleString()} runs × ${actionSteps} action ${actionSteps === 1 ? 'step' : 'steps'} (trigger free) = ${billableUnits.toLocaleString()} ${billing.unitLabel.toLowerCase()}`;
      break;
    }

    case 'per_module_credit': {
      const multiplier = input.hasAiSteps ? billing.aiMultiplier : 1;
      billableUnits = Math.ceil(runs * steps * multiplier);
      formulaSummary =
        multiplier > 1
          ? `${runs.toLocaleString()} runs × ${steps} modules × ${multiplier}x AI factor = ${billableUnits.toLocaleString()} ${billing.unitLabel.toLowerCase()}`
          : `${runs.toLocaleString()} runs × ${steps} modules (trigger + actions) = ${billableUnits.toLocaleString()} ${billing.unitLabel.toLowerCase()}`;
      break;
    }

    case 'per_workflow_execution': {
      billableUnits = runs;
      formulaSummary = `${runs.toLocaleString()} full workflow runs (${steps} steps included per run) = ${billableUnits.toLocaleString()} ${billing.unitLabel.toLowerCase()}`;
      break;
    }

    case 'self_hosted_vps': {
      billableUnits = runs;
      formulaSummary = `${runs.toLocaleString()} runs/mo on self-hosted Docker VPS ($0 software license; sized by concurrency)`;
      break;
    }

    case 'per_cpu_second': {
      const baseSec = billing.cpuBaseSeconds ?? 0.4;
      const perStep = billing.cpuSecondsPerStep ?? 0.18;
      const aiFactor = input.hasAiSteps ? billing.aiMultiplier : 1;
      const secPerRun = (baseSec + steps * perStep) * aiFactor;
      billableUnits = Math.ceil(runs * secPerRun);
      formulaSummary = `${runs.toLocaleString()} runs × ~${secPerRun.toFixed(2)}s active CPU = ${billableUnits.toLocaleString()} CPU sec`;
      break;
    }

    case 'per_compute_credit': {
      // 1 credit per 30s compute chunk; multi-step AI runs typically span 2 chunks
      const creditsPerRun = input.hasAiSteps && steps >= 8 ? 2 : 1;
      billableUnits = runs * creditsPerRun;
      formulaSummary = `${runs.toLocaleString()} runs × ${creditsPerRun} compute ${creditsPerRun === 1 ? 'credit' : 'credits'} (30s chunks) = ${billableUnits.toLocaleString()} credits`;
      break;
    }

    case 'per_ai_credit': {
      const perStep = billing.creditsPerStep ?? 1;
      const aiPerRun = input.hasAiSteps ? (billing.aiCreditsPerRun ?? 12) : 2;
      const feeMultiplier = 1 + (billing.orchestrationFeePct ?? 0) / 100;
      const rawPerRun = steps * perStep + aiPerRun;
      billableUnits = Math.ceil(runs * rawPerRun * feeMultiplier);
      const feeNote = billing.orchestrationFeePct ? ` + ${billing.orchestrationFeePct}% fee` : '';
      formulaSummary = `${runs.toLocaleString()} runs × (${steps} step + ${aiPerRun} AI credits${feeNote}) = ${billableUnits.toLocaleString()} credits`;
      break;
    }
  }

  // Filter out tiers disqualified by step limits (e.g., Zapier Free maxSteps: 2)
  const eligibleTiers = billing.tiers.filter(
    (tier) => tier.maxSteps === undefined || steps <= tier.maxSteps
  );
  const candidateTiers = eligibleTiers.length > 0 ? eligibleTiers : [billing.tiers[billing.tiers.length - 1]];

  // Compute total cost on every eligible tier (base + overage if supported) and pick the cheapest viable tier
  let bestChoice: {
    tier: PricingTier;
    cost: number;
    overageCost: number;
  } | null = null;

  for (const tier of candidateTiers) {
    const base = tierPrice(tier, cycle);
    if (billableUnits <= tier.includedUnits) {
      if (!bestChoice || base < bestChoice.cost) {
        bestChoice = { tier, cost: base, overageCost: 0 };
      }
      continue;
    }

    const extraUnits = billableUnits - tier.includedUnits;
    if (tier.overagePerUnit !== undefined) {
      const overage = extraUnits * tier.overagePerUnit;
      const total = base + overage;
      if (!bestChoice || total < bestChoice.cost) {
        bestChoice = { tier, cost: total, overageCost: overage };
      }
    } else if (tier.overagePer1k !== undefined) {
      const overage = Math.ceil(extraUnits / 1000) * tier.overagePer1k;
      const total = base + overage;
      if (!bestChoice || total < bestChoice.cost) {
        bestChoice = { tier, cost: total, overageCost: overage };
      }
    }
  }

  // Fallback if billableUnits exceed the largest listed tier without an explicit overage field
  if (!bestChoice) {
    const topTier = candidateTiers[candidateTiers.length - 1];
    const base = tierPrice(topTier, cycle);
    if (billing.model === 'self_hosted_vps') {
      const scaleFactor = Math.max(1, Math.ceil(billableUnits / Math.max(1, topTier.includedUnits)));
      bestChoice = {
        tier: topTier,
        cost: base * scaleFactor,
        overageCost: base * (scaleFactor - 1),
      };
    } else {
      const impliedRate = base / Math.max(1, topTier.includedUnits);
      const extraUnits = Math.max(0, billableUnits - topTier.includedUnits);
      const overage = extraUnits * impliedRate * 0.85;
      bestChoice = {
        tier: topTier,
        cost: base + overage,
        overageCost: overage,
      };
    }
  }

  const isSelfHostedInfraOnly = billing.model === 'self_hosted_vps';
  const selfHostOpsCost =
    isSelfHostedInfraOnly && input.includeSelfHostOps ? SELF_HOST_OPS_MONTHLY_USD : 0;
  const monthlyCost = roundCurrency(bestChoice.cost + selfHostOpsCost);
  const overageCost = roundCurrency(bestChoice.overageCost);
  const effectivePer1kRuns = roundCurrency((monthlyCost / runs) * 1000);

  let tierNote = bestChoice.tier.notes ?? null;
  if (
    tool.slug === 'zapier' &&
    steps > 2 &&
    billableUnits <= 100 &&
    bestChoice.tier.monthlyPrice > 0
  ) {
    tierNote = 'Multi-step workflows (>2 steps) require Professional plan on Zapier.';
  } else if (isSelfHostedInfraOnly && selfHostOpsCost > 0) {
    tierNote = `Includes ~$${SELF_HOST_OPS_MONTHLY_USD}/mo (~2 hrs @ $60/hr) for Docker upgrades, SSL, backups, and uptime monitoring.`;
  }

  return {
    toolSlug: tool.slug,
    toolName: tool.name,
    monthlyCost,
    selfHostOpsCost,
    effectivePer1kRuns,
    billableUnits,
    unitLabel: billing.unitLabel,
    tierName: bestChoice.tier.name,
    formulaSummary:
      selfHostOpsCost > 0
        ? `${formulaSummary} + $${SELF_HOST_OPS_MONTHLY_USD}/mo ops maintenance`
        : formulaSummary,
    tierNote,
    isFreeTier: monthlyCost === 0,
    isSelfHostedInfraOnly,
    isRuntimeEstimate: billing.model === 'per_cpu_second',
    hasOverage: overageCost > 0,
    overageCost,
  };
}

export function calculateAllTools(
  tools: Tool[],
  input: WorkloadInput
): Array<{ tool: Tool; estimate: CostEstimate }> {
  return tools
    .map((tool) => ({
      tool,
      estimate: calculateToolCost(tool, input),
    }))
    .sort((a, b) => a.estimate.monthlyCost - b.estimate.monthlyCost);
}

export function formatMoney(amount: number): string {
  if (amount === 0) return '$0';
  if (amount < 10) return `$${amount.toFixed(2)}`;
  if (Number.isInteger(amount)) return `$${amount.toLocaleString('en-US')}`;
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
