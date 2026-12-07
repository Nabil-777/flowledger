import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_LOCALES,
  LOCALIZED_BASE_PATHS,
  LOCALE_META,
  getUiCopy,
  localizedHref,
  stripLocalePrefix,
} from '../src/lib/i18n.ts';

test('stripLocalePrefix extracts locale and canonical basePath', () => {
  assert.deepEqual(stripLocalePrefix('/'), { lang: 'en', basePath: '/' });
  assert.deepEqual(stripLocalePrefix('/roi-calculator'), {
    lang: 'en',
    basePath: '/roi-calculator/',
  });
  assert.deepEqual(stripLocalePrefix('/fr/'), { lang: 'fr', basePath: '/' });
  assert.deepEqual(stripLocalePrefix('/fr/compare/zapier-vs-make/'), {
    lang: 'fr',
    basePath: '/compare/zapier-vs-make/',
  });
  assert.deepEqual(stripLocalePrefix('/ar/alternatives/zapier'), {
    lang: 'ar',
    basePath: '/alternatives/zapier/',
  });
});

test('localizedHref mirrors supported paths and safely falls back to locale home', () => {
  for (const base of LOCALIZED_BASE_PATHS) {
    assert.equal(localizedHref('en', base), base);
    const frUrl = localizedHref('fr', base);
    assert.ok(frUrl.startsWith('/fr/'), `Expected /fr/ prefix for ${frUrl}`);
  }
  assert.equal(localizedHref('de', '/compare/zapier-vs-make/'), '/de/compare/zapier-vs-make/');
  assert.equal(localizedHref('ar', '/roi-calculator/'), '/ar/roi-calculator/');
  // Non-mirrored English route falls back to target locale homepage (never 404s)
  assert.equal(localizedHref('es', '/tools/zapier/'), '/es/');
  assert.equal(localizedHref('en', '/tools/zapier/'), '/');
});

test('All 5 locales have complete UI copy and proper text direction', () => {
  assert.equal(LOCALE_META.ar.dir, 'rtl');
  for (const loc of ALL_LOCALES) {
    if (loc !== 'ar') assert.equal(LOCALE_META[loc].dir, 'ltr');
    const copy = getUiCopy(loc);
    assert.ok(copy.home.h1.length > 10, `Missing home.h1 for ${loc}`);
    assert.ok(copy.roi.h1.length > 10, `Missing roi.h1 for ${loc}`);
    assert.ok(copy.zapierAlts.h1.length > 10, `Missing zapierAlts.h1 for ${loc}`);
    assert.equal(copy.calc.assumptions.length, 4, `Expected 4 assumptions for ${loc}`);
    assert.ok(copy.duels['zapier-vs-make'].faqs.length >= 2);
    assert.ok(copy.duels['zapier-vs-n8n-cloud'].faqs.length >= 2);
  }
});
