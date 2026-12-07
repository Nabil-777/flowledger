import { getAllTools, getToolBySlug } from './data';
import {
  calculateAllTools,
  calculateToolCost,
  formatMoney,
  type CostEstimate,
  type WorkloadInput,
} from './pricing-engine';
import { calculateLlmCost, type LlmCostEstimate } from './llm-engine';
import type { Tool } from './schema';

export interface VolumeGuideSpec {
  slug: string;
  title: string;
  h1: string;
  metaDescription: string;
  focusToolSlug: string;
  volumeLabel: string;
  equivalentExplanation: string;
  workload: WorkloadInput;
  llmConfig?: {
    modelId: string;
    aiCallsPerRun: number;
    tokenProfileId: 'short' | 'medium' | 'long';
  };
  calculatorQuery: string;
  editorialInsight: string;
}

export interface ComputedVolumeGuide {
  spec: VolumeGuideSpec;
  focusTool: Tool;
  focusAnnual: CostEstimate;
  focusMonthly: CostEstimate;
  llmEstimate: LlmCostEstimate | null;
  rankedAll: Array<{
    tool: Tool;
    estimate: CostEstimate;
    totalWithLlm: number;
    monthlySavingsVsFocus: number;
    savingsPctVsFocus: number;
  }>;
  selfHostedTco: CostEstimate;
  faqs: Array<{ question: string; answer: string }>;
}

