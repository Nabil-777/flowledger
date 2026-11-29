/**
 * IndexNow Instant URL Submission ($0)
 * Reads built URLs from dist/sitemap-0.xml and submits them to api.indexnow.org
 * so Bing, ChatGPT Search, DuckDuckGo, Perplexity (via Bing), and Yandex index updates fast.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SITEMAP_PATH = path.join(ROOT, 'dist/sitemap-0.xml');
const HOST = 'www.saasburn.com';
const KEY = '9f4c2e8a1b7d4c3e8f1a2b3c4d5e6f70';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

async function main() {
  const xml = await fs.readFile(SITEMAP_PATH, 'utf8');
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  if (urlList.length === 0) {
    console.warn('[indexnow] No URLs found in dist/sitemap-0.xml');
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList,
      }),
    });

    console.log(
      `[indexnow] Submitted ${urlList.length} URLs to api.indexnow.org -> HTTP ${res.status}`
    );
  } finally {
    clearTimeout(timer);
  }
}

main().catch((err) => {
  console.warn('[indexnow] Skipped:', err.message);
});
