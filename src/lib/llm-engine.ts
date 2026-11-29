import llmData from '../../data/llm-models.json';

export interface LlmModel {
  id: string;
  name: string;
  provider: string;
  tier: 'economy' | 'balanced' | 'flagship';
  inputPer1M: number;
  outputPer1M: number;
  cachedInputDiscount: number;
  notes: string;
}

export interface TokenProfile {
  id: 'short' | 'medium' | 'long';
  label: string;
  inputTokens: number;
  outputTokens: number;
  summary: string;
}

export interface LlmWorkloadInput {
  runsPerMonth: number;
  modelId: string;
  aiCallsPerRun: number;
  tokenProfileId: TokenProfile['id'];
  usePromptCaching: boolean;
}

export interface LlmCostEstimate {
  model: LlmModel;
  totalCallsPerMonth: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  inputCost: number;
  outputCost: number;
  monthlyLlmCost: number;
  cacheSavings: number;
  formulaSummary: string;
}

export const LLM_MODELS: LlmModel[] = llmData.models as LlmModel[];

export const TOKEN_PROFILES: TokenProfile[] = [
  {
    id: 'short',
    label: 'Short (classification)',
    inputTokens: 1000,
    outputTokens: 300,
    summary: '1k in / 300 out per call',
  },
  {
    id: 'medium',
    label: 'Medium (enrichment / email)',
    inputTokens: 3000,
    outputTokens: 800,
    summary: '3k in / 800 out per call',
  },
  {
    id: 'long',
    label: 'Long (RAG / multi-tool agent)',
    inputTokens: 12000,
    outputTokens: 1500,
    summary: '12k in / 1.5k out per call',
  },
];

export function getLlmModel(id: string): LlmModel {
  return LLM_MODELS.find((m) => m.id === id) ?? LLM_MODELS.find((m) => m.id === 'claude-sonnet') ?? LLM_MODELS[0];
}

export function getTokenProfile(id: string): TokenProfile {
  return TOKEN_PROFILES.find((p) => p.id === id) ?? TOKEN_PROFILES[1];
}

function roundCurrency(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Pure, deterministic LLM API token cost estimator for AI workflows & agents.
 * Assumes ~65% of input prompt is cacheable (system prompt + tool schemas + shared docs)
 * when prompt caching is enabled.
 */
export function calculateLlmCost(input: LlmWorkloadInput): LlmCostEstimate {
  const model = getLlmModel(input.modelId);
  const profile = getTokenProfile(input.tokenProfileId);
  const runs = Math.max(1, Math.round(input.runsPerMonth));
  const calls = Math.max(1, Math.min(20, Math.round(input.aiCallsPerRun)));

  const totalCallsPerMonth = runs * calls;
  const totalInputTokens = totalCallsPerMonth * profile.inputTokens;
  const totalOutputTokens = totalCallsPerMonth * profile.outputTokens;

  const rawInputCost = (totalInputTokens / 1_000_000) * model.inputPer1M;
  const cachedShare = input.usePromptCaching ? 0.65 : 0;
  const effectiveInputMultiplier = 1 - cachedShare * model.cachedInputDiscount;

  const inputCost = roundCurrency(rawInputCost * effectiveInputMultiplier);
  const cacheSavings = roundCurrency(rawInputCost - inputCost);
  const outputCost = roundCurrency((totalOutputTokens / 1_000_000) * model.outputPer1M);
  const monthlyLlmCost = roundCurrency(inputCost + outputCost);

  const inM = (totalInputTokens / 1_000_000).toFixed(2);
  const outM = (totalOutputTokens / 1_000_000).toFixed(2);
  const cacheTag = input.usePromptCaching ? ' (with prompt cache)' : '';

  const formulaSummary = `${runs.toLocaleString()} runs × ${calls} ${calls === 1 ? 'call' : 'calls'} = ${inM}M in + ${outM}M out tokens on ${model.name}${cacheTag}`;

  return {
    model,
    totalCallsPerMonth,
    totalInputTokens,
    totalOutputTokens,
    inputCost,
    outputCost,
    monthlyLlmCost,
    cacheSavings,
    formulaSummary,
  };
}
