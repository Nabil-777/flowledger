export type Locale = 'en' | 'fr' | 'de' | 'es' | 'ar';

export const NON_DEFAULT_LOCALES: Exclude<Locale, 'en'>[] = ['fr', 'de', 'es', 'ar'];
export const ALL_LOCALES: Locale[] = ['en', 'fr', 'de', 'es', 'ar'];

export const LOCALE_META: Record<
  Locale,
  { code: Locale; shortLabel: string; nativeName: string; dir: 'ltr' | 'rtl'; ogLocale: string }
> = {
  en: { code: 'en', shortLabel: 'EN', nativeName: 'English', dir: 'ltr', ogLocale: 'en_US' },
  fr: { code: 'fr', shortLabel: 'FR', nativeName: 'Français', dir: 'ltr', ogLocale: 'fr_FR' },
  de: { code: 'de', shortLabel: 'DE', nativeName: 'Deutsch', dir: 'ltr', ogLocale: 'de_DE' },
  es: { code: 'es', shortLabel: 'ES', nativeName: 'Español', dir: 'ltr', ogLocale: 'es_ES' },
  ar: { code: 'ar', shortLabel: 'AR', nativeName: 'العربية', dir: 'rtl', ogLocale: 'ar_AR' },
};

/**
 * Exact set of English paths that have localized mirrors across /fr, /de, /es, /ar.
 * Used to generate bidirectional hreflang tags and smart language-switcher links.
 */
export const LOCALIZED_BASE_PATHS = new Set<string>([
  '/',
  '/roi-calculator/',
  '/alternatives/zapier/',
  '/compare/zapier-vs-make/',
  '/compare/zapier-vs-n8n-cloud/',
]);

