import React, { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { SITE } from '../config/site';

export default function PriceAlertForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'subscribed' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setStatus('error');
      setMessage('Enter a valid work or personal email address.');
      return;
    }

    const endpoint = SITE.alerts.formActionUrl;
    if (!endpoint) {
      setStatus('subscribed');
      setMessage(
        'Saved in preview mode. Connect your free Buttondown or Formspree endpoint in src/config/site.ts before launching.'
      );
      setEmail('');
      return;
    }

    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: trimmed, source: 'flowledger_price_alerts' }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setStatus('subscribed');
      setMessage('Subscribed. We will email you only when a tracked vendor changes pricing or metering.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Could not save right now. Try again in a moment.');
    }
  };

  return (
    <section
      aria-label="Pricing change alerts"
      className="rounded-lg border border-line bg-surface p-5 sm:p-6"
    >
      <div className="grid items-center gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2 text-ink">
            <Bell className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold">
              Get alerted when Zapier, Make, or n8n change pricing
            </h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            One short weekly digest when our automated monitor detects pricing tier changes, free-tier cuts, or major open-source workflow releases. Zero spam.
          </p>
        </div>

        <div className="lg:col-span-5">
          {status === 'subscribed' ? (
            <div className="flex items-start gap-2.5 rounded-md border border-teal-200 bg-accent-soft px-3.5 py-3 text-xs text-ink">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>{message}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="price-alert-email" className="sr-only">
                Email address
              </label>
              <input
                id="price-alert-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="flex-1 rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-accent focus:bg-surface focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {status === 'submitting' ? 'Saving...' : 'Notify me'}
              </button>
            </form>
          )}

          {status === 'error' && message && (
            <p className="mt-1.5 text-xs text-alert">{message}</p>
          )}
        </div>
      </div>
    </section>
  );
}
