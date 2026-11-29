import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateLlmCost } from '../src/lib/llm-engine.ts';
import { calculateToolCost, SELF_HOST_OPS_MONTHLY_USD } from '../src/lib/pricing-engine.ts';
import {
  buildExecutiveReportText,
  calculateAllMigrationRois,
  calculateMigrationRoi,
} from '../src/lib/roi-engine.ts';

const toolsFile = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../data/tools.json'), 'utf8')
);
const toolBySlug = new Map(toolsFile.tools.map((t) => [t.slug, t]));

test('LLM token engine computes exact input + output token bills for Claude Sonnet', () => {
  // 5,000 runs * 2 calls = 10,000 calls; medium = 3k in / 800 out -> 30M in ($60) + 8M out ($80) = $140
  const est = calculateLlmCost({
    runsPerMonth: 5000,
    modelId: 'claude-sonnet',
    aiCallsPerRun: 2,
    tokenProfileId: 'medium',
    usePromptCaching: false,
  });
  assert.equal(est.totalInputTokens, 30_000_000);
  assert.equal(est.totalOutputTokens, 8_000_000);
  assert.equal(est.inputCost, 60);
  assert.equal(est.outputCost, 80);
  assert.equal(est.monthlyLlmCost, 140);
});

test('Prompt caching substantially reduces input token bill without altering output cost', () => {
  const uncached = calculateLlmCost({
    runsPerMonth: 5000,
    modelId: 'claude-sonnet',
    aiCallsPerRun: 2,
    tokenProfileId: 'long',
    usePromptCaching: false,
  });
  const cached = calculateLlmCost({
    runsPerMonth: 5000,
    modelId: 'claude-sonnet',
    aiCallsPerRun: 2,
    tokenProfileId: 'long',
    usePromptCaching: true,
  });
  assert.equal(cached.outputCost, uncached.outputCost);
  assert.ok(cached.inputCost < uncached.inputCost * 0.5);
  assert.ok(cached.cacheSavings > 100);
});

test('Migration ROI engine calculates positive Year-1 ROI and payback days for Zapier -> Make', () => {
  const make = toolBySlug.get('make');
  const input = {
    currentMonthlyBill: 339,
    currentPlatformName: 'Zapier',
    workflowsToMigrate: 8,
    hoursPerWorkflow: 1,
    hourlyRateUsd: 75,
    workload: {
      runsPerMonth: 8000,
      stepsPerWorkflow: 6,
      hasAiSteps: false,
      billingCycle: 'annual',
    },
  };
  const roi = calculateMigrationRoi(make, input);
  assert.equal(roi.oneTimeMigrationCost, 600);
  assert.equal(roi.monthlySavings, 286);
  assert.equal(roi.annualSavings, 3432);
  assert.equal(roi.yearOneNetSavings, 2832);
  assert.ok(roi.paybackDays > 50 && roi.paybackDays < 70);

  const memo = buildExecutiveReportText(roi, input, 'https://www.saasburn.com/roi-calculator', 'markdown');
  assert.ok(memo.includes('$3,432/year'));
  assert.ok(memo.includes('Make'));
});

test('Self-hosted migration adds 2 hours Docker/SSL setup overhead to migration labor', () => {
  const n8nSelf = toolBySlug.get('n8n-self-hosted');
  const roi = calculateMigrationRoi(n8nSelf, {
    currentMonthlyBill: 289,
    currentPlatformName: 'Zapier',
    workflowsToMigrate: 6,
    hoursPerWorkflow: 1,
    hourlyRateUsd: 100,
    workload: {
      runsPerMonth: 8000,
      stepsPerWorkflow: 6,
      hasAiSteps: false,
      billingCycle: 'annual',
    },
  });
  assert.equal(roi.totalMigrationHours, 8);
  assert.equal(roi.oneTimeMigrationCost, 800);
});

test('calculateAllMigrationRois ranks targets descending by Year-1 net savings', () => {
  const ranked = calculateAllMigrationRois(toolsFile.tools, {
    currentMonthlyBill: 339,
    currentPlatformName: 'Zapier',
    workflowsToMigrate: 8,
    hoursPerWorkflow: 1,
    hourlyRateUsd: 75,
    workload: {
      runsPerMonth: 8000,
      stepsPerWorkflow: 6,
      hasAiSteps: false,
      billingCycle: 'annual',
    },
  });
  assert.equal(ranked.length, 11);
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i].yearOneNetSavings <= ranked[i - 1].yearOneNetSavings);
  }
});

test('Self-hosted ops TCO toggle adds maintenance overhead strictly to self-hosted VPS platforms', () => {
  const n8nSelf = toolBySlug.get('n8n-self-hosted');
  const make = toolBySlug.get('make');
  const vpsOnly = calculateToolCost(n8nSelf, {
    runsPerMonth: 8000,
    stepsPerWorkflow: 6,
    hasAiSteps: false,
    billingCycle: 'annual',
    includeSelfHostOps: false,
  });
  const withOps = calculateToolCost(n8nSelf, {
    runsPerMonth: 8000,
    stepsPerWorkflow: 6,
    hasAiSteps: false,
    billingCycle: 'annual',
    includeSelfHostOps: true,
  });
  const makeWithOpsFlag = calculateToolCost(make, {
    runsPerMonth: 8000,
    stepsPerWorkflow: 6,
    hasAiSteps: false,
    billingCycle: 'annual',
    includeSelfHostOps: true,
  });

  assert.equal(withOps.selfHostOpsCost, SELF_HOST_OPS_MONTHLY_USD);
  assert.equal(withOps.monthlyCost, vpsOnly.monthlyCost + SELF_HOST_OPS_MONTHLY_USD);
  assert.equal(makeWithOpsFlag.selfHostOpsCost, 0);
  assert.ok(makeWithOpsFlag.monthlyCost < withOps.monthlyCost, 'Managed Make should beat self-hosted TCO at agency scale');
});
