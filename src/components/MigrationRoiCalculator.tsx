import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, FileText, Link2, Printer } from 'lucide-react';
import type { Tool } from '../lib/schema';
import { formatMoney } from '../lib/pricing-engine';
import {
  buildExecutiveReportText,
  calculateAllMigrationRois,
  type MigrationRoiInput,
} from '../lib/roi-engine';
import { buildOutboundUrl, trackOutboundClick } from '../config/site';
import { getUiCopy, type Locale } from '../lib/i18n';

interface MigrationRoiCalculatorProps {
  tools: Tool[];
  lang?: Locale;
}

const BILL_PRESETS = [89, 189, 289, 508, 999];

export default function MigrationRoiCalculator({
  tools,
  lang = 'en',
}: MigrationRoiCalculatorProps) {
  const ui = getUiCopy(lang);
  const copy = ui.roi;
  const calcCopy = ui.calc;
  const [currentMonthlyBill, setCurrentMonthlyBill] = useState<number>(289);
  const [runsPerMonth, setRunsPerMonth] = useState<number>(8000);
  const [stepsPerWorkflow, setStepsPerWorkflow] = useState<number>(6);
  const [workflowsToMigrate, setWorkflowsToMigrate] = useState<number>(8);
  const [hoursPerWorkflow, setHoursPerWorkflow] = useState<number>(1);
  const [hourlyRateUsd, setHourlyRateUsd] = useState<number>(75);
  const [billingCycle, setBillingCycle] = useState<'annual' | 'monthly'>('annual');
  const [selectedSlug, setSelectedSlug] = useState<string>('make');
  const [reportFormat, setReportFormat] = useState<'plain' | 'markdown'>('plain');

  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const hasHydrated = useRef<boolean>(false);
  const hasInteracted = useRef<boolean>(false);

  // Hydrate ROI inputs from shareable query parameters
  useEffect(() => {
    if (typeof window === 'undefined' || hasHydrated.current) return;
    hasHydrated.current = true;
    const p = new URLSearchParams(window.location.search);
    if (!p.toString()) return;

    const bill = Number(p.get('bill'));
    const runs = Number(p.get('runs'));
    const steps = Number(p.get('steps'));
    const flows = Number(p.get('flows'));
    const hrs = Number(p.get('hrs'));
    const rate = Number(p.get('rate'));
    const target = p.get('target');

    if (!Number.isNaN(bill) && bill >= 10 && bill <= 10000) setCurrentMonthlyBill(bill);
    if (!Number.isNaN(runs) && runs >= 500 && runs <= 250000) setRunsPerMonth(runs);
    if (!Number.isNaN(steps) && steps >= 2 && steps <= 25) setStepsPerWorkflow(steps);
    if (!Number.isNaN(flows) && flows >= 1 && flows <= 100) setWorkflowsToMigrate(flows);
    if (!Number.isNaN(hrs) && hrs >= 0.25 && hrs <= 8) setHoursPerWorkflow(hrs);
    if (!Number.isNaN(rate) && rate >= 0 && rate <= 400) setHourlyRateUsd(rate);
    if (target && tools.some((t) => t.slug === target && t.slug !== 'zapier')) {
      setSelectedSlug(target);
    }
    hasInteracted.current = true;
  }, [tools]);

  const buildShareUrl = () => {
    if (typeof window === 'undefined') return 'https://www.saasburn.com/roi-calculator';
    const p = new URLSearchParams({
      bill: String(currentMonthlyBill),
      runs: String(runsPerMonth),
      steps: String(stepsPerWorkflow),
      flows: String(workflowsToMigrate),
      hrs: String(hoursPerWorkflow),
      rate: String(hourlyRateUsd),
      target: selectedSlug,
    });
    return `${window.location.origin}${window.location.pathname}?${p.toString()}`;
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !hasInteracted.current) return;
    const url = new URL(buildShareUrl());
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }, [
    currentMonthlyBill,
    runsPerMonth,
    stepsPerWorkflow,
    workflowsToMigrate,
    hoursPerWorkflow,
    hourlyRateUsd,
    selectedSlug,
  ]);

  const roiInput: MigrationRoiInput = useMemo(
    () => ({
      currentMonthlyBill,
      currentPlatformName: 'Zapier',
      workflowsToMigrate,
      hoursPerWorkflow,
      hourlyRateUsd,
      workload: {
        runsPerMonth,
        stepsPerWorkflow,
        hasAiSteps: false,
        billingCycle,
      },
    }),
    [
      currentMonthlyBill,
      workflowsToMigrate,
      hoursPerWorkflow,
      hourlyRateUsd,
      runsPerMonth,
      stepsPerWorkflow,
      billingCycle,
    ]
  );

  const allTargets = useMemo(
    () => calculateAllMigrationRois(tools, roiInput, 'zapier'),
    [tools, roiInput]
  );

  const activeResult = useMemo(
    () =>
      allTargets.find((r) => r.tool.slug === selectedSlug) ?? allTargets[0],
    [allTargets, selectedSlug]
  );

  const shareUrl = useMemo(
    () => buildShareUrl(),
    [
      currentMonthlyBill,
      runsPerMonth,
      stepsPerWorkflow,
      workflowsToMigrate,
      hoursPerWorkflow,
      hourlyRateUsd,
      selectedSlug,
    ]
  );

  const executiveMemo = useMemo(() => {
    if (!activeResult) return '';
    return buildExecutiveReportText(activeResult, roiInput, shareUrl, reportFormat);
  }, [activeResult, roiInput, shareUrl, reportFormat]);

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(executiveMemo);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      setCopiedReport(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handlePrintPdf = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  if (!activeResult) return null;

  const ctaUrl = buildOutboundUrl(
    activeResult.tool.affiliateUrl,
    activeResult.tool.slug,
    'roi_report'
  );

  return (
    <div className="space-y-8">
      {/* Main 2-column ROI engine */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Left: Current Spend & Migration Effort Inputs */}
        <div className="no-print rounded-lg border border-line bg-surface p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-ink">
            {copy.step1Title}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {copy.step1Subtitle}
          </p>

          <div className="mt-5 space-y-5">
            {/* Current monthly bill */}
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="roi-bill" className="text-xs font-medium text-ink">
                  {copy.currentBill}
                </label>
                <span dir="ltr" className="font-mono text-base font-semibold text-alert tabular-nums">
                  {formatMoney(currentMonthlyBill)}/mo
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  id="roi-bill"
                  type="number"
                  min={19}
                  max={10000}
                  step={10}
                  dir="ltr"
                  value={currentMonthlyBill}
                  onChange={(e) => {
                    hasInteracted.current = true;
                    setCurrentMonthlyBill(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="w-28 rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-sm font-semibold text-ink focus:border-accent focus:bg-surface focus:outline-none"
                />
                <div dir="ltr" className="flex flex-wrap gap-1">
                  {BILL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        hasInteracted.current = true;
                        setCurrentMonthlyBill(preset);
                        // Roughly align monthly runs to realistic Zapier invoice tier
                        if (preset <= 100) setRunsPerMonth(1500);
                        else if (preset <= 200) setRunsPerMonth(4000);
                        else if (preset <= 350) setRunsPerMonth(8000);
                        else if (preset <= 600) setRunsPerMonth(20000);
                        else setRunsPerMonth(40000);
                      }}
                      className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                        currentMonthlyBill === preset
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line bg-surface text-ink-muted hover:text-ink'
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Monthly runs & steps */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="roi-runs" className="block text-xs font-medium text-ink">
                  {copy.monthlyRuns}
                </label>
                <input
                  id="roi-runs"
                  type="number"
                  min={500}
                  max={250000}
                  step={500}
                  dir="ltr"
                  value={runsPerMonth}
                  onChange={(e) => {
                    hasInteracted.current = true;
                    setRunsPerMonth(Math.max(100, Number(e.target.value) || 500));
                  }}
                  className="mt-1.5 w-full rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="roi-steps" className="block text-xs font-medium text-ink">
                  {copy.avgSteps}
                </label>
                <input
                  id="roi-steps"
                  type="number"
                  min={2}
                  max={25}
                  dir="ltr"
                  value={stepsPerWorkflow}
                  onChange={(e) => {
                    hasInteracted.current = true;
                    setStepsPerWorkflow(
                      Math.max(2, Math.min(25, Number(e.target.value) || 6))
                    );
                  }}
                  className="mt-1.5 w-full rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            {/* Workflows count */}
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="roi-flows" className="text-xs font-medium text-ink">
                  {copy.workflowsCount}
                </label>
                <span dir="ltr" className="font-mono text-sm font-semibold text-ink tabular-nums">
                  {workflowsToMigrate}
                </span>
              </div>
              <input
                id="roi-flows"
                type="range"
                min={1}
                max={40}
                value={workflowsToMigrate}
                onChange={(e) => {
                  hasInteracted.current = true;
                  setWorkflowsToMigrate(Number(e.target.value));
                }}
                className="ledger-slider mt-2"
              />
            </div>

            {/* Labor effort & hourly rate */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="roi-hrs" className="block text-xs font-medium text-ink">
                  {copy.hoursPerFlow}
                </label>
                <select
                  id="roi-hrs"
                  dir="ltr"
                  value={hoursPerWorkflow}
                  onChange={(e) => {
                    hasInteracted.current = true;
                    setHoursPerWorkflow(Number(e.target.value));
                  }}
                  className="mt-1.5 w-full rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none"
                >
                  <option value={0.5}>0.5 hr</option>
                  <option value={1}>1.0 hr</option>
                  <option value={2}>2.0 hrs</option>
                  <option value={3}>3.0 hrs</option>
                </select>
              </div>

              <div>
                <label htmlFor="roi-rate" className="block text-xs font-medium text-ink">
                  {copy.hourlyRate}
                </label>
                <input
                  id="roi-rate"
                  type="number"
                  min={0}
                  max={400}
                  step={5}
                  dir="ltr"
                  value={hourlyRateUsd}
                  onChange={(e) => {
                    hasInteracted.current = true;
                    setHourlyRateUsd(Math.max(0, Number(e.target.value) || 0));
                  }}
                  className="mt-1.5 w-full rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            {/* Target billing cycle */}
            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="text-xs font-medium text-ink-muted">{copy.targetBilling}</span>
              <div className="inline-flex rounded-md border border-line bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    billingCycle === 'annual' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  {calcCopy.annual}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    billingCycle === 'monthly' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  {calcCopy.monthly}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Target Comparison & Executive KPIs */}
        <div className="space-y-5 lg:col-span-7">
          {/* KPI Summary Grid for Selected Target */}
          <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-accent">
                  {copy.selectedTarget}
                </div>
                <h2 dir="ltr" className="mt-0.5 inline-block text-xl font-bold text-ink">
                  Zapier → {activeResult.tool.name}
                </h2>
              </div>

              <a
                href={ctaUrl}
                target="_blank"
                onClick={() => trackOutboundClick(activeResult.tool.slug, 'roi_report')}
                rel={
                  activeResult.tool.affiliateProgram.isPartnerLink
                    ? 'sponsored nofollow noopener noreferrer'
                    : 'nofollow noopener noreferrer'
                }
                className="no-print inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
              >
                {activeResult.tool.affiliateCta}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-line bg-slate-50/70 p-3.5">
                <div className="text-xs text-ink-muted">{copy.annualSavings}</div>
                <div
                  dir="ltr"
                  className={`mt-1 inline-block font-mono text-xl font-bold tabular-nums ${
                    activeResult.annualSavings > 0 ? 'text-savings' : 'text-alert'
                  }`}
                >
                  {activeResult.annualSavings >= 0 ? '' : '-'}
                  {formatMoney(Math.abs(activeResult.annualSavings))}
                </div>
                <div dir="ltr" className="mt-0.5 text-[11px] text-ink-muted">
                  -{activeResult.savingsPct}%
                </div>
              </div>

              <div className="rounded-md border border-line bg-slate-50/70 p-3.5">
                <div className="text-xs text-ink-muted">{copy.breakEven}</div>
                <div dir="ltr" className="mt-1 inline-block font-mono text-xl font-bold text-ink tabular-nums">
                  {activeResult.paybackDays !== null
                    ? `${activeResult.paybackDays}d`
                    : 'N/A'}
                </div>
                <div dir="ltr" className="mt-0.5 text-[11px] text-ink-muted">
                  {activeResult.paybackDays !== null
                    ? `~${(activeResult.paybackDays / 30).toFixed(1)} mo`
                    : '—'}
                </div>
              </div>

              <div className="rounded-md border border-line bg-slate-50/70 p-3.5">
                <div className="text-xs text-ink-muted">{copy.migrationLabor}</div>
                <div dir="ltr" className="mt-1 inline-block font-mono text-xl font-bold text-ink tabular-nums">
                  {formatMoney(activeResult.oneTimeMigrationCost)}
                </div>
                <div dir="ltr" className="mt-0.5 text-[11px] text-ink-muted">
                  {activeResult.totalMigrationHours} hrs
                </div>
              </div>

              <div className="rounded-md border border-line bg-slate-50/70 p-3.5">
                <div className="text-xs text-ink-muted">{copy.yearOneRoi}</div>
                <div
                  dir="ltr"
                  className={`mt-1 inline-block font-mono text-xl font-bold tabular-nums ${
                    activeResult.yearOneNetSavings > 0 ? 'text-savings' : 'text-alert'
                  }`}
                >
                  {activeResult.yearOneRoiPct !== null
                    ? `${activeResult.yearOneRoiPct > 0 ? '+' : ''}${activeResult.yearOneRoiPct}%`
                    : '100%+'}
                </div>
                <div dir="ltr" className="mt-0.5 text-[11px] text-ink-muted">
                  +{formatMoney(Math.max(0, activeResult.yearOneNetSavings))}
                </div>
              </div>
            </div>

            {/* Interactive target selector table */}
            <div className="mt-6">
              <div className="text-xs font-semibold text-ink">
                {copy.compareTargets}
              </div>
              <div className="mt-2 overflow-hidden rounded-md border border-line">
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="border-b border-line bg-slate-50 text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 text-start">{calcCopy.colPlatform}</th>
                        <th className="px-3 py-2 text-end">{calcCopy.colMonthly}</th>
                        <th className="px-3 py-2 text-end">{copy.yearOneRoi}</th>
                        <th className="px-3 py-2 text-end">{copy.breakEven}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {allTargets.slice(0, 7).map((row) => {
                        const isSelected = row.tool.slug === activeResult.tool.slug;
                        return (
                          <tr
                            key={row.tool.slug}
                            onClick={() => {
                              hasInteracted.current = true;
                              setSelectedSlug(row.tool.slug);
                            }}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-accent-soft/80 font-medium'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-3 py-2.5 text-ink">
                              <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="font-semibold">{row.tool.name}</span>
                                <span dir="ltr" className="text-[11px] text-ink-muted">
                                  ({row.projectedTierName})
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-end font-mono tabular-nums text-ink">
                              <span dir="ltr" className="inline-block">
                                {formatMoney(row.projectedMonthlyCost)}/mo
                              </span>
                            </td>
                            <td
                              className={`px-3 py-2.5 text-end font-mono tabular-nums ${
                                row.yearOneNetSavings > 0 ? 'text-savings' : 'text-alert'
                              }`}
                            >
                              <span dir="ltr" className="inline-block">
                                {row.yearOneNetSavings >= 0 ? '+' : '-'}
                                {formatMoney(Math.abs(row.yearOneNetSavings))}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-end font-mono tabular-nums text-ink-muted">
                              <span dir="ltr" className="inline-block">
                                {row.paybackDays !== null ? `${row.paybackDays}d` : '—'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Executive Boss / CFO Brief Generator (Copy Email, Copy Markdown, Print PDF) */}
      <section
        aria-label="Executive migration report"
        className="rounded-lg border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-accent" />
              <h2 className="text-base font-semibold text-ink">
                {copy.step2Title}
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {copy.step2Subtitle}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
            <div className="inline-flex rounded-md border border-line bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setReportFormat('plain')}
                className={`rounded px-2.5 py-1 font-medium ${
                  reportFormat === 'plain' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                Email / Slack
              </button>
              <button
                type="button"
                onClick={() => setReportFormat('markdown')}
                className={`rounded px-2.5 py-1 font-medium ${
                  reportFormat === 'markdown' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                Markdown
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyMemo}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
            >
              {copiedReport ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{copy.briefCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copy.copyBrief}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5 text-ink-muted" />
              <span>{copy.printPdf}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-slate-50"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-savings" />
                  <span>{calcCopy.linkCopied}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5 text-ink-muted" />
                  <span>{copy.shareLink}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre
          dir="ltr"
          className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-md border border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-ink"
        >
          {executiveMemo}
        </pre>
      </section>
    </div>
  );
}
