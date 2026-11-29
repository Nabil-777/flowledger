/**
 * Vendor Pricing Page Drift Detector ($0/mo)
 * Fetches each tool's official pricingUrl, strips scripts/markup noise,
 * extracts price-relevant text ($/€ numbers & plan tokens), computes a SHA-256 hash,
 * and logs a pricing-watch entry whenever a vendor changes its pricing page.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TOOLS_PATH = path.join(ROOT, 'data/tools.json');
const SNAPSHOTS_PATH = path.join(ROOT, 'data/pricing-snapshots.json');
const UPDATES_PATH = path.join(ROOT, 'data/ecosystem-updates.json');

const today = new Date().toISOString().slice(0, 10);

function extractPriceFingerprint(html) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  // Extract tokens mentioning currency amounts or core metering units to avoid false positives from footer dates/hashes
  const matches =
    withoutScripts.match(/(?:[$€]\s?\d[\d.,]*(?:\s?\/\s?(?:mo|month|yr|year))?|\b\d[\d,]*\s?(?:tasks?|credits?|operations?|executions?|seconds?)\b)/gi) ||
    [];

  const normalized = [...new Set(matches.map((m) => m.toLowerCase().trim()))]
    .sort()
    .join('|');

  const hash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
  return { hash, tokenCount: matches.length, sample: matches.slice(0, 8) };
}

async function main() {
  const toolsFile = JSON.parse(await fs.readFile(TOOLS_PATH, 'utf8'));
  const snapshotsFile = JSON.parse(await fs.readFile(SNAPSHOTS_PATH, 'utf8'));
  const updatesFile = JSON.parse(await fs.readFile(UPDATES_PATH, 'utf8'));

  const seenUrls = new Set();
  let checked = 0;
  let drifted = 0;

  for (const tool of toolsFile.tools) {
    if (seenUrls.has(tool.pricingUrl)) continue;
    seenUrls.add(tool.pricingUrl);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(tool.pricingUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; FlowLedgerPricingBot/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      clearTimeout(timeout);

      if (!res.ok) {
        console.warn(`[sync:pricing] HTTP ${res.status} for ${tool.name} (${tool.pricingUrl})`);
        continue;
      }

      const html = await res.text();
      const { hash, tokenCount, sample } = extractPriceFingerprint(html);
      checked++;

      if (tokenCount < 2) {
        // Likely JS-rendered pricing page; store status without firing noisy drift alerts
        snapshotsFile.snapshots[tool.slug] = {
          url: tool.pricingUrl,
          hash,
          tokenCount,
          jsRendered: true,
          checkedAt: today,
        };
        continue;
      }

      const previous = snapshotsFile.snapshots[tool.slug];
      if (previous && !previous.jsRendered && previous.hash !== hash) {
        drifted++;
        const updateId = `drift-${tool.slug}-${today}-${hash.slice(0, 6)}`;
        if (!updatesFile.updates.some((u) => u.id === updateId)) {
          updatesFile.updates.unshift({
            id: updateId,
            date: today,
            toolSlug: tool.slug,
            toolName: tool.name,
            type: 'pricing-watch',
            title: `Pricing page change detected on ${tool.name}`,
            summary: `Automated pricing monitor spotted updated price/quota tokens on ${tool.name}'s official pricing page. Manual tier audit queued.`,
            url: tool.pricingUrl,
          });
        }
        console.log(`[sync:pricing] DRIFT detected for ${tool.name}: ${previous.hash} -> ${hash}`);
      }

      snapshotsFile.snapshots[tool.slug] = {
        url: tool.pricingUrl,
        hash,
        tokenCount,
        sample,
        jsRendered: false,
        checkedAt: today,
      };
    } catch (err) {
      console.warn(`[sync:pricing] Skipped ${tool.name}: ${err.message}`);
    }
  }

  snapshotsFile.updatedAt = today;
  updatesFile.updates = updatesFile.updates
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30);
  updatesFile.updatedAt = today;

  await fs.writeFile(SNAPSHOTS_PATH, JSON.stringify(snapshotsFile, null, 2) + '\n', 'utf8');
  await fs.writeFile(UPDATES_PATH, JSON.stringify(updatesFile, null, 2) + '\n', 'utf8');

  console.log(`[sync:pricing] Done — checked ${checked} pricing pages, ${drifted} drift alerts.`);
}

main().catch((err) => {
  console.error('[sync:pricing] Error:', err);
  process.exit(1);
});
