import toolsRaw from '../../data/tools.json';
import comparisonsRaw from '../../data/comparisons.json';
import updatesRaw from '../../data/ecosystem-updates.json';
import {
  ToolsFileSchema,
  ComparisonsFileSchema,
  UpdatesFileSchema,
  type Tool,
  type ComparisonOverride,
  type EcosystemUpdate,
} from './schema';

const parsedTools = ToolsFileSchema.parse(toolsRaw);
const parsedComparisons = ComparisonsFileSchema.parse(comparisonsRaw);
const parsedUpdates = UpdatesFileSchema.parse(updatesRaw);

export const DATA_UPDATED_AT = parsedTools.updatedAt;

export function getAllTools(): Tool[] {
  return parsedTools.tools;
}

export function getToolBySlug(slug: string): Tool | undefined {
  return parsedTools.tools.find((t) => t.slug === slug);
}

export function getFeaturedComparisonPairs(): Array<[string, string]> {
  return parsedComparisons.featuredPairs;
}

export function getComparisonOverride(slug: string): ComparisonOverride | undefined {
  return parsedComparisons.overrides[slug];
}

export function getEcosystemUpdates(): EcosystemUpdate[] {
  return [...parsedUpdates.updates].sort((a, b) => b.date.localeCompare(a.date));
}

export function getCategoryLabel(category: Tool['category']): string {
  switch (category) {
    case 'classic-saas':
      return 'Classic SaaS';
    case 'open-source':
      return 'Open Source';
    case 'developer':
      return 'Developer';
    case 'ai-native':
      return 'AI Native';
  }
}

export function formatCompactNumber(num: number): string {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1)}k`;
  }
  return num.toString();
}
