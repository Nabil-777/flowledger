import type { Tool } from './schema';
import { calculateToolCost, formatMoney, type WorkloadInput } from './pricing-engine';

export interface MigrationRoiInput {
  currentMonthlyBill: number;
  currentPlatformName: string;
  workflowsToMigrate: number;
  hoursPerWorkflow: number;
  hourlyRateUsd: number;
  workload: WorkloadInput;
}

export interface TargetRoiResult {
  tool: Tool;
  projectedMonthlyCost: number;
  projectedTierName: string;
  monthlySavings: number;
  annualSavings: number;
  threeYearSavings: number;
  oneTimeMigrationCost: number;
  paybackDays: number | null;
  yearOneNetSavings: number;
  yearOneRoiPct: number | null;
  savingsPct: number;
  totalMigrationHours: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Computes concrete CFO-grade Migration ROI, payback period in days,
 * and 1-year / 3-year net savings for migrating off an expensive automation bill.
 */
export function calculateMigrationRoi(
  targetTool: Tool,
  input: MigrationRoiInput
): TargetRoiResult {
  const currentBill = Math.max(0, input.currentMonthlyBill);
  const workflows = Math.max(1, Math.round(input.workflowsToMigrate));
  const hoursEach = Math.max(0.25, input.hoursPerWorkflow);
  const hourlyRate = Math.max(0, input.hourlyRateUsd);

  const estimate = calculateToolCost(targetTool, input.workload);
  // Self-hosted tools require ~2 hours one-time Docker/HTTPS server provisioning
  const infraSetupHours = targetTool.billing.model === 'self_hosted_vps' ? 2 : 0;
  const totalMigrationHours = round2(workflows * hoursEach + infraSetupHours);
  const oneTimeMigrationCost = round2(totalMigrationHours * hourlyRate);

  const monthlySavings = round2(currentBill - estimate.monthlyCost);
  const annualSavings = round2(monthlySavings * 12);
  const threeYearSavings = round2(monthlySavings * 36);
  const yearOneNetSavings = round2(annualSavings - oneTimeMigrationCost);

  const savingsPct =
    currentBill > 0 ? Math.round((monthlySavings / currentBill) * 100) : 0;

  let paybackDays: number | null = null;
  if (monthlySavings > 0) {
    paybackDays =
      oneTimeMigrationCost === 0
        ? 1
        : Math.max(1, Math.ceil((oneTimeMigrationCost / monthlySavings) * 30));
  }

  let yearOneRoiPct: number | null = null;
  if (oneTimeMigrationCost > 0) {
    yearOneRoiPct = Math.round((yearOneNetSavings / oneTimeMigrationCost) * 100);
  }

  return {
    tool: targetTool,
    projectedMonthlyCost: estimate.monthlyCost,
    projectedTierName: estimate.tierName,
    monthlySavings,
    annualSavings,
    threeYearSavings,
    oneTimeMigrationCost,
    paybackDays,
    yearOneNetSavings,
    yearOneRoiPct,
    savingsPct,
    totalMigrationHours,
  };
}

export function calculateAllMigrationRois(
  tools: Tool[],
  input: MigrationRoiInput,
  excludeSlug = 'zapier'
): TargetRoiResult[] {
  return tools
    .filter((t) => t.slug !== excludeSlug)
    .map((tool) => calculateMigrationRoi(tool, input))
    .sort((a, b) => b.yearOneNetSavings - a.yearOneNetSavings);
}

export function buildExecutiveReportText(
  result: TargetRoiResult,
  input: MigrationRoiInput,
  shareUrl: string,
  format: 'plain' | 'markdown'
): string {
  const { tool } = result;
  const paybackLine =
    result.paybackDays !== null
      ? `${result.paybackDays} days (~${(result.paybackDays / 30).toFixed(1)} months)`
      : 'No savings at current volume';

  const roiLine =
    result.yearOneRoiPct !== null ? `${result.yearOneRoiPct}%` : 'Immediate';

  if (format === 'markdown') {
    return [
      `## Automation Cost Reduction Brief: ${input.currentPlatformName} -> ${tool.name}`,
      '',
      `**Executive Summary:** Migrating ${input.workflowsToMigrate} workflows (${input.workload.runsPerMonth.toLocaleString()} runs/mo × ${input.workload.stepsPerWorkflow} steps) from ${input.currentPlatformName} to **${tool.name}** reduces recurring software spend from **${formatMoney(input.currentMonthlyBill)}/mo** to **${formatMoney(result.projectedMonthlyCost)}/mo** (${result.projectedTierName}) — saving **${formatMoney(result.annualSavings)}/year** (${result.savingsPct}% reduction).`,
      '',
      '| Metric | Estimate |',
      '| :--- | ---: |',
      `| Current monthly spend (${input.currentPlatformName}) | ${formatMoney(input.currentMonthlyBill)}/mo |`,
      `| Projected monthly spend (${tool.name}) | ${formatMoney(result.projectedMonthlyCost)}/mo |`,
      `| Monthly recurring savings | ${formatMoney(result.monthlySavings)}/mo |`,
      `| Annualized software savings | ${formatMoney(result.annualSavings)}/yr |`,
      `| 3-year cumulative savings | ${formatMoney(result.threeYearSavings)} |`,
      `| Estimated migration effort (${result.totalMigrationHours} hrs @ ${formatMoney(input.hourlyRateUsd)}/hr) | ${formatMoney(result.oneTimeMigrationCost)} one-time |`,
      `| Payback period | ${paybackLine} |`,
      `| Net Year-1 savings (after labor) | ${formatMoney(result.yearOneNetSavings)} (${roiLine} ROI) |`,
      '',
      '### Why the cost drops',
      `- ${tool.name} meters by **${tool.billing.unitLabel.toLowerCase()}**: ${tool.billing.unitExplanation}`,
      `- Key operational watchout: ${tool.hiddenCatch}`,
      '',
      '### Recommended 3-Step Rollout',
      '1. Audit top 2 highest-volume workflows first (usually 70%+ of total task burn).',
      '2. Rebuild and run in shadow/parallel mode for 48 hours using instant webhooks where available.',
      '3. Cut over traffic and downgrade legacy subscription before the next billing renewal.',
      '',
      `_Live interactive audit modeled on SaaSBurn: ${shareUrl}_`,
    ].join('\n');
  }

  return [
    `SUBJECT: Proposal to cut ${input.currentPlatformName} spend by ${formatMoney(result.annualSavings)}/year (${result.savingsPct}%)`,
    '',
    `Hi team,`,
    '',
    `I audited our automation spend (${input.workflowsToMigrate} workflows, ~${input.workload.runsPerMonth.toLocaleString()} runs/mo averaging ${input.workload.stepsPerWorkflow} steps).`,
    '',
    `KEY NUMBERS (${input.currentPlatformName} -> ${tool.name}):`,
    `- Current bill: ${formatMoney(input.currentMonthlyBill)}/mo (${formatMoney(input.currentMonthlyBill * 12)}/yr)`,
    `- Projected ${tool.name} bill: ${formatMoney(result.projectedMonthlyCost)}/mo (${result.projectedTierName})`,
    `- Recurring savings: ${formatMoney(result.monthlySavings)}/mo (${formatMoney(result.annualSavings)}/yr | ${formatMoney(result.threeYearSavings)} over 3 years)`,
    `- One-time migration effort: ~${result.totalMigrationHours} hrs (${formatMoney(result.oneTimeMigrationCost)} @ ${formatMoney(input.hourlyRateUsd)}/hr)`,
    `- Break-even payback: ${paybackLine}`,
    `- Net Year-1 savings after migration labor: ${formatMoney(result.yearOneNetSavings)} (${roiLine} ROI)`,
    '',
    `WHY THIS WORKS:`,
    `${tool.name} bills by ${tool.billing.unitLabel.toLowerCase()} rather than charging steeply on every individual step. Watchout to plan for: ${tool.hiddenCatch}`,
    '',
    `Full interactive breakdown & billing math: ${shareUrl}`,
  ].join('\n');
}
