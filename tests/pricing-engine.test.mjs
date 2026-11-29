import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateToolCost, calculateAllTools } from '../src/lib/pricing-engine.ts';

const toolsFile = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../data/tools.json'), 'utf8')
);
const toolBySlug = new Map(toolsFile.tools.map((t) => [t.slug, t]));

test('Zapier Free tier rejects multi-step (>2 step) workflows even under 100 tasks', () => {
  const zapier = toolBySlug.get('zapier');
  const twoStep = calculateToolCost(zapier, {
    runsPerMonth: 50,
    stepsPerWorkflow: 2,
    hasAiSteps: false,
    billingCycle: 'annual',
  });
  assert.equal(twoStep.monthlyCost, 0);
  assert.equal(twoStep.tierName, 'Free');

  const fourStep = calculateToolCost(zapier, {
    runsPerMonth: 20,
    stepsPerWorkflow: 4,
    hasAiSteps: false,
    billingCycle: 'annual',
  });
  assert.equal(fourStep.billableUnits, 60);
  assert.ok(fourStep.monthlyCost > 0, 'Multi-step Zapier flow must require paid plan');
});

test('n8n Cloud bills per execution regardless of step depth', () => {
  const n8n = toolBySlug.get('n8n-cloud');
  const simple = calculateToolCost(n8n, {
    runsPerMonth: 5000,
    stepsPerWorkflow: 3,
    hasAiSteps: false,
    billingCycle: 'annual',
  });
  const deepAgent = calculateToolCost(n8n, {
    runsPerMonth: 5000,
    stepsPerWorkflow: 20,
    hasAiSteps: true,
    billingCycle: 'annual',
  });
  assert.equal(simple.billableUnits, 5000);
  assert.equal(deepAgent.billableUnits, 5000);
  assert.equal(simple.monthlyCost, deepAgent.monthlyCost);
});

test('Make costs dramatically less than Zapier at 8,000 runs × 6 steps', () => {
  const zapier = toolBySlug.get('zapier');
  const make = toolBySlug.get('make');
  const input = {
    runsPerMonth: 8000,
    stepsPerWorkflow: 6,
    hasAiSteps: false,
    billingCycle: 'annual',
  };
  const zapCost = calculateToolCost(zapier, input);
  const makeCost = calculateToolCost(make, input);
  assert.equal(zapCost.billableUnits, 40000);
  assert.equal(makeCost.billableUnits, 48000);
  assert.ok(
    makeCost.monthlyCost < zapCost.monthlyCost * 0.35,
    `Expected Make ($${makeCost.monthlyCost}) to be much cheaper than Zapier ($${zapCost.monthlyCost})`
  );
});

test('Latenode stays $0 when CPU seconds remain within 10,000 free allowance', () => {
  const latenode = toolBySlug.get('latenode');
  const light = calculateToolCost(latenode, {
    runsPerMonth: 1500,
    stepsPerWorkflow: 4,
    hasAiSteps: false,
    billingCycle: 'annual',
  });
  assert.equal(light.monthlyCost, 0);
  assert.equal(light.isFreeTier, true);
});

test('calculateAllTools returns sorted ascending order across all 12 tools', () => {
  const ranked = calculateAllTools(toolsFile.tools, {
    runsPerMonth: 10000,
    stepsPerWorkflow: 8,
    hasAiSteps: true,
    billingCycle: 'annual',
  });
  assert.equal(ranked.length, 12);
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(
      ranked[i].estimate.monthlyCost >= ranked[i - 1].estimate.monthlyCost,
      'Results must be sorted ascending by monthlyCost'
    );
  }
});
