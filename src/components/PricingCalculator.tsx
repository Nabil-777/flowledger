import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink, Link2, Server, Sparkles } from 'lucide-react';
import type { Tool } from '../lib/schema';
import {
  calculateAllTools,
  formatMoney,
  WORKLOAD_PRESETS,
  type WorkloadInput,
} from '../lib/pricing-engine';
import { buildOutboundUrl, trackOutboundClick } from '../config/site';

interface PricingCalculatorProps {
  tools: Tool[];
  /** Optional: restrict rows to a 2-tool head-to-head duel (used on /compare/[slug]) */
  compareSlugs?: [string, string];
  initialPresetId?: string;
}

/**
 * Logarithmic slider stops for monthly runs so users can adjust smoothly
 * between 500 runs/mo and 100,000 runs/mo without cramping the low end.
 */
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

  // Hydrate calculator parameters from shareable URL (?runs=20000&steps=10&ai=1&cycle=monthly&oss=1)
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
    if (customized) {
      hasUserInteracted.current = true;
    }
  }, [isDuelMode]);

  // Keep query string synced after user adjusts controls for effortless sharing
  useEffect(() => {
    if (typeof window === 'undefined' || !hasUserInteracted.current) return;
    const params = new URLSearchParams();
    params.set('runs', String(runsPerMonth));
    params.set('steps', String(stepsPerWorkflow));
    if (hasAiSteps) params.set('ai', '1');
    if (billingCycle === 'monthly') params.set('cycle', 'monthly');
    if (!isDuelMode && openSourceOnly) params.set('oss', '1');
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [runsPerMonth, stepsPerWorkflow, hasAiSteps, billingCycle, openSourceOnly, isDuelMode]);

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('runs', String(runsPerMonth));
    params.set('steps', String(stepsPerWorkflow));
    if (hasAiSteps) params.set('ai', '1');
    if (billingCycle === 'monthly') params.set('cycle', 'monthly');
    if (!isDuelMode && openSourceOnly) params.set('oss', '1');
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
    }),
    [runsPerMonth, stepsPerWorkflow, hasAiSteps, billingCycle]
  );

  const scopedTools = useMemo(() => {
    if (compareSlugs) {
      return tools.filter((t) => compareSlugs.includes(t.slug));
    }
    if (openSourceOnly) {
      return tools.filter((t) => t.openSource || t.selfHostable);
    }
    return tools;
  }, [tools, compareSlugs, openSourceOnly]);

  const rankedResults = useMemo(
    () => calculateAllTools(scopedTools, workload),
    [scopedTools, workload]
  );

  // Reference baseline: Zapier if visible, otherwise most expensive platform in current view
  const zapierRow = useMemo(() => {
    const all = calculateAllTools(tools, workload);
    return all.find((r) => r.tool.slug === 'zapier') ?? all[all.length - 1];
  }, [tools, workload]);

  const maxCost = useMemo(() => {
    const highest = rankedResults.reduce(
      (acc, r) => Math.max(acc, r.estimate.monthlyCost),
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
      ? Math.round((priciest.estimate.monthlyCost - cheapest.estimate.monthlyCost) * 12)
      : 0;

  return (
    <section
      aria-label="Workflow pricing calculator"
      className="rounded-lg border border-line bg-surface"
    >
      {/* Controls bar */}
      <div className="border-b border-line p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-semibold text-ink sm:text-lg">
              {isDuelMode
                ? 'Interactive cost duel'
                : 'Monthly workflow cost ledger'}
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Adjust monthly runs and step depth to compare real bills across different vendor metering units.
            </p>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap gap-1.5 lg:shrink-0 lg:flex-nowrap" role="group" aria-label="Workload presets">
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

            <div className="flex flex-wrap items-center gap-3 pt-1">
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
                Includes AI / LLM steps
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

        {/* Instant summary strip + Shareable scenario button */}
        {cheapest && priciest && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-slate-50 px-3.5 py-2.5 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Lowest cost at this workload:{' '}
                <strong className="font-semibold text-ink">{cheapest.tool.name}</strong>{' '}
                (<span className="font-mono font-medium text-savings">{formatMoney(cheapest.estimate.monthlyCost)}/mo</span>)
              </span>
              {annualSpread > 0 && (
                <span>
                  Annual spread vs {priciest.tool.shortName}:{' '}
                  <strong className="font-mono font-semibold text-savings">
                    save {formatMoney(annualSpread)}/year
                  </strong>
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
          <div className="col-span-3">Relative monthly cost</div>
          <div className="col-span-2 text-right">Est. monthly</div>
          <div className="col-span-4 text-right">Details & action</div>
        </div>

        {rankedResults.map(({ tool, estimate }, index) => {
          const widthPct =
            estimate.monthlyCost === 0
              ? 3
              : Math.max(4, Math.min(100, Math.round((estimate.monthlyCost / maxCost) * 100)));

          const savingsVsZapier =
            zapierRow && tool.slug !== 'zapier'
              ? Math.round(zapierRow.estimate.monthlyCost - estimate.monthlyCost)
              : 0;

          const isExpanded = expandedSlug === tool.slug;
          const isTopPick = index === 0;
          const isMostExpensive =
            rankedResults.length > 2 &&
            estimate.monthlyCost === maxCost &&
            estimate.monthlyCost > 0;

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
                  </div>
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {estimate.tierName} ({tool.billing.unitLabel.toLowerCase()})
                  </div>
                </div>

                {/* Col 2: Signature proportional cost bar */}
                <div className="md:col-span-3">
                  <div className="flex items-center gap-3">
                    <div className="h-3 flex-1 overflow-hidden rounded-xs bg-slate-100">
                      <div
                        className={`h-full rounded-xs transition-all duration-200 ${
                          isTopPick
                            ? 'bg-accent'
                            : isMostExpensive
                              ? 'bg-red-700/80'
                              : 'bg-slate-700'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                    <span className="font-mono tabular-nums">
                      {estimate.isSelfHostedInfraOnly
                        ? `${estimate.billableUnits.toLocaleString()} runs (flat VPS)`
                        : `${estimate.billableUnits.toLocaleString()} ${estimate.unitLabel.toLowerCase()}`}
                    </span>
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
                      {formatMoney(estimate.monthlyCost)}
                      <span className="text-xs font-normal text-ink-muted">/mo</span>
                    </div>
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatMoney(estimate.effectivePer1kRuns)} / 1k runs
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
                        How this estimate is calculated
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink">
                        {estimate.formulaSummary}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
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
                          href={tool.pricingUrl}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="text-ink-muted hover:text-ink hover:underline"
                        >
                          Official pricing page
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

      {/* Footer note inside calculator */}
      <div className="border-t border-line bg-slate-50/50 px-4 py-3 text-xs text-ink-muted sm:px-6">
        BYOK LLM token usage (OpenAI, Anthropic, Gemini) is excluded when tools connect directly to your own API key. Click any platform's{' '}
        <strong className="font-medium text-ink">Inspect math</strong> toggle to audit the exact unit conversion.
      </div>
    </section>
  );
}
