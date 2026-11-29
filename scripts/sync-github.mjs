/**
 * Automated GitHub Telemetry & Release Sync (100% Free Tier)
 * Queries the GitHub REST API for every open-source tool in data/tools.json,
 * refreshes live stars/forks/releases, and appends newly spotted releases
 * to data/ecosystem-updates.json.
 *
 * Optional env: GITHUB_TOKEN (avoids 60 req/hr unauthenticated rate limit in CI).
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TOOLS_PATH = path.join(ROOT, 'data/tools.json');
const UPDATES_PATH = path.join(ROOT, 'data/ecosystem-updates.json');

const today = new Date().toISOString().slice(0, 10);

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'FlowLedger-Bot/1.0',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: buildHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

function summarizeReleaseBody(body, tagName, toolName) {
  if (!body || typeof body !== 'string') {
    return `${toolName} published release ${tagName}. Review official GitHub release notes for workflow and node updates.`;
  }
  const cleaned = body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#>*`_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 25) {
    return `${toolName} published release ${tagName}. Review official GitHub release notes for details.`;
  }
  return cleaned.length > 200 ? `${cleaned.slice(0, 197).trim()}...` : cleaned;
}

function formatReleaseTitle(toolName, tagName) {
  const cleanTag = tagName.replace(/^[a-z0-9-]+@/i, 'v');
  const displayTool = toolName === 'n8n Cloud' ? 'n8n' : toolName;
  return `${displayTool} ${cleanTag} released`;
}

async function main() {
  const toolsFile = JSON.parse(await fs.readFile(TOOLS_PATH, 'utf8'));
  const updatesFile = JSON.parse(await fs.readFile(UPDATES_PATH, 'utf8'));

  const repoCache = new Map();
  let updatedRepos = 0;
  let addedUpdates = 0;

  for (const tool of toolsFile.tools) {
    if (!tool.github?.repo) continue;
    const repo = tool.github.repo;

    try {
      let metrics = repoCache.get(repo);
      if (!metrics) {
        const repoInfo = await fetchJson(`https://api.github.com/repos/${repo}`);
        const latestRel = await fetchJson(`https://api.github.com/repos/${repo}/releases/latest`);

        metrics = {
          repo,
          stars: repoInfo.stargazers_count,
          forks: repoInfo.forks_count,
          openIssues: repoInfo.open_issues_count,
          latestRelease: latestRel?.tag_name ?? tool.github.latestRelease,
          latestReleaseDate: latestRel?.published_at
            ? latestRel.published_at.slice(0, 10)
            : tool.github.latestReleaseDate,
          license: repoInfo.license?.spdx_id ?? repoInfo.license?.name ?? tool.github.license,
          syncedAt: today,
          releaseUrl: latestRel?.html_url ?? `https://github.com/${repo}/releases`,
          releaseBody: latestRel?.body ?? '',
        };
        repoCache.set(repo, metrics);
        updatedRepos++;
      }

      tool.github = {
        repo: metrics.repo,
        stars: metrics.stars,
        forks: metrics.forks,
        openIssues: metrics.openIssues,
        latestRelease: metrics.latestRelease,
        latestReleaseDate: metrics.latestReleaseDate,
        license: metrics.license,
        syncedAt: metrics.syncedAt,
      };

      // Deduplicate by repo release ID (avoid duplicate entry for n8n Cloud + n8n Self-Hosted)
      if (metrics.latestRelease && tool.slug !== 'n8n-self-hosted') {
        const updateId = `gh-${repo.replace('/', '-')}-${metrics.latestRelease}`;
        const existingIdx = updatesFile.updates.findIndex((u) => u.id === updateId);
        const entry = {
          id: updateId,
          date: metrics.latestReleaseDate || today,
          toolSlug: tool.slug,
          toolName: tool.slug === 'n8n-cloud' ? 'n8n' : tool.name,
          type: 'release',
          title: formatReleaseTitle(tool.name, metrics.latestRelease),
          summary: summarizeReleaseBody(metrics.releaseBody, metrics.latestRelease, tool.name),
          url: metrics.releaseUrl,
        };
        if (existingIdx >= 0) {
          updatesFile.updates[existingIdx] = entry;
        } else {
          updatesFile.updates.unshift(entry);
          addedUpdates++;
        }
      }
    } catch (err) {
      console.warn(`[sync:github] Skipped ${repo}: ${err.message}`);
    }
  }

  // Keep the 30 most recent updates sorted by date descending
  updatesFile.updates = updatesFile.updates
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30);

  toolsFile.updatedAt = today;
  updatesFile.updatedAt = today;

  await fs.writeFile(TOOLS_PATH, JSON.stringify(toolsFile, null, 2) + '\n', 'utf8');
  await fs.writeFile(UPDATES_PATH, JSON.stringify(updatesFile, null, 2) + '\n', 'utf8');

  console.log(
    `[sync:github] Done — synced ${updatedRepos} unique repos, added ${addedUpdates} release radar entries.`
  );
}

main().catch((err) => {
  console.error('[sync:github] Error:', err);
  process.exit(1);
});