export function normalizeTrailingSlash(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

export function stripLocalePrefix(pathname: string): { lang: Locale; basePath: string } {
  const norm = normalizeTrailingSlash(pathname);
  for (const loc of NON_DEFAULT_LOCALES) {
    if (norm === `/${loc}/`) return { lang: loc, basePath: '/' };
    if (norm.startsWith(`/${loc}/`)) {
      return { lang: loc, basePath: norm.slice(loc.length + 1) };
    }
  }
  return { lang: 'en', basePath: norm };
}

export function localizedHref(targetLang: Locale, basePath: string): string {
  const cleanBase = normalizeTrailingSlash(basePath);
  const canMirror = LOCALIZED_BASE_PATHS.has(cleanBase);
  const effectivePath = canMirror ? cleanBase : '/';
  if (targetLang === 'en') return effectivePath;
  return effectivePath === '/' ? `/${targetLang}/` : `/${targetLang}${effectivePath}`;
}

export interface UiCopy {
  nav: {
    calculator: string;
    roi: string;
    comparisons: string;
    alternatives: string;
    platforms: string;
    radar: string;
    compareTop: string;
    pricingVerified: string;
  };
  disclosure: {
    label: string;
    short: string;
    howWeCalc: string;
  };
  home: {
    metaTitle: string;
    metaDescription: string;
    h1: string;
    subtitle: string;
    roiBannerTitle: string;
    roiBannerText: string;
    roiBannerCta: string;
    whyTitle: string;
    whySubtitle: string;
    topComparisonsTitle: string;
    topComparisonsSubtitle: string;
    compareCta: string;
    exploreEnglishNote: string;
  };
  calc: {
    titleFull: string;
    titleDuel: string;
    subtitle: string;
    presets: Record<string, string>;
    runsLabel: string;
    stepsLabel: string;
    stepsUnit: string;
    simple: string;
    agent: string;
    heavy: string;
    billingCycle: string;
    annual: string;
    monthly: string;
    addLlm: string;
    includeOps: string;
    openSourceOnly: string;
    llmTitle: string;
    llmEstBill: string;
    cacheSaves: string;
    modelProvider: string;
    llmCalls: string;
    tokensPerCall: string;
    promptCache: string;
    lowestTotal: string;
    annualSpreadVs: string;
    savePerYear: string;
    platformLegend: string;
    opsLegend: string;
    llmLegend: string;
    copyLink: string;
    linkCopied: string;
    colPlatform: string;
    colCost: string;
    colSplit: string;
    colMonthly: string;
    colTotal: string;
    colAction: string;
    lowestBadge: string;
    selfHostBadge: string;
    estRuntimeBadge: string;
    vpsOnlyExclOps: string;
    llmBundled: string;
    savePerMo: string;
    per1kRuns: string;
    inspectMath: string;
    platformMath: string;
    watchOut: string;
    assumptionsBtn: string;
    buildRoiLink: string;
    assumptions: [string, string, string, string];
  };
  roi: {
    metaTitle: string;
    metaDescription: string;
    h1: string;
    subtitle: string;
    step1Title: string;
    step1Subtitle: string;
    currentBill: string;
    monthlyRuns: string;
    avgSteps: string;
    workflowsCount: string;
    hoursPerFlow: string;
    hourlyRate: string;
    targetBilling: string;
    selectedTarget: string;
    annualSavings: string;
    breakEven: string;
    migrationLabor: string;
    yearOneRoi: string;
    compareTargets: string;
    step2Title: string;
    step2Subtitle: string;
    copyBrief: string;
    briefCopied: string;
    printPdf: string;
    shareLink: string;
  };
  zapierAlts: {
    metaTitle: string;
    metaDescription: string;
    h1: string;
    subtitle: string;
    cheapestManaged: string;
    bestOpenSource: string;
    bestAiFirst: string;
    tableTitle: string;
    backToCalc: string;
  };
  duels: {
    'zapier-vs-make': {
      metaTitle: string;
      metaDescription: string;
      h1: string;
      headline: string;
      summary: string;
      chooseA: string[];
      chooseB: string[];
      migrationNote: string;
      faqs: Array<{ question: string; answer: string }>;
    };
    'zapier-vs-n8n-cloud': {
      metaTitle: string;
      metaDescription: string;
      h1: string;
      headline: string;
      summary: string;
      chooseA: string[];
      chooseB: string[];
      migrationNote: string;
      faqs: Array<{ question: string; answer: string }>;
    };
  };
  labels: {
    chooseWhen: string;
    migrationWatchout: string;
    benchmarkTableTitle: string;
    workloadCol: string;
    lowerCostCol: string;
    faqTitle: string;
    saveWord: string;
    tieWord: string;
  };
}

export const UI_COPY: Record<Locale, UiCopy> = {
  en: {
    nav: {
      calculator: 'Calculator',
      roi: 'ROI brief',
      comparisons: 'Comparisons',
      alternatives: 'Alternatives',
      platforms: 'Platforms',
      radar: 'Radar',
      compareTop: 'Compare top tools',
      pricingVerified: 'Pricing verified',
    },
    disclosure: {
      label: 'Disclosure:',
      short:
        'Independent SaaS cost ledger. Some outbound links are affiliate links that help fund ongoing pricing checks at no extra cost to you.',
      howWeCalc: 'How we calculate costs',
    },
    home: {
      metaTitle: 'Workflow Automation & AI Agent Pricing Calculator (2026)',
      metaDescription:
        'Compare real monthly workflow costs across Zapier, Make, n8n, Activepieces, Latenode, Gumloop, Lindy, and Dify using exact billing unit math.',
      h1: 'See what your automation workflows & AI agents actually cost',
      subtitle:
        'Compare real monthly platform invoices plus direct OpenAI, Claude, Gemini, and DeepSeek API token bills across 12 workflow platforms using exact vendor billing math.',
      roiBannerTitle: 'Paying $200+/mo on Zapier? Generate a CFO migration ROI brief',
      roiBannerText:
        'Enter your current invoice, active workflow count, and team hourly rate to calculate exact break-even payback days, 3-year savings, and a copyable email/PDF report for leadership.',
      roiBannerCta: 'Open ROI brief generator',
      whyTitle: 'Why identical workflows cost 10x more on the wrong platform',
      whySubtitle:
        'Headline entry prices hide how fast usage meters burn. Compare per-task, per-credit, per-execution, and CPU-second billing side by side.',
      topComparisonsTitle: 'Head-to-head cost comparisons',
      topComparisonsSubtitle:
        'Benchmarked at 8,000 six-step runs/month (annual billing). Open any matchup to test your exact numbers.',
      compareCta: 'Compare',
      exploreEnglishNote: 'Full 80+ page English database (all 36 comparisons & 10 volume guides)',
    },
    calc: {
      titleFull: 'Monthly workflow + LLM cost ledger',
      titleDuel: 'Interactive cost duel',
      subtitle:
        'Adjust monthly runs, step depth, and LLM API tokens to compare real total invoices.',
      presets: {
        solo: 'Solo builder',
        agency: 'Growing agency',
        'ai-agent': 'AI agent pipeline',
        scale: 'High-volume ops',
      },
      runsLabel: 'Workflow runs per month',
      stepsLabel: 'Steps per workflow (incl. trigger)',
      stepsUnit: 'steps',
      simple: '2 (simple)',
      agent: '10 (agent)',
      heavy: '25 (heavy)',
      billingCycle: 'Billing cycle',
      annual: 'Annual',
      monthly: 'Monthly',
      addLlm: 'Add LLM API token cost',
      includeOps: 'Include self-hosted ops (+$120/mo)',
      openSourceOnly: 'Open-source / self-hostable',
      llmTitle: 'BYOK LLM API token estimator',
      llmEstBill: 'Est. LLM API bill:',
      cacheSaves: 'cache saves',
      modelProvider: 'Model provider & tier',
      llmCalls: 'LLM calls per run',
      tokensPerCall: 'Tokens per LLM call',
      promptCache: 'Prompt cache',
      lowestTotal: 'Lowest total bill:',
      annualSpreadVs: 'Annual spread vs',
      savePerYear: 'save',
      platformLegend: 'Platform',
      opsLegend: 'DevOps ops',
      llmLegend: 'LLM API',
      copyLink: 'Copy scenario link',
      linkCopied: 'Link copied',
      colPlatform: 'Platform & billing unit',
      colCost: 'Relative monthly cost',
      colSplit: 'Platform + LLM split',
      colMonthly: 'Est. monthly',
      colTotal: 'Est. total / mo',
      colAction: 'Details & action',
      lowestBadge: 'Lowest cost',
      selfHostBadge: 'Self-hostable',
      estRuntimeBadge: 'Est. runtime',
      vpsOnlyExclOps: 'VPS only (excl. DevOps ops)',
      llmBundled: 'LLM bundled in credits',
      savePerMo: 'Save',
      per1kRuns: '/ 1k runs',
      inspectMath: 'Inspect math',
      platformMath: 'Platform billing math',
      watchOut: 'Watch out for',
      assumptionsBtn: 'Calculation assumptions & caveats',
      buildRoiLink: 'Build a CFO Migration ROI Brief',
      assumptions: [
        'Self-hosted TCO: Base VPS rows ($6–$28/mo) exclude setup, Docker upgrades, SSL, backups, and monitoring. Enable Include self-hosted ops to add ~$120/mo (~2 hrs/mo).',
        'CPU-second variance (Latenode): Assumes lightweight ~2.5s–3.5s API runs (Free caps at 5 flows & 1 worker). Scraping or slow AI waits can multiply runtime cost 3x–10x.',
        'Webhooks vs polling: Calculations assume instant webhook triggers. Frequent 1-minute polling triggers burn extra Make credits on empty checks.',
        'Verify final quotes: SaaS tiers shift often. Always confirm live pricing on each vendor’s official pricing page before migrating.',
      ],
    },
    roi: {
      metaTitle: 'Zapier Migration ROI Calculator & CFO Brief (2026)',
      metaDescription:
        'Calculate exact annual savings, migration payback days, Year-1 ROI, and generate a ready-to-send CFO migration brief.',
      h1: 'Zapier migration ROI & CFO brief generator',
      subtitle:
        'Enter your current monthly bill and engineering hourly rate to see real payback days, 3-year savings, and a copyable business case.',
      step1Title: '1. Your current Zapier bill & migration scope',
      step1Subtitle:
        'Enter your latest invoice and engineering effort to compute real net ROI after migration labor.',
      currentBill: 'Current monthly Zapier invoice (USD)',
      monthlyRuns: 'Monthly runs',
      avgSteps: 'Avg steps / workflow',
      workflowsCount: 'Active workflows to rebuild',
      hoursPerFlow: 'Hours / workflow',
      hourlyRate: 'Team hourly rate ($)',
      targetBilling: 'Target plan billing',
      selectedTarget: 'Selected migration target',
      annualSavings: 'Annual savings',
      breakEven: 'Break-even payback',
      migrationLabor: 'Migration labor',
      yearOneRoi: 'Year-1 net ROI',
      compareTargets: 'Compare all migration targets (click any row to switch report)',
      step2Title: '2. Ready-to-send CFO / Boss Migration Brief',
      step2Subtitle:
        'Copy this verified business case directly into Slack, email, Notion, or print as a 1-page PDF.',
      copyBrief: 'Copy brief',
      briefCopied: 'Brief copied',
      printPdf: 'Print / PDF',
      shareLink: 'Share link',
    },
    zapierAlts: {
      metaTitle: 'Best Zapier Alternatives Ranked by Real Cost (2026)',
      metaDescription:
        'Compare 11 cheaper SaaS and open-source alternatives to Zapier (Make, n8n, Activepieces, Latenode, Pabbly) using real billing math.',
      h1: 'Best Zapier alternatives ranked by monthly cost',
      subtitle:
        'Zapier charges steeply per individual action step. Compare 11 verified managed SaaS and open-source alternatives ordered by real monthly spend.',
      cheapestManaged: 'Lowest-cost managed SaaS',
      bestOpenSource: 'Best open-source / self-hosted',
      bestAiFirst: 'Best AI-first alternative',
      tableTitle: 'Full cost ranking vs Zapier',
      backToCalc: 'Test your exact volume in the full interactive calculator',
    },
    duels: {
      'zapier-vs-make': {
        metaTitle: 'Zapier vs Make Pricing Comparison (2026)',
        metaDescription:
          'Compare exact monthly bills for Zapier tasks vs Make credits across real multi-step workflows.',
        h1: 'Zapier vs Make: real monthly cost comparison',
        headline: 'Make cuts monthly workflow bills by 60%–85%, while Zapier still wins on obscure app coverage',
        summary:
          'Zapier bills per action task while Make bills per module credit at a much lower unit rate. Beyond 2,000 multi-step runs per month, Make usually pays back migration effort in under 30 days.',
        chooseA: [
          'You rely on niche SaaS apps only available in Zapier’s 7,000+ directory',
          'Non-technical staff build simple 2–3 step Zaps under 1,000 tasks/month',
        ],
        chooseB: [
          'You run multi-step branching workflows, routers, or JSON transforms',
          'Your Zapier invoice has crossed $75/month and keeps climbing',
        ],
        migrationNote:
          'When migrating from Zapier to Make, switch polling triggers to instant webhooks wherever possible so empty checks do not burn Make credits.',
        faqs: [
          {
            question: 'Is Make really cheaper than Zapier in 2026?',
            answer:
              'Yes. At 8,000 six-step workflows per month (annual billing), Zapier costs roughly $339/mo (40,000 tasks) compared to $53/mo on Make (48,000 credits)—saving over $3,400 per year.',
          },
          {
            question: 'What is the main billing trap on Make vs Zapier?',
            answer:
              'Make counts every module including polling triggers and array iterators, whereas Zapier excludes triggers and built-in filters.',
          },
        ],
      },
      'zapier-vs-n8n-cloud': {
        metaTitle: 'Zapier vs n8n Cloud Pricing Comparison (2026)',
        metaDescription:
          'Compare Zapier per-task pricing against n8n Cloud per-execution billing for multi-step and AI agent workflows.',
        h1: 'Zapier vs n8n Cloud: real monthly cost comparison',
        headline: 'n8n bills per full execution instead of per step, crushing Zapier on 5+ step and AI agent flows',
        summary:
          'A 10-step AI workflow running 5,000 times consumes 45,000 tasks on Zapier ($339/mo annual) but only 5,000 executions on n8n Cloud ($55/mo)—plus you can export workflows to a self-hosted Docker server anytime.',
        chooseA: [
          'Marketing or sales ops teams want zero-code setup across niche SaaS connectors',
          'Total volume stays under 750 tasks/month',
        ],
        chooseB: [
          'Workflows have 5+ steps, loops, or LangChain / MCP AI agent chains',
          'You want JS/Python code nodes and zero vendor lock-in via self-hosting',
        ],
        migrationNote:
          'Verify that any niche Zapier apps expose a REST API you can call via n8n’s HTTP Request node before migrating.',
        faqs: [
          {
            question: 'Why is n8n so much cheaper than Zapier for AI workflows?',
            answer:
              'Because n8n bills 1 execution per full workflow run regardless of whether it contains 3 nodes or 30 AI tool-calling steps, while Zapier charges for every single action step.',
          },
          {
            question: 'Can I move from n8n Cloud to self-hosted later?',
            answer:
              'Yes. Export your workflows as JSON from n8n Cloud and import them directly into n8n Community Edition running on Docker.',
          },
        ],
      },
    },
    labels: {
      chooseWhen: 'Choose',
      migrationWatchout: 'Migration & billing watchout',
      benchmarkTableTitle: 'Side-by-side cost across four standard workloads',
      workloadCol: 'Workload',
      lowerCostCol: 'Lower cost',
      faqTitle: 'Frequently asked questions',
      saveWord: 'saves',
      tieWord: 'Tie',
    },
  },

  fr: {
    nav: {
      calculator: 'Calculateur',
      roi: 'ROI Migration',
      comparisons: 'Comparatifs',
      alternatives: 'Alternatives',
      platforms: 'Outils',
      radar: 'Veille',
      compareTop: 'Zapier vs Make',
      pricingVerified: 'Tarifs vérifiés',
    },
    disclosure: {
      label: 'Transparence :',
      short:
        'Comparateur indépendant. Certains liens sortants sont affiliés et financent la veille tarifaire sans aucun surcoût pour vous.',
      howWeCalc: 'Méthodologie de calcul',
    },
    home: {
      metaTitle: 'Calculateur de Prix Zapier, Make, n8n & Agents IA (2026)',
      metaDescription:
        'Calculez la vraie facture mensuelle de vos workflows sur Zapier, Make, n8n (Cloud et auto-hébergé), Activepieces et Latenode + tokens API OpenAI/Claude/Gemini.',
      h1: 'Combien coûtent vraiment vos automatisations et agents IA par mois ?',
      subtitle:
        'Zapier facture à la tâche, Make au crédit par module, n8n à l’exécution complète. Comparez votre facture réelle sur 12 plateformes + les tokens API OpenAI, Claude, Gemini et DeepSeek.',
      roiBannerTitle: 'Vous payez 200 $/mois ou plus sur Zapier ? Générez un dossier ROI',
      roiBannerText:
        'Entrez votre facture actuelle et votre taux horaire pour calculer le retour sur investissement exact, les jours d’amortissement et un email prêt à envoyer à votre direction.',
      roiBannerCta: 'Ouvrir le calculateur ROI',
      whyTitle: 'Pourquoi un même workflow coûte 10x plus cher sur la mauvaise plateforme',
      whySubtitle:
        'Les tarifs d’appel (9 $–20 $/mois) cachent la vraie unité de facturation. Sur 5 000 exécutions en 10 étapes, Zapier facture 45 000 tâches alors que n8n ne compte que 5 000 exécutions.',
      topComparisonsTitle: 'Comparatifs de prix face-à-face',
      topComparisonsSubtitle:
        'Testés sur un volume d’agence réel (8 000 exécutions × 6 étapes / mois, facturation annuelle).',
      compareCta: 'Comparer',
      exploreEnglishNote: 'Accéder à la base complète (80+ pages, guides 10k–100k tâches en anglais)',
    },
    calc: {
      titleFull: 'Calculateur de coût mensuel Workflow + LLM',
      titleDuel: 'Duel interactif des coûts',
      subtitle:
        'Ajustez vos exécutions mensuelles, le nombre d’étapes et les tokens LLM pour comparer la vraie facture.',
      presets: {
        solo: 'Freelance',
        agency: 'Agence en croissance',
        'ai-agent': 'Pipeline Agent IA',
        scale: 'Haut volume',
      },
      runsLabel: 'Exécutions de workflow / mois',
      stepsLabel: 'Étapes par workflow (déclencheur inclus)',
      stepsUnit: 'étapes',
      simple: '2 (simple)',
      agent: '10 (agent)',
      heavy: '25 (complexe)',
      billingCycle: 'Facturation',
      annual: 'Annuelle',
      monthly: 'Mensuelle',
      addLlm: 'Ajouter le coût des tokens LLM',
      includeOps: 'Inclure maintenance self-host (+120 $/mois)',
      openSourceOnly: 'Open-source / auto-hébergeable',
      llmTitle: 'Estimateur API LLM (clés BYOK)',
      llmEstBill: 'Facture API LLM estimée :',
      cacheSaves: 'le cache économise',
      modelProvider: 'Modèle IA et gamme',
      llmCalls: 'Appels LLM / exécution',
      tokensPerCall: 'Tokens par appel LLM',
      promptCache: 'Cache prompt',
      lowestTotal: 'Facture la plus basse :',
      annualSpreadVs: 'Écart annuel vs',
      savePerYear: 'économisez',
      platformLegend: 'Plateforme',
      opsLegend: 'Ops DevOps',
      llmLegend: 'API LLM',
      copyLink: 'Copier le lien',
      linkCopied: 'Lien copié',
      colPlatform: 'Plateforme et unité',
      colCost: 'Coût mensuel relatif',
      colSplit: 'Plateforme + LLM',
      colMonthly: 'Est. mensuel',
      colTotal: 'Total est. / mois',
      colAction: 'Détails et accès',
      lowestBadge: 'Moins cher',
      selfHostBadge: 'Auto-hébergeable',
      estRuntimeBadge: 'Durée est.',
      vpsOnlyExclOps: 'VPS seul (hors maintenance)',
      llmBundled: 'LLM inclus dans les crédits',
      savePerMo: 'Économie',
      per1kRuns: '/ 1k exéc.',
      inspectMath: 'Voir le calcul',
      platformMath: 'Formule plateforme',
      watchOut: 'Point de vigilance',
      assumptionsBtn: 'Hypothèses et limites du calcul',
      buildRoiLink: 'Générer un dossier ROI CFO',
      assumptions: [
        'TCO Auto-hébergé : les lignes VPS (6 $–28 $/mois) excluent l’installation, mises à jour Docker, SSL, sauvegardes et monitoring. Activez « Inclure maintenance self-host » pour ajouter ~120 $/mois (~2 h/mois).',
        'Variance CPU (Latenode) : basé sur des webhooks rapides (~2,5–3,5 s ; forfait gratuit limité à 5 scénarios et 1 worker). Le scraping navigateur ou les appels IA lents multiplient ce coût par 3x à 10x.',
        'Webhooks vs Polling : les calculs supposent des webhooks instantanés. Un déclencheur polling toutes les minutes consomme des crédits Make même sans nouvelles données.',
        'Vérifiez toujours les tarifs finaux sur le site officiel de l’éditeur avant de migrer.',
      ],
    },
    roi: {
      metaTitle: 'Calculateur ROI Migration Zapier vers Make / n8n (2026)',
      metaDescription:
        'Calculez vos économies annuelles, le délai d’amortissement et générez un mémo CFO prêt à envoyer pour migrer hors de Zapier.',
      h1: 'Calculateur ROI de migration Zapier & mémo direction',
      subtitle:
        'Indiquez votre facture Zapier actuelle et votre coût horaire pour estimer l’amortissement exact en jours et exporter un argumentaire prêt pour votre direction ou client.',
      step1Title: '1. Facture Zapier actuelle et périmètre',
      step1Subtitle:
        'Estimez le coût réel de migration (temps d’ingénierie inclus) pour mesurer le ROI net sur 12 mois.',
      currentBill: 'Facture Zapier mensuelle actuelle (USD)',
      monthlyRuns: 'Exécutions / mois',
      avgSteps: 'Étapes moy. / flow',
      workflowsCount: 'Workflows actifs à migrer',
      hoursPerFlow: 'Heures / workflow',
      hourlyRate: 'Taux horaire ($)',
      targetBilling: 'Facturation cible',
      selectedTarget: 'Plateforme cible sélectionnée',
      annualSavings: 'Économies / an',
      breakEven: 'Amortissement',
      migrationLabor: 'Coût migration',
      yearOneRoi: 'ROI net Année 1',
      compareTargets: 'Comparer toutes les cibles (cliquez une ligne pour changer le rapport)',
      step2Title: '2. Mémo de migration prêt à envoyer (Email / Slack / PDF)',
      step2Subtitle:
        'Copiez ce business case vérifié dans Slack, par email, dans Notion ou imprimez-le en PDF.',
      copyBrief: 'Copier le mémo',
      briefCopied: 'Mémo copié',
      printPdf: 'Imprimer / PDF',
      shareLink: 'Partager',
    },
    zapierAlts: {
      metaTitle: 'Meilleures Alternatives à Zapier par Prix Réel (2026)',
      metaDescription:
        'Comparez 11 alternatives gratuites, open-source et moins chères à Zapier (Make, n8n, Activepieces, Latenode, Pabbly) classées par coût mensuel réel.',
      h1: 'Meilleures alternatives à Zapier classées par coût mensuel',
      subtitle:
        'Zapier facture chaque action séparément, faisant grimper la facture dès 5 étapes. Voici les 11 meilleures alternatives SaaS et open-source classées selon votre facture réelle.',
      cheapestManaged: 'SaaS managé le moins cher',
      bestOpenSource: 'Meilleur open-source / auto-hébergé',
      bestAiFirst: 'Meilleur outil natif IA',
      tableTitle: 'Classement complet des coûts face à Zapier',
      backToCalc: 'Tester votre volume exact dans le calculateur complet',
    },
    duels: {
      'zapier-vs-make': {
        metaTitle: 'Zapier vs Make : Comparatif Prix Réel & Crédits (2026)',
        metaDescription:
          'Comparez la vraie facture mensuelle Zapier (tâches) vs Make (crédits) sur vos workflows multi-étapes et automatisations d’agence.',
        h1: 'Zapier vs Make : comparatif des prix réels (2026)',
        headline: 'Make réduit la facture de 60 % à 85 %, tandis que Zapier garde l’avantage sur les intégrations rares',
        summary:
          'Zapier facture cher chaque tâche réussie, alors que Make propose des packs de crédits beaucoup plus abordables. Dès 2 000 scénarios multi-étapes par mois, Make amortit la migration en moins de 30 jours.',
        chooseA: [
          'Vos workflows dépendent d’applications de niche présentes uniquement dans les 7 000+ connecteurs Zapier',
          'Une équipe non technique crée des Zaps simples (2–3 étapes) sous 1 000 tâches/mois',
        ],
        chooseB: [
          'Vous créez des scénarios complexes avec routeurs, boucles et transformations JSON',
          'Votre facture Zapier dépasse 75 $/mois et continue d’augmenter',
        ],
        migrationNote:
          'Lors de la migration vers Make, remplacez les déclencheurs programmés (polling) par des webhooks instantanés afin d’éviter de consommer des crédits sur des vérifications vides.',
        faqs: [
          {
            question: 'Make est-il vraiment moins cher que Zapier en 2026 ?',
            answer:
              'Oui. Pour 8 000 exécutions de 6 étapes par mois (facturation annuelle), Zapier revient à environ 339 $/mois (40 000 tâches) contre 53 $/mois sur Make (48 000 crédits), soit plus de 3 400 $ économisés par an.',
          },
          {
            question: 'Quelle est la différence entre tâche Zapier et crédit Make ?',
            answer:
              'Zapier compte uniquement les actions après le déclencheur (filtres gratuits), tandis que Make compte chaque module exécuté (déclencheur et itérateurs inclus), mais à un coût unitaire 6x à 10x inférieur.',
          },
        ],
      },
      'zapier-vs-n8n-cloud': {
        metaTitle: 'Zapier vs n8n Cloud : Comparatif Prix & Agents IA (2026)',
        metaDescription:
          'Comparez les tâches Zapier face aux exécutions complètes de n8n Cloud pour les workflows multi-étapes et agents IA.',
        h1: 'Zapier vs n8n Cloud : comparatif des coûts réels',
        headline: 'n8n facture par exécution complète et non par étape, écrasant Zapier dès 5+ étapes ou agents IA',
        summary:
          'Un agent IA de 10 étapes lancé 5 000 fois consomme 45 000 tâches sur Zapier (339 $/mois annuel) mais seulement 5 000 exécutions sur n8n Cloud (55 $/mois) — avec la liberté d’exporter en Docker auto-hébergé à tout moment.',
        chooseA: [
          'Des profils marketing/ops veulent connecter rapidement des apps SaaS sans code',
          'Votre volume reste très faible (< 750 tâches/mois)',
        ],
        chooseB: [
          'Vos workflows dépassent 5 étapes ou enchaînent des agents IA (LangChain, MCP)',
          'Vous voulez du code JavaScript/Python natif et l’option d’auto-hébergement RGPD',
        ],
        migrationNote:
          'Vérifiez que vos outils métiers secondaires disposent d’une API REST appelable via le nœud HTTP Request de n8n avant de basculer.',
        faqs: [
          {
            question: 'Pourquoi n8n coûte-t-il beaucoup moins cher que Zapier pour l’IA ?',
            answer:
              'Parce que n8n compte 1 seule exécution pour tout un scénario, qu’il comporte 3 ou 30 nœuds, alors que Zapier facture chaque étape individuelle.',
          },
          {
            question: 'Peut-on passer de n8n Cloud à un serveur auto-hébergé en France/UE ?',
            answer:
              'Oui, il suffit d’exporter vos workflows au format JSON et de les importer sur votre propre VPS Docker (à partir de 6 $/mois) pour un contrôle total RGPD.',
          },
        ],
      },
    },
    labels: {
      chooseWhen: 'Choisir',
      migrationWatchout: 'Point d’attention lors de la migration',
      benchmarkTableTitle: 'Coût comparé sur quatre volumes standards',
      workloadCol: 'Volume mensuel',
      lowerCostCol: 'Meilleur prix',
      faqTitle: 'Questions fréquentes',
      saveWord: 'économise',
      tieWord: 'Égalité',
    },
  },

  de: {
    nav: {
      calculator: 'Rechner',
      roi: 'ROI-Bericht',
      comparisons: 'Vergleiche',
      alternatives: 'Alternativen',
      platforms: 'Plattformen',
      radar: 'Radar',
      compareTop: 'Zapier vs Make',
      pricingVerified: 'Preise geprüft',
    },
    disclosure: {
      label: 'Hinweis:',
      short:
        'Unabhängiger Kostenrechner. Einige ausgehende Links sind Partnerlinks, die laufende Preisprüfungen ohne Mehrkosten für Sie finanzieren.',
      howWeCalc: 'Berechnungsmethodik',
    },
    home: {
      metaTitle: 'Zapier, Make & n8n Kostenrechner + KI-Token (2026)',
      metaDescription:
        'Berechnen Sie echte monatliche Workflow-Kosten für Zapier, Make, n8n Cloud & Self-Hosting (DSGVO), Activepieces und Latenode inkl. OpenAI/Claude/Gemini API-Token.',
      h1: 'Was Ihre Automatisierungen und KI-Agenten wirklich pro Monat kosten',
      subtitle:
        'Zapier rechnet pro Task ab, Make pro Modul-Credit, n8n pro vollständigem Durchlauf. Vergleichen Sie reale Monatsrechnungen über 12 Plattformen inkl. OpenAI-, Claude-, Gemini- und DeepSeek-Token.',
      roiBannerTitle: 'Zahlen Sie 200 $+/Monat für Zapier? CFO-Migrations-ROI erstellen',
      roiBannerText:
        'Geben Sie Ihre aktuelle Rechnung und Ihren Stundensatz ein, um Amortisationstage, 3-Jahres-Ersparnis und ein fertiges Management-Briefing zu erstellen.',
      roiBannerCta: 'ROI-Rechner öffnen',
      whyTitle: 'Warum identische Workflows auf der falschen Plattform 10x mehr kosten',
      whySubtitle:
        'Einstiegspreise täuschen: 5.000 Durchläufe mit 10 Schritten erzeugen 45.000 Zapier-Tasks, aber nur 5.000 n8n-Ausführungen.',
      topComparisonsTitle: 'Direkte Kostenvergleiche',
      topComparisonsSubtitle:
        'Benchmark bei 8.000 sechsstufigen Workflows pro Monat (jährliche Abrechnung).',
      compareCta: 'Vergleichen',
      exploreEnglishNote: 'Alle 80+ englischen Detailseiten & Volumen-Guides ansehen',
    },
    calc: {
      titleFull: 'Monatlicher Workflow- & LLM-Kostenrechner',
      titleDuel: 'Interaktives Kostenduell',
      subtitle:
        'Passen Sie monatliche Durchläufe, Schrittzahl und LLM-Token an, um echte Gesamtkosten zu vergleichen.',
      presets: {
        solo: 'Solo-Builder',
        agency: 'Agentur',
        'ai-agent': 'KI-Agenten-Pipeline',
        scale: 'Hohes Volumen',
      },
      runsLabel: 'Workflow-Durchläufe / Monat',
      stepsLabel: 'Schritte pro Workflow (inkl. Trigger)',
      stepsUnit: 'Schritte',
      simple: '2 (einfach)',
      agent: '10 (Agent)',
      heavy: '25 (komplex)',
      billingCycle: 'Abrechnung',
      annual: 'Jährlich',
      monthly: 'Monatlich',
      addLlm: 'LLM-API-Tokenkosten addieren',
      includeOps: 'Self-Hosting-Wartung (+120 $/Mo.)',
      openSourceOnly: 'Open-Source / Self-Hosting (DSGVO)',
      llmTitle: 'BYOK LLM-API-Tokenrechner',
      llmEstBill: 'Geschätzte LLM-API-Kosten:',
      cacheSaves: 'Cache spart',
      modelProvider: 'KI-Modell & Klasse',
      llmCalls: 'LLM-Aufrufe / Lauf',
      tokensPerCall: 'Token pro LLM-Aufruf',
      promptCache: 'Prompt-Cache',
      lowestTotal: 'Günstigste Gesamtkosten:',
      annualSpreadVs: 'Jahresdifferenz vs.',
      savePerYear: 'sparen',
      platformLegend: 'Plattform',
      opsLegend: 'DevOps-Wartung',
      llmLegend: 'LLM-API',
      copyLink: 'Szenario-Link kopieren',
      linkCopied: 'Link kopiert',
      colPlatform: 'Plattform & Abrechnungseinheit',
      colCost: 'Relativer Monatspreis',
      colSplit: 'Plattform + LLM',
      colMonthly: 'Est. / Monat',
      colTotal: 'Gesamt / Monat',
      colAction: 'Details & Anbieter',
      lowestBadge: 'Am günstigsten',
      selfHostBadge: 'Self-Hosting',
      estRuntimeBadge: 'Laufzeit-Schätz.',
      vpsOnlyExclOps: 'Nur VPS (ohne DevOps-Aufwand)',
      llmBundled: 'LLM im Credit-Pool enthalten',
      savePerMo: 'Sparen',
      per1kRuns: '/ 1k Läufe',
      inspectMath: 'Rechenweg',
      platformMath: 'Plattform-Berechnung',
      watchOut: 'Wichtiger Hinweis',
      assumptionsBtn: 'Annahmen & Hinweise zur Berechnung',
      buildRoiLink: 'CFO-Migrations-ROI erstellen',
      assumptions: [
        'Self-Hosting-TCO: Reine VPS-Preise (6 $–28 $/Mo.) enthalten kein Setup, Docker-Updates, SSL, Backups oder Monitoring. Aktivieren Sie „Self-Hosting-Wartung“, um ~120 $/Mo. (~2 Std./Mo.) einzurechnen.',
        'CPU-Sekunden (Latenode): Schätzung für schnelle Webhook-Flows (~2,5–3,5 Sek.; Free-Tarif auf 5 Flows & 1 Worker begrenzt). Browser-Scraping oder lange KI-Wartezeiten erhöhen die Laufzeit 3x–10x.',
        'Webhooks vs. Polling: Die Berechnung geht von Instant-Webhooks aus. Häufiges 1-Minuten-Polling verbraucht bei Make zusätzliche Credits.',
        'Prüfen Sie vor einem Wechsel immer die aktuellen Konditionen direkt auf der offiziellen Preisseite des Anbieters.',
      ],
    },
    roi: {
      metaTitle: 'Zapier Migrations-ROI-Rechner & CFO-Briefing (2026)',
      metaDescription:
        'Berechnen Sie jährliche Einsparungen, Amortisationstage und ein fertiges Management-Briefing für den Wechsel von Zapier zu n8n oder Make.',
      h1: 'Zapier Migrations-ROI & CFO-Briefing',
      subtitle:
        'Geben Sie Ihre aktuelle Zapier-Rechnung und Ihren Stundensatz ein, um echte Amortisationstage, 3-Jahres-Ersparnisse und ein kopierbares Briefing zu erhalten.',
      step1Title: '1. Aktuelle Zapier-Rechnung & Migrationsumfang',
      step1Subtitle:
        'Berücksichtigt realen Engineering-Aufwand für den Netto-ROI im ersten Jahr.',
      currentBill: 'Aktuelle Zapier-Monatsrechnung (USD)',
      monthlyRuns: 'Durchläufe / Monat',
      avgSteps: 'Ø Schritte / Flow',
      workflowsCount: 'Aktive Workflows',
      hoursPerFlow: 'Stunden / Workflow',
      hourlyRate: 'Stundensatz ($)',
      targetBilling: 'Ziel-Abrechnung',
      selectedTarget: 'Gewählte Zielplattform',
      annualSavings: 'Ersparnis / Jahr',
      breakEven: 'Amortisation',
      migrationLabor: 'Migrationsaufwand',
      yearOneRoi: 'Netto-ROI Jahr 1',
      compareTargets: 'Alle Zielplattformen vergleichen (Zeile anklicken)',
      step2Title: '2. Versandfertiges CFO- / Management-Briefing',
      step2Subtitle:
        'Kopieren Sie den Business Case direkt in Slack, E-Mail, Notion oder drucken Sie ihn als 1-Seiten-PDF.',
      copyBrief: 'Briefing kopieren',
      briefCopied: 'Kopiert',
      printPdf: 'Drucken / PDF',
      shareLink: 'Link teilen',
    },
    zapierAlts: {
      metaTitle: 'Beste Zapier-Alternativen nach realen Kosten (2026)',
      metaDescription:
        'Vergleichen Sie 11 günstigere SaaS- und DSGVO-konforme Open-Source-Alternativen zu Zapier (n8n, Make, Activepieces, Latenode, Pabbly).',
      h1: 'Beste Zapier-Alternativen nach monatlichen Kosten',
      subtitle:
        'Zapier wird bei mehrstufigen Workflows schnell teuer. Hier sind 11 geprüfte Alternativen inklusive DSGVO-freundlicher Self-Hosting-Optionen wie n8n und Activepieces.',
      cheapestManaged: 'Günstigstes Managed-SaaS',
      bestOpenSource: 'Bestes Open-Source / DSGVO Self-Hosting',
      bestAiFirst: 'Beste KI-native Alternative',
      tableTitle: 'Vollständiges Kostenranking vs. Zapier',
      backToCalc: 'Eigenes Volumen im interaktiven Kostenrechner testen',
    },
    duels: {
      'zapier-vs-make': {
        metaTitle: 'Zapier vs. Make: Realer Kostenvergleich (2026)',
        metaDescription:
          'Vergleichen Sie echte monatliche Kosten von Zapier-Tasks gegenüber Make-Credits bei mehrstufigen Workflows.',
        h1: 'Zapier vs. Make: Echter Monatskosten-Vergleich',
        headline: 'Make senkt die Monatsrechnung um 60 %–85 %, während Zapier bei Nischen-Apps vorn liegt',
        summary:
          'Zapier berechnet jeden einzelnen Aktionsschritt teuer, während Make deutlich günstigere Modul-Credits bietet. Ab 2.000 mehrstufigen Durchläufen pro Monat amortisiert sich der Wechsel meist im ersten Monat.',
        chooseA: [
          'Sie benötigen Nischen-Integrationen, die nur im Zapier-Verzeichnis (7.000+ Apps) verfügbar sind',
          'Nicht-technische Teams bauen kurze 2–3-Schritt-Zaps unter 1.000 Tasks/Monat',
        ],
        chooseB: [
          'Sie betreiben komplexe Szenarien mit Routern, Schleifen und JSON-Transformationen',
          'Ihre Zapier-Rechnung liegt über 75 $/Monat und wächst weiter',
        ],
        migrationNote:
          'Ersetzen Sie beim Wechsel zu Make geplante Polling-Trigger möglichst durch Instant-Webhooks, um keine unnötigen Credits zu verbrauchen.',
        faqs: [
          {
            question: 'Wie viel günstiger ist Make gegenüber Zapier wirklich?',
            answer:
              'Bei 8.000 sechsstufigen Workflows pro Monat (jährlich) kostet Zapier rund 339 $/Monat (40.000 Tasks) gegenüber 53 $/Monat bei Make (48.000 Credits) – eine Ersparnis von über 3.400 $ pro Jahr.',
          },
          {
            question: 'Worin liegt der Unterschied zwischen Tasks und Credits?',
            answer:
              'Zapier zählt nur erfolgreiche Aktionen (Filter sind frei), während Make jedes ausgeführte Modul inkl. Trigger zählt – jedoch zu einem Bruchteil des Stückpreises.',
          },
        ],
      },
      'zapier-vs-n8n-cloud': {
        metaTitle: 'Zapier vs. n8n Cloud: Kosten- & KI-Vergleich (2026)',
        metaDescription:
          'Zapier Task-Preise vs. n8n Cloud Ausführungsmodell für komplexe Workflows, KI-Agenten und DSGVO-Self-Hosting.',
        h1: 'Zapier vs. n8n Cloud: Echter Kostenvergleich',
        headline: 'n8n rechnet pro Gesamtdurchlauf statt pro Schritt ab und schlägt Zapier bei KI-Workflows deutlich',
        summary:
          'Ein 10-schrittiger KI-Workflow mit 5.000 Durchläufen verbraucht 45.000 Zapier-Tasks (339 $/Mo.), aber nur 5.000 n8n-Ausführungen (55 $/Mo.) – mit voller Exportmöglichkeit auf einen eigenen DSGVO-Server.',
        chooseA: [
          'Fachabteilungen ohne Code-Kenntnisse suchen schnelle 2–3-Schritt-Verknüpfungen',
          'Das monatliche Volumen bleibt unter 750 Tasks',
        ],
        chooseB: [
          'Workflows umfassen 5+ Schritte, Schleifen oder LangChain-/MCP-KI-Agenten',
          'Sie benötigen JavaScript/Python-Nodes und optionales DSGVO-Self-Hosting in Deutschland/EU',
        ],
        migrationNote:
          'Prüfen Sie vorab, ob fehlende Nischen-Integrationen eine REST-API bieten, die direkt über den n8n HTTP-Request-Node angebunden werden kann.',
        faqs: [
          {
            question: 'Warum ist n8n für KI-Agenten so viel günstiger als Zapier?',
            answer:
              'n8n zählt genau 1 Execution pro vollständigem Workflow-Lauf – egal ob er 3 oder 30 Nodes umfasst. Zapier berechnet jeden einzelnen Schritt separat.',
          },
          {
            question: 'Lohnt sich n8n Self-Hosting in Deutschland für DSGVO?',
            answer:
              'Ja. Auf einem eigenen EU-VPS (z. B. Hetzner ab ca. 6 $/Mo.) bleiben alle Kundendaten auf Ihrer Infrastruktur ohne Ausführungs-Limits.',
          },
        ],
      },
    },
    labels: {
      chooseWhen: 'Wählen Sie',
      migrationWatchout: 'Wichtiger Migrationshinweis',
      benchmarkTableTitle: 'Kostenvergleich über vier Standard-Workloads',
      workloadCol: 'Workload',
      lowerCostCol: 'Günstiger',
      faqTitle: 'Häufig gestellte Fragen',
      saveWord: 'spart',
      tieWord: 'Gleichstand',
    },
  },

  es: {
    nav: {
      calculator: 'Calculadora',
      roi: 'ROI Migración',
      comparisons: 'Comparativas',
      alternatives: 'Alternativas',
      platforms: 'Plataformas',
      radar: 'Radar',
      compareTop: 'Zapier vs Make',
      pricingVerified: 'Precios verificados',
    },
    disclosure: {
      label: 'Transparencia:',
      short:
        'Comparador independiente. Algunos enlaces son de afiliado y financian la verificación continua de precios sin coste extra para ti.',
      howWeCalc: 'Metodología de cálculo',
    },
    home: {
      metaTitle: 'Calculadora de Precios Zapier, Make, n8n y Agentes IA (2026)',
      metaDescription:
        'Calcula la factura mensual real de tus flujos en Zapier, Make, n8n Cloud/Self-Hosted, Activepieces y Latenode + coste de tokens API OpenAI/Claude/Gemini.',
      h1: 'Cuánto cuestan realmente tus automatizaciones y agentes IA al mes',
      subtitle:
        'Zapier cobra por tarea, Make por crédito de módulo y n8n por ejecución completa. Compara la factura real en 12 plataformas más el coste de tokens de OpenAI, Claude, Gemini y DeepSeek.',
      roiBannerTitle: '¿Pagas más de 200 $/mes en Zapier? Genera un informe ROI',
      roiBannerText:
        'Introduce tu factura actual y tarifa por hora para calcular días de amortización, ahorro a 3 años y un informe listo para enviar a tu jefe o cliente.',
      roiBannerCta: 'Abrir calculadora ROI',
      whyTitle: 'Por qué el mismo flujo cuesta 10x más en la plataforma equivocada',
      whySubtitle:
        'Los precios iniciales engañan: 5.000 ejecuciones de 10 pasos consumen 45.000 tareas en Zapier, pero solo 5.000 ejecuciones en n8n.',
      topComparisonsTitle: 'Comparativas de precios cara a cara',
      topComparisonsSubtitle:
        'Calculadas sobre un volumen real de agencia (8.000 ejecuciones × 6 pasos al mes, facturación anual).',
      compareCta: 'Comparar',
      exploreEnglishNote: 'Explorar la base completa en inglés (80+ páginas y guías de volumen)',
    },
    calc: {
      titleFull: 'Calculadora mensual de Workflows + LLM',
      titleDuel: 'Duelo interactivo de precios',
      subtitle:
        'Ajusta ejecuciones mensuales, pasos y tokens LLM para comparar facturas totales reales.',
      presets: {
        solo: 'Freelance',
        agency: 'Agencia',
        'ai-agent': 'Pipeline Agente IA',
        scale: 'Alto volumen',
      },
      runsLabel: 'Ejecuciones de flujo / mes',
      stepsLabel: 'Pasos por flujo (incl. disparador)',
      stepsUnit: 'pasos',
      simple: '2 (simple)',
      agent: '10 (agente)',
      heavy: '25 (complejo)',
      billingCycle: 'Facturación',
      annual: 'Anual',
      monthly: 'Mensual',
      addLlm: 'Sumar coste de tokens API LLM',
      includeOps: 'Incluir mantenimiento VPS (+120 $/mes)',
      openSourceOnly: 'Open-source / auto-alojable',
      llmTitle: 'Estimador de tokens API LLM (BYOK)',
      llmEstBill: 'Factura API LLM estimada:',
      cacheSaves: 'el caché ahorra',
      modelProvider: 'Modelo IA y gama',
      llmCalls: 'Llamadas LLM / ejecución',
      tokensPerCall: 'Tokens por llamada LLM',
      promptCache: 'Caché prompt',
      lowestTotal: 'Menor coste total:',
      annualSpreadVs: 'Diferencia anual vs',
      savePerYear: 'ahorra',
      platformLegend: 'Plataforma',
      opsLegend: 'Ops DevOps',
      llmLegend: 'API LLM',
      copyLink: 'Copiar enlace',
      linkCopied: 'Enlace copiado',
      colPlatform: 'Plataforma y unidad',
      colCost: 'Coste mensual relativo',
      colSplit: 'Plataforma + LLM',
      colMonthly: 'Est. mensual',
      colTotal: 'Total est. / mes',
      colAction: 'Detalles y acceso',
      lowestBadge: 'Más económico',
      selfHostBadge: 'Auto-alojable',
      estRuntimeBadge: 'Duración est.',
      vpsOnlyExclOps: 'Solo VPS (sin mantenimiento)',
      llmBundled: 'LLM incluido en créditos',
      savePerMo: 'Ahorra',
      per1kRuns: '/ 1k ejec.',
      inspectMath: 'Ver fórmula',
      platformMath: 'Fórmula de plataforma',
      watchOut: 'Ten en cuenta',
      assumptionsBtn: 'Supuestos y notas del cálculo',
      buildRoiLink: 'Crear informe ROI para CFO',
      assumptions: [
        'TCO Auto-alojado: los costes VPS (6 $–28 $/mes) no incluyen configuración, actualizaciones Docker, SSL, copias de seguridad ni monitoreo. Activa «Incluir mantenimiento VPS» para sumar ~120 $/mes (~2 h/mes).',
        'Variación CPU (Latenode): basado en webhooks ligeros (~2,5–3,5 s; el plan gratuito limita a 5 flujos y 1 worker). Scraping o esperas IA lentas pueden multiplicar el coste 3x–10x.',
        'Webhooks vs Polling: se asumen webhooks instantáneos. El polling cada minuto consume créditos extra en Make incluso sin registros nuevos.',
        'Verifica siempre las tarifas actualizadas en la página oficial de cada proveedor antes de migrar.',
      ],
    },
    roi: {
      metaTitle: 'Calculadora ROI Migración de Zapier a Make / n8n (2026)',
      metaDescription:
        'Calcula el ahorro anual, días de recuperación y genera un informe ejecutivo listo para enviar al migrar fuera de Zapier.',
      h1: 'Calculadora ROI de migración Zapier e informe ejecutivo',
      subtitle:
        'Introduce tu factura mensual de Zapier y tu tarifa horaria para calcular los días de amortización exactos, ahorro a 3 años y un informe copiable.',
      step1Title: '1. Tu factura Zapier actual y alcance',
      step1Subtitle:
        'Incluye el coste real de horas de ingeniería para calcular el ROI neto en el primer año.',
      currentBill: 'Factura mensual actual de Zapier (USD)',
      monthlyRuns: 'Ejecuciones / mes',
      avgSteps: 'Pasos prom. / flujo',
      workflowsCount: 'Flujos activos a migrar',
      hoursPerFlow: 'Horas / flujo',
      hourlyRate: 'Tarifa por hora ($)',
      targetBilling: 'Ciclo de destino',
      selectedTarget: 'Plataforma destino elegida',
      annualSavings: 'Ahorro anual',
      breakEven: 'Amortización',
      migrationLabor: 'Coste migración',
      yearOneRoi: 'ROI neto Año 1',
      compareTargets: 'Comparar todas las alternativas (haz clic en una fila)',
      step2Title: '2. Informe listo para enviar a dirección / cliente',
      step2Subtitle:
        'Copia este caso de negocio para Slack, email o Notion, o imprímelo como PDF de 1 página.',
      copyBrief: 'Copiar informe',
      briefCopied: 'Informe copiado',
      printPdf: 'Imprimir / PDF',
      shareLink: 'Compartir enlace',
    },
    zapierAlts: {
      metaTitle: 'Mejores Alternativas a Zapier por Precio Real (2026)',
      metaDescription:
        'Compara 11 alternativas más baratas y open-source a Zapier (Make, n8n, Activepieces, Latenode, Pabbly) ordenadas por factura mensual real.',
      h1: 'Mejores alternativas a Zapier ordenadas por coste mensual',
      subtitle:
        'Zapier cobra por cada paso individual y encarece rápidamente cualquier flujo multi-paso. Compara 11 alternativas SaaS y open-source con matemática real.',
      cheapestManaged: 'SaaS gestionado más barato',
      bestOpenSource: 'Mejor open-source / auto-alojado',
      bestAiFirst: 'Mejor alternativa nativa de IA',
      tableTitle: 'Ranking completo de costes frente a Zapier',
      backToCalc: 'Prueba tu volumen exacto en la calculadora completa',
    },
    duels: {
      'zapier-vs-make': {
        metaTitle: 'Zapier vs Make: Comparativa de Precios Reales (2026)',
        metaDescription:
          'Compara la factura mensual real de tareas en Zapier frente a créditos en Make para flujos multi-paso y agencias.',
        h1: 'Zapier vs Make: comparativa de costes reales (2026)',
        headline: 'Make recorta la factura entre un 60 % y 85 %, mientras Zapier mantiene el catálogo más amplio',
        summary:
          'Zapier cobra caro cada acción exitosa, mientras que Make ofrece paquetes de créditos mucho más económicos. A partir de 2.000 ejecuciones multi-paso al mes, Make amortiza la migración en menos de 30 días.',
        chooseA: [
          'Tus flujos dependen de apps de nicho disponibles solo en las 7.000+ integraciones de Zapier',
          'Equipos sin código crean Zaps simples de 2–3 pasos por debajo de 1.000 tareas/mes',
        ],
        chooseB: [
          'Construyes escenarios con routers, bucles y transformaciones JSON complejas',
          'Tu factura de Zapier ya supera los 75 $/mes y sigue subiendo',
        ],
        migrationNote:
          'Al migrar a Make, sustituye disparadores programados (polling) por webhooks instantáneos siempre que sea posible para no desperdiciar créditos en comprobaciones vacías.',
        faqs: [
          {
            question: '¿Cuánto más barato es Make que Zapier en 2026?',
            answer:
              'Con 8.000 ejecuciones de 6 pasos al mes (anual), Zapier cuesta unos 339 $/mes (40.000 tareas) frente a 53 $/mes en Make (48.000 créditos), ahorrando más de 3.400 $ al año.',
          },
          {
            question: '¿Cuál es la diferencia entre tareas de Zapier y créditos de Make?',
            answer:
              'Zapier solo cuenta acciones posteriores al trigger (los filtros son gratis), mientras que Make cuenta cada módulo ejecutado, pero a un precio unitario 6x–10x menor.',
          },
        ],
      },
      'zapier-vs-n8n-cloud': {
        metaTitle: 'Zapier vs n8n Cloud: Precios y Agentes IA (2026)',
        metaDescription:
          'Compara el pago por tarea de Zapier frente al pago por ejecución completa de n8n Cloud para flujos de IA.',
        h1: 'Zapier vs n8n Cloud: comparativa de precios reales',
        headline: 'n8n cobra por ejecución completa y no por paso, superando a Zapier en flujos de 5+ pasos y agentes IA',
        summary:
          'Un flujo de IA de 10 pasos ejecutado 5.000 veces consume 45.000 tareas en Zapier (339 $/mes anual) pero solo 5.000 ejecuciones en n8n Cloud (55 $/mes), con opción de exportar a un VPS Docker propio.',
        chooseA: [
          'Equipos de marketing o ventas buscan integraciones rápidas sin tocar código',
          'Tu volumen mensual es inferior a 750 tareas',
        ],
        chooseB: [
          'Tus flujos tienen 5+ pasos, bucles o cadenas de agentes IA (LangChain, MCP)',
          'Necesitas nodos de código JavaScript/Python y libertad para auto-alojar en Docker',
        ],
        migrationNote:
          'Comprueba antes de migrar que tus herramientas de nicho tengan API REST para conectarlas con el nodo HTTP Request de n8n.',
        faqs: [
          {
            question: '¿Por qué n8n es tan barato frente a Zapier para agentes de IA?',
            answer:
              'Porque n8n cobra 1 sola ejecución por cada corrida completa del flujo sin importar si tiene 3 o 30 nodos, mientras Zapier cobra cada acción individual.',
          },
          {
            question: '¿Puedo mover mis flujos de n8n Cloud a un VPS propio después?',
            answer:
              'Sí. Puedes exportar tus flujos en JSON e importarlos directamente en n8n Community Edition sobre Docker.',
          },
        ],
      },
    },
    labels: {
      chooseWhen: 'Elige',
      migrationWatchout: 'Nota clave de migración',
      benchmarkTableTitle: 'Coste comparado en cuatro volúmenes estándar',
      workloadCol: 'Carga mensual',
      lowerCostCol: 'Mejor precio',
      faqTitle: 'Preguntas frecuentes',
      saveWord: 'ahorra',
      tieWord: 'Empate',
    },
  },

  ar: {
    nav: {
      calculator: 'الحاسبة',
      roi: 'عائد الانتقال',
      comparisons: 'المقارنات',
      alternatives: 'البدائل',
      platforms: 'المنصات',
      radar: 'التحديثات',
      compareTop: 'Zapier ضد Make',
      pricingVerified: 'آخر تحديث للأسعار',
    },
    disclosure: {
      label: 'إفصاح الشفافية:',
      short:
        'منصة مستقلة لمقارنة التكاليف. بعض الروابط الخارجية هي روابط إحالة (Affiliate) تساعدنا على تحديث الأسعار مجاناً دون أي تكلفة إضافية عليك.',
      howWeCalc: 'منهجية الحساب',
    },
    home: {
      metaTitle: 'حاسبة أسعار Zapier و Make و n8n ووكلاء الذكاء الاصطناعي (2026)',
      metaDescription:
        'احسب الفاتورة الشهرية الحقيقية لمسارات الأتمتة عبر Zapier و Make و n8n السحابي والمستضاف ذاتياً و Activepieces و Latenode مع تكلفة توكنات OpenAI و Claude و Gemini.',
      h1: 'كم تكلّف مسارات الأتمتة ووكلاء الذكاء الاصطناعي فعلياً كل شهر؟',
      subtitle:
        'Zapier يحاسب لكل مهمة، Make لكل وحدة (Credit)، و n8n لكل تنفيذ كامل. قارن فاتورتك الحقيقية عبر 12 منصة مع إضافة تكلفة توكنات OpenAI و Claude و Gemini و DeepSeek.',
      roiBannerTitle: 'تدفع أكثر من 200$ شهرياً لـ Zapier؟ أنشئ تقرير ROI جاهز للإدارة',
      roiBannerText:
        'أدخل فاتورتك الحالية وتكلفة ساعة العمل لحساب أيام استرداد التكلفة، الوفر خلال 3 سنوات، وملخص جاهز للإرسال عبر البريد أو PDF.',
      roiBannerCta: 'افتح حاسبة عائد الانتقال',
      whyTitle: 'لماذا يكلّف نفس المسار 10 أضعاف أكثر على المنصة الخاطئة؟',
      whySubtitle:
        'أسعار البداية لا تعكس الفاتورة الحقيقية: 5,000 تشغيل لمسار من 10 خطوات يستهلك 45,000 مهمة في Zapier مقابل 5,000 تنفيذ فقط في n8n.',
      topComparisonsTitle: 'مقارنات الأسعار وجهاً لوجه',
      topComparisonsSubtitle:
        'محسوبة على حجم عمل وكالة حقيقي (8,000 تشغيل × 6 خطوات شهرياً، فوترَة سنوية).',
      compareCta: 'قارن الآن',
      exploreEnglishNote: 'تصفح القاعدة الكاملة بالإنجليزية (أكثر من 80 صفحة مقارنة ودليل حجم)',
    },
    calc: {
      titleFull: 'حاسبة التكلفة الشهرية للأتمتة + توكنات LLM',
      titleDuel: 'مقارنة تفاعلية مباشرة للتكلفة',
      subtitle:
        'عدّل عدد التشغيلات الشهرية وعدد الخطوات وتوكنات الذكاء الاصطناعي لمقارنة الفواتير الحقيقية.',
      presets: {
        solo: 'مستقل',
        agency: 'وكالة نامية',
        'ai-agent': 'وكيل ذكاء اصطناعي',
        scale: 'حجم عمل ضخم',
      },
      runsLabel: 'عدد تشغيلات المسار / شهرياً',
      stepsLabel: 'عدد الخطوات في المسار (مع المشغّل)',
      stepsUnit: 'خطوات',
      simple: '2 (بسيط)',
      agent: '10 (وكيل AI)',
      heavy: '25 (متقدم)',
      billingCycle: 'نظام الفوترة',
      annual: 'سنوي',
      monthly: 'شهري',
      addLlm: 'إضافة تكلفة توكنات LLM',
      includeOps: 'إضافة صيانة الاستضافة الذاتية (+120$/شهر)',
      openSourceOnly: 'مفتوح المصدر / استضافة ذاتية',
      llmTitle: 'حاسبة توكنات API للنماذج (BYOK)',
      llmEstBill: 'تكلفة توكنات LLM المقدّرة:',
      cacheSaves: 'الكاش يوفّر',
      modelProvider: 'مزوّد النموذج والفئة',
      llmCalls: 'استدعاءات LLM / تشغيل',
      tokensPerCall: 'التوكنات لكل استدعاء',
      promptCache: 'تفعيل الكاش',
      lowestTotal: 'أقل فاتورة إجمالية:',
      annualSpreadVs: 'الفرق السنوي مقارنة بـ',
      savePerYear: 'وفر',
      platformLegend: 'المنصة',
      opsLegend: 'صيانة DevOps',
      llmLegend: 'توكنات LLM',
      copyLink: 'نسخ رابط السيناريو',
      linkCopied: 'تم النسخ',
      colPlatform: 'المنصة ووحدة المحاسبة',
      colCost: 'التكلفة الشهرية النسبية',
      colSplit: 'المنصة + LLM',
      colMonthly: 'التقدير الشهري',
      colTotal: 'الإجمالي / شهر',
      colAction: 'التفاصيل والرابط',
      lowestBadge: 'الأرخص',
      selfHostBadge: 'استضافة ذاتية',
      estRuntimeBadge: 'تقدير وقت تشغيل',
      vpsOnlyExclOps: 'سيرفر VPS فقط (دون صيانة)',
      llmBundled: 'تكلفة LLM مدمجة في الرصيد',
      savePerMo: 'وفر',
      per1kRuns: '/ ألف تشغيل',
      inspectMath: 'عرض الحساب',
      platformMath: 'معادلة تسعير المنصة',
      watchOut: 'انتبه لهذه النقطة',
      assumptionsBtn: 'فرضيات وملاحظات الحساب',
      buildRoiLink: 'إنشاء تقرير ROI للإدارة',
      assumptions: [
        'التكلفة الحقيقية للاستضافة الذاتية (TCO): أسعار السيرفر (6$–28$/شهر) لا تشمل وقت الإعداد وتحديثات Docker وSSL والنسخ الاحتياطي. فعّل خيار صيانة الاستضافة الذاتية لإضافة ~120$/شهر.',
        'تفاوت ثواني المعالج (Latenode): التقدير يفترض مكالمات API خفيفة (2.5–3.5 ثانية؛ الخطة المجانية محدودة بـ 5 مسارات و 1 Worker). مهام Scraping أو انتظار الذكاء الاصطناعي ترفع التكلفة 3x–10x.',
        'Webhooks مقابل Polling: الحسابات تفترض استخدام Webhooks فورية؛ الفحص المتكرر كل دقيقة يستهلك رصيداً إضافياً في Make.',
        'أسعار الشركات تتغير باستمرار؛ تحقق دائماً من صفحة التسعير الرسمية للمزوّد قبل الاشتراك.',
      ],
    },
    roi: {
      metaTitle: 'حاسبة عائد الانتقال من Zapier إلى Make أو n8n (2026)',
      metaDescription:
        'احسب الوفر السنوي وأيام استرداد التكلفة وأنشئ تقريراً تنفيذياً جاهزاً للإدارة عند الانتقال من Zapier.',
      h1: 'حاسبة عائد الانتقال من Zapier وتقرير الإدارة',
      subtitle:
        'أدخل فاتورة Zapier الشهرية وتكلفة ساعة العمل لمعرفة عدد أيام الاسترداد، الوفر خلال 3 سنوات، وملخص جاهز للنسخ أو الطباعة كملف PDF.',
      step1Title: '1. فاتورة Zapier الحالية ونطاق الانتقال',
      step1Subtitle:
        'يحسب صافي العائد الحقيقي في السنة الأولى بعد خصم وقت بناء المسارات.',
      currentBill: 'فاتورة Zapier الشهرية الحالية ($)',
      monthlyRuns: 'التشغيلات / شهر',
      avgSteps: 'متوسط الخطوات',
      workflowsCount: 'عدد المسارات المطلوب نقلها',
      hoursPerFlow: 'ساعات / مسار',
      hourlyRate: 'تكلفة الساعة ($)',
      targetBilling: 'نظام الفوترة الهدف',
      selectedTarget: 'المنصة البديلة المختارة',
      annualSavings: 'الوفر السنوي',
      breakEven: 'فترة الاسترداد',
      migrationLabor: 'تكلفة النقل',
      yearOneRoi: 'صافي العائد (سنة 1)',
      compareTargets: 'مقارنة جميع البدائل (انقر على أي صف لتحديث التقرير)',
      step2Title: '2. تقرير تنفيذي جاهز للإرسال (بريد / Slack / PDF)',
      step2Subtitle:
        'انسخ هذا التقرير مباشرة للبريد الإلكتروني أو Notion أو اطبعه كملف PDF من صفحة واحدة.',
      copyBrief: 'نسخ التقرير',
      briefCopied: 'تم النسخ',
      printPdf: 'طباعة / PDF',
      shareLink: 'مشاركة الرابط',
    },
    zapierAlts: {
      metaTitle: 'أفضل بدائل Zapier مرتبة حسب التكلفة الحقيقية (2026)',
      metaDescription:
        'قارن 11 بديلاً أرخص ومفتوح المصدر لـ Zapier مثل Make و n8n و Activepieces و Latenode و Pabbly بحسابات شهرية دقيقة.',
      h1: 'أفضل بدائل Zapier مرتبة حسب التكلفة الشهرية',
      subtitle:
        'يحاسب Zapier على كل خطوة بشكل منفصل مما يضاعف الفاتورة سريعاً. إليك 11 بديلاً سحابياً ومفتوح المصدر مرتبة حسب التكلفة الحقيقية.',
      cheapestManaged: 'أرخص منصة سحابية مدارة',
      bestOpenSource: 'أفضل بديل مفتوح المصدر (استضافة ذاتية)',
      bestAiFirst: 'أفضل بديل مخصص للذكاء الاصطناعي',
      tableTitle: 'الترتيب الكامل للتكاليف مقارنة بـ Zapier',
      backToCalc: 'جرّب حجم عملك الدقيق في الحاسبة التفاعلية',
    },
    duels: {
      'zapier-vs-make': {
        metaTitle: 'مقارنة أسعار Zapier ضد Make الحقيقية (2026)',
        metaDescription:
          'قارن الفاتورة الشهرية الحقيقية لمهام Zapier مقابل رصيد Make في المسارات متعددة الخطوات والوكالات.',
        h1: 'Zapier ضد Make: مقارنة التكلفة الشهرية الحقيقية',
        headline: 'يخفّض Make الفاتورة الشهرية بنسبة 60%–85% بينما يتفوق Zapier في التطبيقات النادرة',
        summary:
          'يفرض Zapier تسعيراً مرتفعاً لكل مهمة تنفيذ، في حين يوفر Make باقات رصيد أرخص بكثير. عند تجاوز 2,000 تشغيل شهري متعدد الخطوات، يسترد الانتقال إلى Make تكلفته خلال أول شهر.',
        chooseA: [
          'تعتمد على تطبيقات متخصصة موجودة فقط ضمن أكثر من 7,000 تكامل في Zapier',
          'تبني مسارات بسيطة من خطوتين أو ثلاث بأقل من 1,000 مهمة شهرياً',
        ],
        chooseB: [
          'تشغّل مسارات متعددة الخطوات مع تفريعات ومعالجة بيانات JSON',
          'تجاوزت فاتورة Zapier الشهرية 75$ وتستمر بالارتفاع',
        ],
        migrationNote:
          'عند الانتقال إلى Make، استبدل المشغّلات المجدولة (Polling) بـ Webhooks فورية حتى لا تستهلك رصيداً على الفحوصات الفارغة.',
        faqs: [
          {
            question: 'هل Make أرخص فعلاً من Zapier في 2026؟',
            answer:
              'نعم. عند 8,000 تشغيل لمسار من 6 خطوات شهرياً (سنوياً)، يكلّف Zapier نحو 339$/شهر (40,000 مهمة) مقابل 53$/شهر فقط في Make (48,000 وحدة)، بوفْر يتجاوز 3,400$ سنوياً.',
          },
          {
            question: 'ما الفرق بين مهام Zapier ورصيد Make؟',
            answer:
              'يحسب Zapier خطوات التنفيذ بعد المشغّل فقط، بينما يحسب Make كل وحدة تُنفّذ بما فيها المشغّل، لكن بتكلفة أقل بـ 6 إلى 10 أضعاف للوحدة.',
          },
        ],
      },
      'zapier-vs-n8n-cloud': {
        metaTitle: 'مقارنة أسعار Zapier ضد n8n Cloud ووكلاء الذكاء الاصطناعي (2026)',
        metaDescription:
          'قارن تسعير Zapier لكل خطوة مقابل تسعير n8n Cloud لكل تنفيذ كامل في مسارات الذكاء الاصطناعي.',
        h1: 'Zapier ضد n8n Cloud: مقارنة التكلفة الشهرية الحقيقية',
        headline: 'يحاسب n8n لكل تنفيذ كامل بدلاً من كل خطوة، ما يجعله أرخص بكثير لمسارات الذكاء الاصطناعي',
        summary:
          'مسار ذكاء اصطناعي من 10 خطوات يُشغّل 5,000 مرة يستهلك 45,000 مهمة في Zapier (339$/شهر سنوياً) مقابل 5,000 تنفيذ فقط في n8n Cloud (55$/شهر) مع إمكانية التصدير للاستضافة الذاتية على Docker.',
        chooseA: [
          'فريق غير تقني يحتاج ربط تطبيقات متخصصة بسرعة دون أي برمجة',
          'حجم التشغيل منخفض جداً (أقل من 750 مهمة شهرياً)',
        ],
        chooseB: [
          'مساراتك تتجاوز 5 خطوات أو تعتمد على وكلاء ذكاء اصطناعي (LangChain و MCP)',
          'تحتاج خطوات برمجية بـ JavaScript/Python وحرية الاستضافة الذاتية على سيرفر خاص',
        ],
        migrationNote:
          'تأكد قبل الانتقال أن أي تطبيق غير مدعوم أصلياً في n8n يوفّر REST API يمكن استدعاؤها عبر عقدة HTTP Request.',
        faqs: [
          {
            question: 'لماذا n8n أرخص بكثير من Zapier لمسارات الذكاء الاصطناعي؟',
            answer:
              'لأن n8n يحسب تشغيلاً واحداً للمسار بالكامل سواء احتوى على 3 عقد أو 30 عقدة، بينما يحاسب Zapier على كل خطوة منفصلة.',
          },
          {
            question: 'هل يمكنني نقل مساراتي من n8n Cloud إلى سيرفر خاص لاحقاً؟',
            answer:
              'نعم بسهولة تامة: صدّر المسارات كملف JSON واستوردها مباشرة على نسخة n8n Community المجانية عبر Docker.',
          },
        ],
      },
    },
    labels: {
      chooseWhen: 'اختر',
      migrationWatchout: 'ملاحظة مهمة عند الانتقال',
      benchmarkTableTitle: 'مقارنة التكلفة عبر 4 أحجام عمل قياسية',
      workloadCol: 'حجم العمل',
      lowerCostCol: 'الأوفر سعراً',
      faqTitle: 'أسئلة شائعة',
      saveWord: 'يوفر',
      tieWord: 'متعادل',
    },
  },
};

export function getUiCopy(lang: Locale): UiCopy {
  return UI_COPY[lang] ?? UI_COPY.en;
}
