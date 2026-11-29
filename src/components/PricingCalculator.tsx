import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Info,
  Link2,
  Server,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { Tool } from '../lib/schema';
import {
  calculateToolCost,
  formatMoney,
  SELF_HOST_OPS_MONTHLY_USD,
  WORKLOAD_PRESETS,
  type CostEstimate,
  type WorkloadInput,
} from '../lib/pricing-engine';
import {
  calculateLlmCost,
  LLM_MODELS,
  TOKEN_PROFILES,
  type TokenProfile,
} from '../lib/llm-engine';
import { buildOutboundUrl, trackOutboundClick } from '../config/site';

interface PricingCalculatorProps {
  tools: Tool[];
  /** Optional: restrict rows to a 2-tool head-to-head duel (used on /compare/[slug]) */
  compareSlugs?: [string, string];
  initialPresetId?: string;
}

interface CombinedRow {
  tool: Tool;
  estimate: CostEstimate;
  llmMonthlyCost: number;
  totalMonthlyCost: number;
  effectiveTotalPer1k: number;
  isLlmBundled: boolean;
}

const RUN_STOPS = [
  500, 1000, 1500, 2500, 4000, 5000, 8000, 10000, 15000, 20000, 30000, 40000,
  60000, 80000, 100000,
];

function nearestStopIndex(runs: number): number {
  let closestIdx = 0;
  let smallestDiff = Infinity;
  RUN_STOPS.forEach((val, idx) => {
    const diff = Math.abs(val - runs);
    if (diff < smallestDiff) {
      smallestDiff = diff;
      closestIdx = idx;
    }
  });
  return closestIdx;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export default function PricingCalculator({
  tools,
  compareSlugs,
  initialPresetId = 'agency',
}: PricingCalculatorProps) {
  const defaultPreset =
    WORKLOAD_PRESETS.find((p) => p.id === initialPresetId) ?? WORKLOAD_PRESETS[1];

  const [runsStopIdx, setRunsStopIdx] = useState<number>(() =>
    nearestStopIndex(defaultPreset.runsPerMonth)
  );
  const [stepsPerWorkflow, setStepsPerWorkflow] = useState<number>(
    defaultPreset.stepsPerWorkflow
  );
  const [hasAiSteps, setHasAiSteps] = useState<boolean>(defaultPreset.hasAiSteps);
  const [billingCycle, setBillingCycle] = useState<'annual' | 'monthly'>('annual');
  const [openSourceOnly, setOpenSourceOnly] = useState<boolean>(false);
  const [includeSelfHostOps, setIncludeSelfHostOps] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);

  // LLM API Token Cost Controls (active when hasAiSteps is ON)
  const [llmModelId, setLlmModelId] = useState<string>('claude-sonnet');
  const [aiCallsPerRun, setAiCallsPerRun] = useState<number>(2);
  const [tokenProfileId, setTokenProfileId] = useState<TokenProfile['id']>('medium');
  const [usePromptCaching, setUsePromptCaching] = useState<boolean>(false);

  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const hasHydratedUrl = useRef<boolean>(false);
  const hasUserInteracted = useRef<boolean>(false);

  const runsPerMonth = RUN_STOPS[runsStopIdx];
  const isDuelMode = Boolean(compareSlugs);

  const activePreset = useMemo(
    () =>
      WORKLOAD_PRESETS.find(
        (p) =>
          p.runsPerMonth === runsPerMonth &&
          p.stepsPerWorkflow === stepsPerWorkflow &&
          p.hasAiSteps === hasAiSteps
      )?.id ?? null,
    [runsPerMonth, stepsPerWorkflow, hasAiSteps]
  );

  // Hydrate full calculator + LLM parameters from shareable URL
  useEffect(() => {
    if (typeof window === 'undefined' || hasHydratedUrl.current) return;
    hasHydratedUrl.current = true;
    const params = new URLSearchParams(window.location.search);
    if (!params.toString()) return;

    const runsParam = Number(params.get('runs'));
    const stepsParam = Number(params.get('steps'));
    const aiParam = params.get('ai');
    const cycleParam = params.get('cycle');
    const ossParam = params.get('oss');
    const opsParam = params.get('ops');
    const modelParam = params.get('model');
    const callsParam = Number(params.get('calls'));
    const ctxParam = params.get('ctx');
    const cacheParam = params.get('cache');

    let customized = false;
    if (!Number.isNaN(runsParam) && runsParam >= 100) {
      setRunsStopIdx(nearestStopIndex(runsParam));
      customized = true;
    }
    if (!Number.isNaN(stepsParam) && stepsParam >= 2 && stepsParam <= 25) {
      setStepsPerWorkflow(Math.round(stepsParam));
      customized = true;
    }
    if (aiParam === '1' || aiParam === 'true') {
      setHasAiSteps(true);
      customized = true;
    } else if (aiParam === '0' || aiParam === 'false') {
      setHasAiSteps(false);
      customized = true;
    }
    if (cycleParam === 'monthly' || cycleParam === 'annual') {
      setBillingCycle(cycleParam);
      customized = true;
    }
    if (!isDuelMode && (ossParam === '1' || ossParam === 'true')) {
      setOpenSourceOnly(true);
      customized = true;
    }
    if (opsParam === '1' || opsParam === 'true') {
      setIncludeSelfHostOps(true);
      customized = true;
    }
    if (modelParam && LLM_MODELS.some((m) => m.id === modelParam)) {
      setLlmModelId(modelParam);
      customized = true;
    }
    if (!Number.isNaN(callsParam) && callsParam >= 1 && callsParam <= 10) {
      setAiCallsPerRun(Math.round(callsParam));
      customized = true;
    }
    if (ctxParam === 'short' || ctxParam === 'medium' || ctxParam === 'long') {
      setTokenProfileId(ctxParam);
      customized = true;
    }
    if (cacheParam === '1' || cacheParam === 'true') {
      setUsePromptCaching(true);
      customized = true;
    }
    if (customized) {
      hasUserInteracted.current = true;
    }
  }, [isDuelMode]);

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    params.set('runs', String(runsPerMonth));
    params.set('steps', String(stepsPerWorkflow));
    if (hasAiSteps) {
      params.set('ai', '1');
      params.set('model', llmModelId);
      params.set('calls', String(aiCallsPerRun));
      params.set('ctx', tokenProfileId);
      if (usePromptCaching) params.set('cache', '1');
    }
    if (billingCycle === 'monthly') params.set('cycle', 'monthly');
    if (!isDuelMode && openSourceOnly) params.set('oss', '1');
    if (includeSelfHostOps) params.set('ops', '1');
    return params;
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !hasUserInteracted.current) return;
    const params = buildQueryParams();
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [
    runsPerMonth,
    stepsPerWorkflow,
    hasAiSteps,
    billingCycle,
    openSourceOnly,
    includeSelfHostOps,
    llmModelId,
    aiCallsPerRun,
    tokenProfileId,
    usePromptCaching,
    isDuelMode,
  ]);

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const params = buildQueryParams();
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const workload: WorkloadInput = useMemo(
    () => ({
      runsPerMonth,
      stepsPerWorkflow,
      hasAiSteps,
      billingCycle,
      includeSelfHostOps,
    }),
    [runsPerMonth, stepsPerWorkflow, hasAiSteps, billingCycle, includeSelfHostOps]
  );

  const llmEstimate = useMemo(() => {
    if (!hasAiSteps) return null;
    return calculateLlmCost({
      runsPerMonth,
      modelId: llmModelId,
      aiCallsPerRun,
      tokenProfileId,
      usePromptCaching,
    });
  }, [hasAiSteps, runsPerMonth, llmModelId, aiCallsPerRun, tokenProfileId, usePromptCaching]);

  const scopedTools = useMemo(() => {
    if (compareSlugs) {
      return tools.filter((t) => compareSlugs.includes(t.slug));
    }
    if (openSourceOnly) {
      return tools.filter((t) => t.openSource || t.selfHostable);
    }
    return tools;
  }, [tools, compareSlugs, openSourceOnly]);

  const computeRow = (tool: Tool): CombinedRow => {
    const estimate = calculateToolCost(tool, workload);
    const isLlmBundled = hasAiSteps && !tool.aiCapabilities.byokLlm;
    const llmMonthlyCost =
      hasAiSteps && llmEstimate && tool.aiCapabilities.byokLlm
        ? llmEstimate.monthlyLlmCost
        : 0;
    const totalMonthlyCost = round2(estimate.monthlyCost + llmMonthlyCost);
    const effectiveTotalPer1k = round2((totalMonthlyCost / runsPerMonth) * 1000);

    return {
      tool,
      estimate,
      llmMonthlyCost,
      totalMonthlyCost,
      effectiveTotalPer1k,
      isLlmBundled,
    };
  };

  const rankedResults: CombinedRow[] = useMemo(() => {
    return scopedTools
      .map(computeRow)
      .sort((a, b) => a.totalMonthlyCost - b.totalMonthlyCost);
  }, [scopedTools, workload, llmEstimate, hasAiSteps, runsPerMonth]);

  const zapierRow = useMemo(() => {
    const zapTool = tools.find((t) => t.slug === 'zapier');
    return zapTool ? computeRow(zapTool) : rankedResults[rankedResults.length - 1];
  }, [tools, workload, llmEstimate, hasAiSteps, runsPerMonth, rankedResults]);

  const maxCost = useMemo(() => {
    const highest = rankedResults.reduce(
      (acc, r) => Math.max(acc, r.totalMonthlyCost),
      0
    );
    return Math.max(highest, 1);
  }, [rankedResults]);

  const applyPreset = (preset: (typeof WORKLOAD_PRESETS)[number]) => {
    hasUserInteracted.current = true;
    setRunsStopIdx(nearestStopIndex(preset.runsPerMonth));
    setStepsPerWorkflow(preset.stepsPerWorkflow);
    setHasAiSteps(preset.hasAiSteps);
  };

  const cheapest = rankedResults[0];
  const priciest = rankedResults[rankedResults.length - 1];
  const annualSpread =
    cheapest && priciest
      ? Math.round((priciest.totalMonthlyCost - cheapest.totalMonthlyCost) * 12)
      : 0;

  return (
    <section
      aria-label="Workflow and LLM pricing calculator"
      className="rounded-lg border border-line bg-surface"
    >
      {/* Controls bar */}
      <div className="border-b border-line p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-semibold text-ink sm:text-lg">
              {isDuelMode
                ? 'Interactive cost duel'
                : 'Monthly workflow + LLM cost ledger'}
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Adjust monthly runs, step depth, and LLM API tokens to compare real total invoices.
            </p>
          </div>

          {/* Preset pills */}
          <div
            className="flex flex-wrap gap-1.5 lg:shrink-0 lg:flex-nowrap"
            role="group"
            aria-label="Workload presets"
          >
            {WORKLOAD_PRESETS.map((preset) => {
              const isSelected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface text-ink-muted hover:border-slate-300 hover:text-ink'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliders + toggles grid */}
        <div className="mt-6 grid gap-6 md:grid-cols-12">
          {/* Slider 1: Runs per month */}
          <div className="md:col-span-4">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="runs-slider"
                className="text-xs font-medium text-ink-muted"
              >
                Workflow runs per month
              </label>
              <span className="font-mono text-base font-semibold text-ink tabular-nums">
                {runsPerMonth.toLocaleString()}
              </span>
            </div>
            <input
              id="runs-slider"
              type="range"
              min={0}
              max={RUN_STOPS.length - 1}
              step={1}
              value={runsStopIdx}
              onChange={(e) => {
                hasUserInteracted.current = true;
                setRunsStopIdx(Number(e.target.value));
              }}
              className="ledger-slider mt-3"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-muted">
              <span>500</span>
              <span>8,000</span>
              <span>100,000</span>
            </div>
          </div>

          {/* Slider 2: Steps per workflow */}
          <div className="md:col-span-4">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="steps-slider"
                className="text-xs font-medium text-ink-muted"
              >
                Steps per workflow (incl. trigger)
              </label>
              <span className="font-mono text-base font-semibold text-ink tabular-nums">
                {stepsPerWorkflow} steps
              </span>
            </div>
            <input
              id="steps-slider"
              type="range"
              min={2}
              max={25}
              step={1}
              value={stepsPerWorkflow}
              onChange={(e) => {
                hasUserInteracted.current = true;
                setStepsPerWorkflow(Number(e.target.value));
              }}
              className="ledger-slider mt-3"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-muted">
              <span>2 (simple)</span>
              <span>10 (agent)</span>
              <span>25 (heavy)</span>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-col justify-between gap-2.5 md:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">Billing cycle</span>
              <div className="inline-flex rounded-md border border-line bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    hasUserInteracted.current = true;
                    setBillingCycle('annual');
                  }}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    billingCycle === 'annual'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Annual
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hasUserInteracted.current = true;
                    setBillingCycle('monthly');
                  }}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    billingCycle === 'monthly'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={hasAiSteps}
                  onChange={(e) => {
                    hasUserInteracted.current = true;
                    setHasAiSteps(e.target.checked);
                  }}
                  className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                />
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Add LLM API token cost
              </label>

              <label
                className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink"
                title={`Adds ~$${SELF_HOST_OPS_MONTHLY_USD}/mo (~2 hrs @ $60/hr) for Docker updates, SSL, backups & uptime monitoring`}
              >
                <input
                  type="checkbox"
                  checked={includeSelfHostOps}
                  onChange={(e) => {
                    hasUserInteracted.current = true;
                    setIncludeSelfHostOps(e.target.checked);
                  }}
                  className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                />
                <Wrench className="h-3.5 w-3.5 text-blue-600" />
                Include self-hosted ops (+${SELF_HOST_OPS_MONTHLY_USD}/mo)
              </label>

              {!isDuelMode && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={openSourceOnly}
                    onChange={(e) => {
                      hasUserInteracted.current = true;
                      setOpenSourceOnly(e.target.checked);
                    }}
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                  <Server className="h-3.5 w-3.5 text-ink-muted" />
                  Open-source / self-hostable
                </label>
              )}
            </div>
          </div>
        </div>

        {/* LLM Token Cost Controls Drawer (Expands when AI toggle is active) */}
        {hasAiSteps && llmEstimate && (
          <div className="mt-5 rounded-md border border-amber-200/90 bg-amber-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Cpu className="h-4 w-4 text-amber-700" />
                <span>BYOK LLM API token estimator</span>
              </div>
              <div className="font-mono text-xs font-semibold text-amber-900 tabular-nums">
                Est. LLM API bill: {formatMoney(llmEstimate.monthlyLlmCost)}/mo
                {usePromptCaching && llmEstimate.cacheSavings > 0 && (
                  <span className="ml-2 font-sans font-medium text-savings">
                    (cache saves {formatMoney(llmEstimate.cacheSavings)}/mo)
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label
                  htmlFor="llm-model-select"
                  className="block text-[11px] font-medium text-ink-muted"
                >
                  Model provider & tier
                </label>
                <select
                  id="llm-model-select"
                  value={llmModelId}
                  onChange={(e) => {
                    hasUserInteracted.current = true;
                    setLlmModelId(e.target.value);
                  }}
                  className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                >
                  <optgroup label="Economy (High-Volume)">
                    {LLM_MODELS.filter((m) => m.tier === 'economy').map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M} / ${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Balanced (Production)">
                    {LLM_MODELS.filter((m) => m.tier === 'balanced').map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M} / ${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Flagship (Heavy Reasoning)">
                    {LLM_MODELS.filter((m) => m.tier === 'flagship').map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M} / ${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="lg:col-span-3">
                <div className="flex items-baseline justify-between">
                  <label
                    htmlFor="ai-calls-slider"
                    className="text-[11px] font-medium text-ink-muted"
                  >
                    LLM calls per run
                  </label>
                  <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                    {aiCallsPerRun} {aiCallsPerRun === 1 ? 'call' : 'calls'}
                  </span>
                </div>
                <input
                  id="ai-calls-slider"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={aiCallsPerRun}
                  onChange={(e) => {
                    hasUserInteracted.current = true;
                    setAiCallsPerRun(Number(e.target.value));
                  }}
                  className="ledger-slider mt-2.5"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="token-profile-select"
                  className="block text-[11px] font-medium text-ink-muted"
                >
                  Tokens per LLM call
                </label>
                <select
                  id="token-profile-select"
                  value={tokenProfileId}
                  onChange={(e) => {
                    hasUserInteracted.current = true;
                    setTokenProfileId(e.target.value as TokenProfile['id']);
                  }}
                  className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                >
                  {TOKEN_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.label} ({profile.summary})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end lg:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 pb-1.5 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={usePromptCaching}
                    onChange={(e) => {
                      hasUserInteracted.current = true;
                      setUsePromptCaching(e.target.checked);
                    }}
                    className="h-4 w-4 rounded border-slate-300 accent-amber-600"
                  />
                  Prompt cache
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Instant summary strip + Shareable scenario button */}
        {cheapest && priciest && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-slate-50 px-3.5 py-2.5 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Lowest total bill:{' '}
                <strong className="font-semibold text-ink">{cheapest.tool.name}</strong>{' '}
                (
                <span className="font-mono font-medium text-savings">
                  {formatMoney(cheapest.totalMonthlyCost)}/mo
                </span>
                )
              </span>
              {annualSpread > 0 && (
                <span>
                  Annual spread vs {priciest.tool.shortName}:{' '}
                  <strong className="font-mono font-semibold text-savings">
                    save {formatMoney(annualSpread)}/year
                  </strong>
                </span>
              )}
              {(hasAiSteps || includeSelfHostOps) && (
                <span className="inline-flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-700" />
                    Platform
                  </span>
                  {includeSelfHostOps && (
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-600" />
                      DevOps ops
                    </span>
                  )}
                  {hasAiSteps && (
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-600" />
                      LLM API
                    </span>
                  )}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex shrink-0 items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-slate-300 hover:text-accent"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-savings" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5 text-ink-muted" />
                  <span>Copy scenario link</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Ledger rows */}
      <div className="divide-y divide-line">
        {/* Table header (desktop) */}
        <div className="hidden grid-cols-12 items-center gap-4 bg-slate-50/70 px-6 py-2.5 text-xs font-medium text-ink-muted md:grid">
          <div className="col-span-3">Platform & billing unit</div>
          <div className="col-span-3">
            {hasAiSteps ? 'Platform + LLM split' : 'Relative monthly cost'}
          </div>
          <div className="col-span-2 text-right">
            {hasAiSteps ? 'Est. total / mo' : 'Est. monthly'}
          </div>
          <div className="col-span-4 text-right">Details & action</div>
        </div>

        {rankedResults.map((row, index) => {
          const {
            tool,
            estimate,
            llmMonthlyCost,
            totalMonthlyCost,
            effectiveTotalPer1k,
            isLlmBundled,
          } = row;

          const purePlatformCost = round2(estimate.monthlyCost - estimate.selfHostOpsCost);
          const platformWidthPct =
            purePlatformCost === 0
              ? llmMonthlyCost > 0 || estimate.selfHostOpsCost > 0
                ? 0
                : 3
              : Math.max(2, Math.min(100, (purePlatformCost / maxCost) * 100));

          const opsWidthPct =
            estimate.selfHostOpsCost > 0
              ? Math.max(
                  2,
                  Math.min(100 - platformWidthPct, (estimate.selfHostOpsCost / maxCost) * 100)
                )
              : 0;

          const llmWidthPct =
            llmMonthlyCost > 0
              ? Math.max(
                  2,
                  Math.min(
                    100 - platformWidthPct - opsWidthPct,
                    (llmMonthlyCost / maxCost) * 100
                  )
                )
              : 0;

          const savingsVsZapier =
            zapierRow && tool.slug !== 'zapier'
              ? Math.round(zapierRow.totalMonthlyCost - totalMonthlyCost)
              : 0;

          const isExpanded = expandedSlug === tool.slug;
          const isTopPick = index === 0;
          const isMostExpensive =
            rankedResults.length > 2 &&
            totalMonthlyCost === maxCost &&
            totalMonthlyCost > 0;

          const outboundUrl = buildOutboundUrl(
            tool.affiliateUrl,
            tool.slug,
            isDuelMode ? 'duel_calc' : 'home_calc'
          );

          return (
            <div
              key={tool.slug}
              className={`transition-colors ${
                isExpanded ? 'bg-slate-50/60' : 'hover:bg-slate-50/40'
              }`}
            >
              <div className="grid grid-cols-1 items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-12 md:gap-4">
                {/* Col 1: Platform name & billing unit */}
                <div className="md:col-span-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/tools/${tool.slug}`}
                      className="text-sm font-semibold text-ink hover:text-accent"
                    >
                      {tool.name}
                    </a>
                    {isTopPick && (
                      <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-accent">
                        Lowest cost
                      </span>
                    )}
                    {tool.selfHostable && (
                      <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted">
                        Self-hostable
                      </span>
                    )}
                    {estimate.isRuntimeEstimate && (
                      <span
                        className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-800"
                        title="Estimated from typical lightweight webhook duration; AI or headless browser scraping can cost 3x–10x more."
                      >
                        Est. runtime
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {estimate.tierName} ({tool.billing.unitLabel.toLowerCase()})
                  </div>
                </div>

                {/* Col 2: Signature proportional stacked cost bar */}
                <div className="md:col-span-3">
                  <div className="flex h-3 w-full overflow-hidden rounded-xs bg-slate-100">
                    {platformWidthPct > 0 && (
                      <div
                        className={`h-full transition-all duration-200 ${
                          isTopPick
                            ? 'bg-accent'
                            : isMostExpensive
                              ? 'bg-red-700/80'
                              : 'bg-slate-700'
                        }`}
                        style={{ width: `${platformWidthPct}%` }}
                      />
                    )}
                    {opsWidthPct > 0 && (
                      <div
                        className="h-full bg-blue-600 transition-all duration-200"
                        style={{ width: `${opsWidthPct}%` }}
                        title={`Self-hosted DevOps maintenance (~2 hr/mo): ${formatMoney(estimate.selfHostOpsCost)}/mo`}
                      />
                    )}
                    {llmWidthPct > 0 && (
                      <div
                        className="h-full bg-amber-600 transition-all duration-200"
                        style={{ width: `${llmWidthPct}%` }}
                        title={`LLM API tokens: ${formatMoney(llmMonthlyCost)}/mo`}
                      />
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                    {hasAiSteps ? (
                      <span className="font-mono tabular-nums">
                        {isLlmBundled
                          ? 'LLM bundled in credits'
                          : estimate.selfHostOpsCost > 0
                            ? `VPS ${formatMoney(purePlatformCost)} + Ops ${formatMoney(estimate.selfHostOpsCost)} + LLM ${formatMoney(llmMonthlyCost)}`
                            : `Tool ${formatMoney(estimate.monthlyCost)} + LLM ${formatMoney(llmMonthlyCost)}`}
                      </span>
                    ) : (
                      <span className="font-mono tabular-nums">
                        {estimate.isSelfHostedInfraOnly
                          ? estimate.selfHostOpsCost > 0
                            ? `VPS ${formatMoney(purePlatformCost)} + Ops ${formatMoney(estimate.selfHostOpsCost)}`
                            : 'VPS only (excl. DevOps ops)'
                          : `${estimate.billableUnits.toLocaleString()} ${estimate.unitLabel.toLowerCase()}`}
                      </span>
                    )}
                    {savingsVsZapier > 10 && !isDuelMode && (
                      <span className="font-medium text-savings tabular-nums">
                        Save {formatMoney(savingsVsZapier)}/mo
                      </span>
                    )}
                  </div>
                </div>

                {/* Col 3: Monthly price */}
                <div className="flex items-baseline justify-between md:col-span-2 md:block md:text-right">
                  <span className="text-xs text-ink-muted md:hidden">Estimated monthly</span>
                  <div>
                    <div className="font-mono text-lg font-semibold text-ink tabular-nums">
                      {formatMoney(totalMonthlyCost)}
                      <span className="text-xs font-normal text-ink-muted">/mo</span>
                    </div>
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatMoney(effectiveTotalPer1k)} / 1k runs
                    </div>
                  </div>
                </div>

                {/* Col 4: Expand math + Affiliate/Pricing CTA */}
                <div className="flex items-center justify-end gap-2 md:col-span-4">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSlug(isExpanded ? null : tool.slug)
                    }
                    aria-expanded={isExpanded}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-slate-300 hover:text-ink"
                  >
                    Inspect math
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <a
                    href={outboundUrl}
                    target="_blank"
                    onClick={() =>
                      trackOutboundClick(tool.slug, isDuelMode ? 'duel_calc' : 'home_calc')
                    }
                    rel={
                      tool.affiliateProgram.isPartnerLink
                        ? 'sponsored nofollow noopener noreferrer'
                        : 'nofollow noopener noreferrer'
                    }
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      isTopPick
                        ? 'bg-accent text-white hover:bg-accent-hover'
                        : 'bg-ink text-white hover:bg-slate-800'
                    }`}
                  >
                    {tool.affiliateCta}
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
                  </a>
                </div>
              </div>

              {/* Expandable Formula & Catch Breakdown */}
              {isExpanded && (
                <div className="border-t border-line bg-slate-50 px-4 py-4 sm:px-6">
                  <div className="grid gap-4 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <div className="text-xs font-semibold text-ink">
                        Platform billing math ({formatMoney(estimate.monthlyCost)}/mo)
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink">
                        {estimate.formulaSummary}
                      </p>

                      {hasAiSteps && llmEstimate && (
                        <div className="mt-3 rounded border border-amber-200/80 bg-amber-50/60 px-3 py-2">
                          <div className="text-xs font-semibold text-ink">
                            {isLlmBundled
                              ? 'LLM API cost: bundled inside managed agent credits'
                              : `LLM API token math (${formatMoney(llmMonthlyCost)}/mo)`}
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            {isLlmBundled
                              ? `${tool.name} does not expose BYOK API billing; model inference is metered inside its credit pool.`
                              : `${llmEstimate.formulaSummary} -> In ${formatMoney(llmEstimate.inputCost)} + Out ${formatMoney(llmEstimate.outputCost)}`}
                          </p>
                        </div>
                      )}

                      <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                        {tool.billing.unitExplanation}
                      </p>
                      {estimate.tierNote && (
                        <p className="mt-2 text-xs font-medium text-accent">
                          Plan note: {estimate.tierNote}
                        </p>
                      )}
                      {estimate.hasOverage && (
                        <p className="mt-1.5 text-xs text-ink-muted">
                          Includes approx.{' '}
                          <span className="font-mono font-medium text-ink">
                            {formatMoney(estimate.overageCost)}/mo
                          </span>{' '}
                          in overage/compute scaling above base allowance.
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-5 md:border-l md:border-line md:pl-5">
                      <div className="text-xs font-semibold text-ink">
                        Watch out for
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        {tool.hiddenCatch}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs">
                        <a
                          href={`/tools/${tool.slug}`}
                          className="font-medium text-accent hover:underline"
                        >
                          Full {tool.shortName} review
                        </a>
                        <a
                          href={`/alternatives/${tool.slug}`}
                          className="font-medium text-ink-muted hover:text-ink hover:underline"
                        >
                          {tool.shortName} alternatives
                        </a>
                        <a
                          href={`/roi-calculator?target=${tool.slug}`}
                          className="font-medium text-ink-muted hover:text-ink hover:underline"
                        >
                          Migration ROI brief
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer note & transparent calculation assumptions inside calculator */}
      <div className="border-t border-line bg-slate-50/50 px-4 py-3 text-xs text-ink-muted sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAssumptions((prev) => !prev)}
            aria-expanded={showAssumptions}
            className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent"
          >
            <Info className="h-3.5 w-3.5 text-accent" />
            <span>Calculation assumptions & caveats</span>
            {showAssumptions ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <a
            href="/roi-calculator"
            className="font-medium text-accent hover:underline"
          >
            Build a CFO Migration ROI Brief
          </a>
        </div>

        {showAssumptions && (
          <ul className="mt-3 grid gap-2 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted md:grid-cols-2">
            <li>
              <strong className="font-medium text-ink">Self-hosted TCO:</strong> Base VPS rows ($6–$28/mo) exclude setup, Docker upgrades, SSL, backups, and uptime monitoring. Enable <em>Include self-hosted ops</em> above to factor ~2 hrs/mo ($120/mo).
            </li>
            <li>
              <strong className="font-medium text-ink">CPU-second variance (Latenode):</strong> Assumes lightweight ~2.5s–3.5s webhook/API runs (Free caps at 5 flows &amp; 1 worker). Headless browser scraping or slow AI waits can multiply runtime cost 3x–10x.
            </li>
            <li>
              <strong className="font-medium text-ink">Webhooks vs polling:</strong> Calculations assume instant webhook triggers. Frequent 1-minute polling triggers burn extra Make credits even when no records change.
            </li>
            <li>
              <strong className="font-medium text-ink">Verify final quotes:</strong> SaaS tiers and overage policies shift often. Always confirm current pricing on the vendor's official pricing page before migrating.
            </li>
          </ul>
        )}
      </div>
    </section>
  );
}