const VOLUME_SPECS: VolumeGuideSpec[] = [
  {
    slug: '10000-zapier-tasks',
    title: 'Cost of 10,000 Zapier Tasks & Alternatives (2026)',
    h1: 'How much do 10,000 Zapier tasks cost per month?',
    metaDescription:
      'Exact monthly and annual cost of 10,000 Zapier tasks in 2026 compared against Make, n8n Cloud, n8n Self-Hosted, Activepieces, Latenode, and Pabbly.',
    focusToolSlug: 'zapier',
    volumeLabel: '10,000 Zapier tasks/mo',
    equivalentExplanation:
      'Equivalent to 2,000 runs/month of a 6-step workflow (1 free trigger + 5 billable action steps = 10,000 Zapier tasks, 12,000 Make credits, or 2,000 n8n executions).',
    workload: { runsPerMonth: 2000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=2000&steps=6',
    editorialInsight:
      'Crossing 10,000 monthly tasks is usually the first inflection point where Zapier outgrows entry SaaS pricing—Make Core 20K and n8n Starter handle the exact same workflow volume for under $25/mo.',
  },
  {
    slug: '25000-zapier-tasks',
    title: 'Cost of 25,000 Zapier Tasks & Alternatives (2026)',
    h1: 'How much do 25,000 Zapier tasks cost per month?',
    metaDescription:
      'See the real 2026 monthly invoice for 25,000 Zapier tasks and compare 11 cheaper SaaS and open-source replacements side by side.',
    focusToolSlug: 'zapier',
    volumeLabel: '25,000 Zapier tasks/mo',
    equivalentExplanation:
      'Equivalent to 5,000 runs/month of a 6-step workflow (1 trigger + 5 actions = 25,000 Zapier tasks, 30,000 Make credits, or 5,000 n8n executions). Because Zapier jumps from 20K to 50K tiers, 25K tasks forces you onto the 50K bracket.',
    workload: { runsPerMonth: 5000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=5000&steps=6',
    editorialInsight:
      '25,000 tasks falls in Zapier’s most painful tier cliff: you pass the 20K Professional cap and must pay for the 50K tier ($339/mo annual or $508.50/mo monthly)—even though you only use half the quota.',
  },
  {
    slug: '50000-zapier-tasks',
    title: 'Cost of 50,000 Zapier Tasks & Alternatives (2026)',
    h1: 'How much do 50,000 Zapier tasks cost per month?',
    metaDescription:
      'Compare exact 2026 pricing for 50,000 Zapier tasks ($339–$508/mo) vs Make, n8n Cloud, self-hosted n8n TCO, Activepieces, Pabbly, and Latenode.',
    focusToolSlug: 'zapier',
    volumeLabel: '50,000 Zapier tasks/mo',
    equivalentExplanation:
      'Equivalent to 10,000 runs/month of a 6-step workflow (1 trigger + 5 actions = 50,000 Zapier tasks, 60,000 Make credits, or 10,000 n8n executions).',
    workload: { runsPerMonth: 10000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=10000&steps=6',
    editorialInsight:
      'At 50,000 Zapier tasks/month, migrating your top 5–8 highest-volume workflows to Make or n8n Cloud saves over $3,300/year—paying back migration labor in roughly 2 months.',
  },
  {
    slug: '100000-zapier-tasks',
    title: 'Cost of 100,000 Zapier Tasks & Alternatives (2026)',
    h1: 'How much do 100,000 Zapier tasks cost per month?',
    metaDescription:
      'Breakdown of 100,000 Zapier tasks/month pricing ($499–$748/mo) versus Make, n8n Cloud, self-hosted n8n with DevOps TCO, and Windmill.',
    focusToolSlug: 'zapier',
    volumeLabel: '100,000 Zapier tasks/mo',
    equivalentExplanation:
      'Equivalent to 20,000 runs/month of a 6-step workflow (1 trigger + 5 actions = 100,000 Zapier tasks, 120,000 Make credits, or 20,000 n8n executions).',
    workload: { runsPerMonth: 20000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=20000&steps=6',
    editorialInsight:
      'At 100,000 monthly tasks, Zapier costs $5,988–$8,982/year. Even after factoring $120/mo in self-hosted DevOps maintenance, self-hosting n8n or Windmill saves over $4,400/year.',
  },
  {
    slug: '50000-make-credits',
    title: 'Cost of 50,000 Make Credits & Alternatives (2026)',
    h1: 'How much do 50,000 Make credits cost per month?',
    metaDescription:
      'Exact 2026 monthly cost for 50,000 Make operations/credits compared with n8n Cloud, self-hosted n8n, Activepieces, Latenode, and Pabbly Connect.',
    focusToolSlug: 'make',
    volumeLabel: '50,000 Make credits/mo',
    equivalentExplanation:
      'Modeled as 8,000 runs/month of a 6-step workflow (48,000 Make credits, 40,000 Zapier tasks, or 8,000 full executions on n8n Cloud).',
    workload: { runsPerMonth: 8000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=8000&steps=6',
    editorialInsight:
      'Around 50,000 Make credits/month (Core 80K at $53/mo annual), Make and n8n Cloud Pro ($55/mo annual) hit near-price parity. If your workflows grow beyond 8 steps or heavy array iterators, n8n execution billing pulls ahead.',
  },
  {
    slug: '100000-make-credits',
    title: 'Cost of 100,000 Make Credits & Alternatives (2026)',
    h1: 'How much do 100,000 Make credits cost per month?',
    metaDescription:
      'Compare 100,000 Make credits/month pricing against n8n Cloud, self-hosted n8n, Activepieces, Latenode, and Windmill.',
    focusToolSlug: 'make',
    volumeLabel: '100,000 Make credits/mo',
    equivalentExplanation:
      'Modeled as 10,000 runs/month of a 10-step workflow (100,000 Make credits, 90,000 Zapier tasks, or just 10,000 executions on n8n Cloud).',
    workload: { runsPerMonth: 10000, stepsPerWorkflow: 10, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=10000&steps=10',
    editorialInsight:
      'At 100,000 Make credits across 10-step scenarios, Make requires Core 150K ($99/mo annual) while n8n Cloud handles all 10,000 full executions on Pro 10K for ~$55/mo.',
  },
  {
    slug: '2500-n8n-executions',
    title: 'n8n Cloud vs Self-Hosted for 2,500 Executions (2026)',
    h1: 'n8n cost for 2,500 executions: Cloud vs Self-Hosted',
    metaDescription:
      'Exact 2026 cost comparison for 2,500 n8n executions/month across n8n Cloud Starter, self-hosted Docker VPS (with & without DevOps ops), Make, and Activepieces.',
    focusToolSlug: 'n8n-cloud',
    volumeLabel: '2,500 n8n executions/mo',
    equivalentExplanation:
      'Modeled as 2,500 runs/month of an 8-step workflow (2,500 n8n executions, 20,000 Make credits, or 17,500 Zapier tasks).',
    workload: { runsPerMonth: 2500, stepsPerWorkflow: 8, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=2500&steps=8',
    editorialInsight:
      'At 2,500 executions/month, n8n Cloud Starter (~$22/mo annual) usually beats self-hosting once you value your own setup and maintenance time—saving ~$16/mo on a raw VPS is rarely worth managing SSL and backups unless you already run Docker servers.',
  },
  {
    slug: '10000-n8n-executions',
    title: 'n8n Cost for 10,000 Executions: Cloud vs VPS (2026)',
    h1: 'n8n cost for 10,000 executions: Cloud vs VPS',
    metaDescription:
      'Compare 10,000 monthly n8n executions on n8n Cloud Pro (~$55/mo) vs self-hosted VPS ($6/mo raw / $126/mo TCO) vs Make and Zapier.',
    focusToolSlug: 'n8n-cloud',
    volumeLabel: '10,000 n8n executions/mo',
    equivalentExplanation:
      'Modeled as 10,000 runs/month of an 8-step workflow (10,000 n8n executions, 80,000 Make credits, or 70,000 Zapier tasks).',
    workload: { runsPerMonth: 10000, stepsPerWorkflow: 8, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=10000&steps=8',
    editorialInsight:
      '10,000 executions sits cleanly on n8n Cloud Pro (~$55/mo annual), saving ~$444/mo compared to Zapier (70K tasks) without touching server administration.',
  },
  {
    slug: '50000-n8n-executions',
    title: 'n8n Cost for 50,000 Executions: Cloud vs VPS (2026)',
    h1: 'n8n cost for 50,000 executions: Cloud vs Self-Hosted',
    metaDescription:
      'True cost of 50,000 n8n executions/month in 2026: n8n Cloud Pro 50K (~$130/mo) vs 8 GB Docker VPS ($12/mo raw or $132/mo TCO) vs Make and Windmill.',
    focusToolSlug: 'n8n-cloud',
    volumeLabel: '50,000 n8n executions/mo',
    equivalentExplanation:
      'Modeled as 50,000 runs/month of a 6-step workflow (50,000 n8n executions, 300,000 Make credits, or 250,000 Zapier tasks).',
    workload: { runsPerMonth: 50000, stepsPerWorkflow: 6, hasAiSteps: false, billingCycle: 'annual' },
    calculatorQuery: '?runs=40000&steps=6',
    editorialInsight:
      'At 50,000 executions/month, self-hosting n8n on a $12/mo 8 GB VPS with Postgres becomes a serious financial lever—saving ~$1,400/year over n8n Cloud and over $10,000/year compared to Zapier.',
  },
  {
    slug: '10000-ai-agent-runs',
    title: 'AI Agent Workflow Cost for 10,000 Runs + LLM API (2026)',
    h1: 'What do 10,000 AI agent workflow runs actually cost?',
    metaDescription:
      'Combined platform + LLM API token cost for 10,000 monthly 10-step AI agent runs across n8n, Make, Zapier, Dify, Gumloop, Latenode, and Lindy.',
    focusToolSlug: 'n8n-cloud',
    volumeLabel: '10,000 AI agent runs/mo',
    equivalentExplanation:
      'Modeled as 10,000 runs/month of a 10-step AI workflow calling Claude Sonnet twice per run (3k input / 800 output tokens per call, with BYOK token bills added to BYOK platforms).',
    workload: { runsPerMonth: 10000, stepsPerWorkflow: 10, hasAiSteps: true, billingCycle: 'annual' },
    llmConfig: {
      modelId: 'claude-sonnet',
      aiCallsPerRun: 2,
      tokenProfileId: 'medium',
    },
    calculatorQuery: '?runs=10000&steps=10&ai=1&model=claude-sonnet&calls=2&ctx=medium',
    editorialInsight:
      'On 10,000 multi-step AI agent runs with Claude Sonnet, direct LLM tokens cost $280/mo alone—making it critical to avoid paying another $500/mo in per-task Zapier fees on top.',
  },
];

export function getAllVolumeGuides(): ComputedVolumeGuide[] {
  const allTools = getAllTools();
  const n8nSelf = getToolBySlug('n8n-self-hosted')!;

  return VOLUME_SPECS.map((spec) => {
    const focusTool = getToolBySlug(spec.focusToolSlug) ?? allTools[0];
    const focusAnnual = calculateToolCost(focusTool, {
      ...spec.workload,
      billingCycle: 'annual',
    });
    const focusMonthly = calculateToolCost(focusTool, {
      ...spec.workload,
      billingCycle: 'monthly',
    });

    const llmEstimate = spec.llmConfig
      ? calculateLlmCost({
          runsPerMonth: spec.workload.runsPerMonth,
          modelId: spec.llmConfig.modelId,
          aiCallsPerRun: spec.llmConfig.aiCallsPerRun,
          tokenProfileId: spec.llmConfig.tokenProfileId,
          usePromptCaching: false,
        })
      : null;

    const focusTotal =
      focusAnnual.monthlyCost +
      (llmEstimate && focusTool.aiCapabilities.byokLlm ? llmEstimate.monthlyLlmCost : 0);

    const rankedAll = calculateAllTools(allTools, spec.workload)
      .map(({ tool, estimate }) => {
        const llmAdd =
          llmEstimate && tool.aiCapabilities.byokLlm ? llmEstimate.monthlyLlmCost : 0;
        const totalWithLlm = Math.round((estimate.monthlyCost + llmAdd) * 100) / 100;
        const monthlySavingsVsFocus = Math.round((focusTotal - totalWithLlm) * 100) / 100;
        const savingsPctVsFocus =
          focusTotal > 0 ? Math.round((monthlySavingsVsFocus / focusTotal) * 100) : 0;
        return {
          tool,
          estimate,
          totalWithLlm,
          monthlySavingsVsFocus,
          savingsPctVsFocus,
        };
      })
      .sort((a, b) => a.totalWithLlm - b.totalWithLlm);

    const selfHostedTco = calculateToolCost(n8nSelf, {
      ...spec.workload,
      includeSelfHostOps: true,
    });

    const cheapestManaged = rankedAll.find(
      (r) => !r.estimate.isSelfHostedInfraOnly && r.tool.slug !== focusTool.slug
    );

    const faqs = [
      {
        question: `How much does ${spec.volumeLabel} cost on ${focusTool.name}?`,
        answer: `On annual billing, ${spec.volumeLabel} estimates around ${formatMoney(focusAnnual.monthlyCost)}/mo (${focusAnnual.tierName}) or ${formatMoney(focusMonthly.monthlyCost)}/mo billed month-to-month.${llmEstimate ? ` Add roughly ${formatMoney(llmEstimate.monthlyLlmCost)}/mo for direct ${llmEstimate.model.name} API tokens.` : ''}`,
      },
      {
        question: `What is the cheapest managed alternative for ${spec.volumeLabel}?`,
        answer: cheapestManaged
          ? `${cheapestManaged.tool.name} (${cheapestManaged.estimate.tierName}) handles the equivalent workload for roughly ${formatMoney(cheapestManaged.totalWithLlm)}/mo—saving ${formatMoney(Math.max(0, cheapestManaged.monthlySavingsVsFocus))}/mo compared to ${focusTool.name}.`
          : `Use our interactive calculator to compare exact step counts across all 12 platforms.`,
      },
      {
        question: `Is self-hosting n8n cheaper for ${spec.volumeLabel} once DevOps time is included?`,
        answer: `Raw Docker VPS hosting is only ${formatMoney(selfHostedTco.monthlyCost - selfHostedTco.selfHostOpsCost)}/mo, or roughly ${formatMoney(selfHostedTco.monthlyCost)}/mo when adding $120/mo (~2 hrs/mo) for updates, SSL, backups, and uptime monitoring.`,
      },
    ];

    return {
      spec,
      focusTool,
      focusAnnual,
      focusMonthly,
      llmEstimate,
      rankedAll,
      selfHostedTco,
      faqs,
    };
  });
}
