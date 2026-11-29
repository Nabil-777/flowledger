/**
 * Central site configuration for SaaSBurn (https://saasburn.com).
 * Swap analytics tokens, alert form endpoint, and affiliate URLs here as accounts get approved.
 */
export const SITE = {
  name: 'SaaSBurn',
  tagline: 'Workflow & AI SaaS pricing intelligence',
  description:
    'Stop overpaying for automation. Compare real monthly bills across Zapier, Make, n8n, Activepieces, Latenode, Gumloop, Pipedream, Lindy, Dify, and Windmill using exact billing unit math.',
  url: 'https://saasburn.com',
  email: 'hello@saasburn.com',
  twitterHandle: '@saasburn',
  ogImage: '/og-card.png',
  disclosureShort:
    'Independent SaaS cost ledger. Some outbound links are affiliate links that help fund ongoing pricing checks at no extra cost to you.',
  disclosureFull:
    'SaaSBurn is reader-supported. When you sign up for a workflow platform or VPS host through links marked as partner links on this site, we may earn an affiliate commission at no extra cost to you. Commissions never influence our pricing math, rankings, or open-source coverage.',
  /**
   * Recommended VPS / cloud host partner for self-hosted automation tools
   * (n8n Self-Hosted, Activepieces, Dify, Windmill).
   * Replace `url` with your Hostinger, Railway, DigitalOcean, or Hetzner affiliate link.
   */
  selfHostPartner: {
    name: 'Hostinger VPS',
    label: 'Deploy on a $6/mo VPS',
    url: 'https://www.hostinger.com/vps-hosting?ref=saasburn',
    note: 'One-click Docker template for n8n, Activepieces, and Dify.',
  },
  /**
   * Free privacy-friendly analytics.
   * - Cloudflare Web Analytics: paste your token from dash.cloudflare.com -> Web Analytics
   * - Plausible: set "saasburn.com" if using Plausible
   */
  analytics: {
    cloudflareBeaconToken: '',
    plausibleDomain: '',
  },
  /**
   * Price-change email alert capture endpoint.
   * Paste your free Buttondown (https://buttondown.com/api/emails/embed-subscribe/YOUR_USER)
   * or Formspree (https://formspree.io/f/YOUR_ID) form action URL here.
   */
  alerts: {
    formActionUrl: '',
  },
} as const;

export function buildOutboundUrl(baseUrl: string, slug: string, placement: string): string {
  try {
    const parsed = new URL(baseUrl);
    if (!parsed.searchParams.has('utm_source')) {
      parsed.searchParams.set('utm_source', 'saasburn');
      parsed.searchParams.set('utm_medium', 'comparison');
      parsed.searchParams.set('utm_campaign', `${slug}_${placement}`);
    }
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

export function trackOutboundClick(toolSlug: string, placement: string): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    plausible?: (event: string, opts: { props: Record<string, string> }) => void;
    gtag?: (cmd: string, event: string, params: Record<string, string>) => void;
  };
  if (typeof w.plausible === 'function') {
    w.plausible('Outbound Click', { props: { tool: toolSlug, placement } });
  }
  if (typeof w.gtag === 'function') {
    w.gtag('event', 'affiliate_click', { tool_slug: toolSlug, placement });
  }
}
