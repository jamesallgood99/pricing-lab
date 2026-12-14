/* Demo data. Everything here is fictional: Acme Corp, its product and all competitors are invented. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DemoData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Deterministic pseudo-random numbers so the demo looks the same on every load.
  let seed = 42;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const norm = (mu, sd) => { const u = 1 - rnd(), v = rnd(); return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  function vwSample(n, center, spread) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = Math.max(center * 0.4, norm(center, center * spread));
      const tooCheap = Math.round(c * (0.35 + rnd() * 0.15));
      const cheap = Math.round(c * (0.65 + rnd() * 0.15));
      const expensive = Math.round(c * (1.15 + rnd() * 0.2));
      const tooExpensive = Math.round(c * (1.6 + rnd() * 0.4));
      out.push({ tooCheap, cheap, expensive, tooExpensive });
    }
    return out;
  }

  const company = {
    name: 'Acme Corp',
    product: 'Acme Assist',
    description: 'AI support agent that resolves customer tickets across chat and email, with human handoff.',
    currentPricing: 'Per seat: $79 per agent seat per month, three tiers.',
    goal: 'Move from per-seat pricing to a model that tracks AI resolutions without shocking existing customers.'
  };

  const intake = {
    hasPayingCustomers: true,
    newProduct: false,
    metricFits: false,
    goal: 'newMetric',
    companyStage: 'seriesB',
    productStage: 'growth',
    motion: 'hybrid',
    aiHeavy: true
  };

  const modelProfile = { variableCost: 0.75, usageVariance: 0.65, outcomeMeasurable: 0.7, valuePerUser: 0.3, buyerWantsPredictability: 0.7, motion: 'hybrid', earlyStage: false };

  const valueMetrics = [
    { name: 'Automated resolutions', valueCorrelation: 0.86, meterability: 0.8, understandability: 0.8, predictability: 0.55, evidence: 'Usage analysis: r = 0.71 with net retention' },
    { name: 'Agent seats', valueCorrelation: 0.3, meterability: 1, understandability: 1, predictability: 0.95, evidence: 'Seats fell 18% at AI-heavy accounts while value rose' },
    { name: 'Conversations handled', valueCorrelation: 0.62, meterability: 0.95, understandability: 0.75, predictability: 0.6, evidence: 'Counts failed conversations too' },
    { name: 'AI credits', valueCorrelation: 0.5, meterability: 1, understandability: 0.45, predictability: 0.7, evidence: 'Persona docs: buyers cannot map credits to outcomes' }
  ];

  const documents = [
    { id: 'd1', type: 'PRD', title: 'PRD: Acme Assist 3.0 autonomous resolution', date: '2026-10-02',
      fields: { buyer: 'VP of Customer Support', value: 'Fewer tickets reaching human agents', unit: 'Automated resolutions', alternativeCost: '$6 to $9 per human-handled ticket' },
      extracted: ['Target: 55% of tier-1 tickets resolved without a human', 'Inference cost about $0.18 per resolution', 'Launch stage: GA in Q1'] },
    { id: 'd2', type: 'Persona', title: 'Persona docs: support buyer and admin', date: '2026-08-14',
      fields: { buyer: 'VP of Customer Support', value: 'Fewer tickets reaching human agents', unit: 'Automated resolutions' },
      extracted: ['Budget owner: VP Support, approval up to $50K without CFO', 'Admin persona cares about predictable monthly bills', 'Buyer measures cost per ticket and CSAT'] },
    { id: 'd3', type: 'Feature-benefit map', title: 'Feature-benefit map, Q4', date: '2026-11-01',
      fields: { value: 'Lower cost per ticket', unit: 'Agent seats' },
      extracted: ['14 features mapped to 5 benefits', 'Still frames packaging around seats', 'Analytics and QA tied to the Ops Manager persona'] },
    { id: 'd4', type: 'Competitor', title: 'Brightline pricing page (captured)', date: '2026-11-20',
      fields: { unit: 'Automated resolutions', alternativeCost: '$0.89 to $0.99 per resolution' },
      extracted: ['Starter $0.99, Growth $0.89 per resolution, no allowance', 'Seats sold separately at $55', 'Enterprise is contact sales'] },
    { id: 'd5', type: 'Competitor', title: 'Nimbus Desk packaging sheet', date: '2026-09-30',
      fields: { unit: 'Agent seats', alternativeCost: '$89 per seat with 10 AI resolutions per seat' },
      extracted: ['$89 per seat per month', '10 AI resolutions per seat included, $1.75 overage'] },
    { id: 'd6', type: 'Win/loss', title: 'Win/loss engine: Q3 summary', date: '2026-10-15',
      fields: { buyer: 'VP of Customer Support', value: 'Fewer tickets reaching human agents' },
      extracted: ['Price cited in 31% of losses', 'Losses to Brightline mention per-resolution pricing'] }
  ];

  const competitors = [
    { name: 'Brightline', metric: 'Per resolution', source: 'Pricing page (Starter and Growth published)', captured: '2026-11-20', confidence: 'High',
      tiers: [{ name: 'Starter', price: '$0.99 per resolution + $55 per seat' }, { name: 'Growth', price: '$0.89 per resolution + $55 per seat' }, { name: 'Enterprise', price: 'Contact sales; no deals seen at this size' }],
      unavailable: { Large: 'Unknown' },
      cost: (r) => (r <= 1000 ? 0.99 : 0.89) * r + 55 * Math.ceil(r / 600), valueUnitCompare: 'resolution' },
    { name: 'Nimbus Desk', metric: 'Per seat with included AI', source: 'Packaging sheet from prospect', captured: '2026-09-30', confidence: 'Medium',
      tiers: [{ name: 'Growth', price: '$89 per seat, 10 AI resolutions per seat' }],
      cost: (r) => { const seats = Math.ceil(r / 400); return 89 * seats + Math.max(0, r - seats * 10) * 1.75; }, valueUnitCompare: 'resolution' },
    { name: 'Corvo AI', metric: 'Credits', source: 'Win/loss interviews (estimated range)', captured: '2026-10-15', confidence: 'Low',
      unavailable: { Small: 'N/A' }, unavailableNote: { 'N/A': 'Does not sell below 1,000 resolutions a month' },
      tiers: [{ name: 'Enterprise', price: 'Contact sales; est. $1.10 to $1.40 per resolution in credits' }],
      cost: (r) => 1.25 * r + 400, valueUnitCompare: 'resolution' }
  ];
  const sizes = [{ name: 'Small', resolutions: 500 }, { name: 'Mid', resolutions: 3000 }, { name: 'Large', resolutions: 15000 }];

  // Proposed hybrid tiers: platform fee + included resolutions + overage.
  const tiers = [
    { name: 'Starter', platformFee: 329, included: 300, overage: 1.1, seats: 3, differentiatedValue: 14000, valueShare: 0.28, annualCostToServe: 900, targetMargin: 0.75, competitorBand: [2900, 4300],
      tagline: 'Automate your first 300 tickets a month.', proof: 'Most teams under 2,000 tickets/month resolve 40%+ automatically in week one.' },
    { name: 'Pro', platformFee: 1590, included: 2000, overage: 0.9, seats: 15, differentiatedValue: 96000, valueShare: 0.2, annualCostToServe: 3600, targetMargin: 0.75, competitorBand: [16000, 26000],
      tagline: 'Resolve most tier-1 tickets without a human.', proof: 'Pro customers cut cost per ticket by 38% on average.' },
    { name: 'Enterprise', platformFee: 6500, included: 10000, overage: 0.7, seats: 60, differentiatedValue: 520000, valueShare: 0.15, annualCostToServe: 15000, targetMargin: 0.75, competitorBand: [70000, 110000],
      tagline: 'Governed AI resolution at global scale.', proof: 'Audit trails, SSO and data residency included.' }
  ];

  const packaging = {
    features: ['AI resolutions included / mo', 'Human handoff', 'Email + chat channels', 'Voice channel', 'Custom actions (API)', 'QA analytics', 'Audit log', 'SSO and SCIM', 'Data residency', 'Premium support'],
    matrix: {
      Starter: ['300', true, true, false, false, false, false, false, false, false],
      Pro: ['2,000', true, true, true, true, true, false, false, false, false],
      Enterprise: ['10,000', true, true, true, true, true, true, true, true, true]
    },
    fences: [
      { feature: 'Voice channel', rationale: 'Voice volume signals a larger support team; anchors Pro.' },
      { feature: 'Audit log', rationale: 'Required by regulated buyers; strongest Enterprise upgrade driver.' },
      { feature: 'QA analytics', rationale: null }
    ]
  };

  const wtpResponses = { Starter: vwSample(60, 3600, 0.3), Pro: vwSample(80, 21000, 0.28), Enterprise: vwSample(40, 95000, 0.3) };

  const valueDrivers = [
    { name: 'Deflected tickets', category: 'Cost avoided', persona: 'VP Support', annualValue: 62000, headline: 'resolves your tier-1 tickets before they reach an agent.',
      claim: 'Resolves 55% of tier-1 tickets end to end, at about $0.90 versus $7 for a human-handled ticket.', counter: 'Brightline matches on simple FAQs; show resolution on multi-step tickets.',
      formula: 'tickets/mo x 12 x resolution rate x (human cost - AI cost)', uniqueVs: { Brightline: 'parity', 'Nimbus Desk': 'unique', 'Corvo AI': 'parity' } },
    { name: 'Actions in your systems', category: 'Cost avoided', persona: 'Support Ops', annualValue: 21000, headline: 'finishes the job, not just the answer.',
      claim: 'Custom actions issue refunds, update orders and reset accounts without a human.', counter: '',
      formula: 'action tickets/mo x 12 x minutes saved x loaded cost/min', uniqueVs: { Brightline: 'unique', 'Nimbus Desk': 'unique', 'Corvo AI': 'parity' } },
    { name: 'Predictable spend', category: 'Risk reduced', persona: 'Finance / Admin', annualValue: 6000, headline: 'keeps AI spend predictable.',
      claim: 'Monthly allowance, capped overage and quarterly rollover.', counter: '',
      formula: 'avg overage avoided per year', uniqueVs: { Brightline: 'unique', 'Nimbus Desk': 'parity', 'Corvo AI': 'unique' } },
    { name: 'CSAT on automated tickets', category: 'Revenue gained', persona: 'VP Support', annualValue: 9000, headline: 'raises CSAT while it cuts cost.',
      claim: 'Automated tickets score 4.6 CSAT, within 0.1 of human agents.', counter: 'Corvo shows higher CSAT in retail; lead with multi-step resolution.',
      formula: 'retained revenue from CSAT lift', uniqueVs: { Brightline: 'unique', 'Nimbus Desk': 'parity', 'Corvo AI': 'behind' } }
  ];

  const economics = [
    { name: 'Starter', annualPrice: 3948, discount: 0.05, costToServe: 900, cac: 2400, annualChurn: 0.3, annualExpansion: 0.2 },
    { name: 'Pro', annualPrice: 19080, discount: 0.12, costToServe: 3600, cac: 22000, annualChurn: 0.14, annualExpansion: 0.25 },
    { name: 'Enterprise', annualPrice: 78000, discount: 0.2, costToServe: 15000, cac: 68000, annualChurn: 0.08, annualExpansion: 0.3 }
  ];

  const scenarioTiers = [
    { name: 'Starter', annualPrice: 3948, discount: 0.05, newPerMonth: 30, monthlyChurn: 0.029, monthlyExpansion: 0.012, costToServe: 900 },
    { name: 'Pro', annualPrice: 19080, discount: 0.12, newPerMonth: 9, monthlyChurn: 0.012, monthlyExpansion: 0.015, costToServe: 3600 },
    { name: 'Enterprise', annualPrice: 78000, discount: 0.2, newPerMonth: 1.5, monthlyChurn: 0.007, monthlyExpansion: 0.018, costToServe: 15000 }
  ];

  const customerImpact = [
    { segment: 'Seat-heavy, low AI use', accounts: 140, arr: 1820000, change: 0.09, note: 'Pay more: platform fee exceeds current seat spend. Offer 12-month grandfathering.' },
    { segment: 'Balanced', accounts: 310, arr: 4650000, change: -0.02, note: 'Roughly flat; migrate at renewal.' },
    { segment: 'AI-heavy, few seats', accounts: 95, arr: 980000, change: 0.31, note: 'Pay more as resolutions are now priced; value is highest here. Price-protect year one.' },
    { segment: 'Enterprise contracts', accounts: 22, arr: 2100000, change: 0.06, note: 'Move at renewal with negotiated allowance.' }
  ];

  const features = [
    { name: 'Human handoff', status: 'built', importance: 88, adoption: 0.92, priceImpact: 0.3, effort: 'S', runCost: 0.05 },
    { name: 'Custom actions (API)', status: 'built', importance: 81, adoption: 0.41, priceImpact: 0.7, effort: 'M', runCost: 0.2 },
    { name: 'QA analytics', status: 'built', importance: 46, adoption: 0.33, priceImpact: 0.35, effort: 'M', runCost: 0.05 },
    { name: 'Audit log', status: 'built', importance: 72, adoption: 0.18, priceImpact: 0.65, effort: 'M', runCost: 0.02 },
    { name: 'Legacy macros', status: 'built', importance: 14, adoption: 0.12, priceImpact: 0.02, effort: 'S', runCost: 0.1 },
    { name: 'Voice channel', status: 'built', importance: 58, adoption: 0.22, priceImpact: 0.5, effort: 'L', runCost: 0.6 },
    { name: 'Multilingual auto-detect', status: 'proposed', importance: 64, adoption: 0.45, priceImpact: 0.3, effort: 'S', runCost: 0.1 },
    { name: 'Proactive outreach agent', status: 'proposed', importance: 55, adoption: 0.25, priceImpact: 0.6, effort: 'XL', runCost: 0.5 },
    { name: 'Resolution forecasting', status: 'proposed', importance: 49, adoption: 0.3, priceImpact: 0.45, effort: 'M', runCost: 0.05 },
    { name: 'Spend cap controls', status: 'proposed', importance: 70, adoption: 0.6, priceImpact: 0.2, effort: 'S', runCost: 0 },
    { name: 'Custom LLM bring-your-own', status: 'proposed', importance: 31, adoption: 0.08, priceImpact: 0.55, effort: 'XL', runCost: 0.2 },
    { name: 'Slack-native agent', status: 'proposed', importance: 38, adoption: 0.35, priceImpact: 0.15, effort: 'M', runCost: 0.15 }
  ];

  const feedback = [
    { audience: 'Internal: Sales', speaker: 'AE, mid-market', source: 'Granola: pricing review', date: '2026-11-18', text: 'Reps are worried the platform fee looks expensive next to Brightline on the first call. Hard to justify without the calculator.' },
    { audience: 'Internal: Sales', speaker: 'Sales director', source: 'Slack #pricing', date: '2026-11-19', text: 'Per resolution is clear for buyers but I expect pushback on overage from procurement.' },
    { audience: 'Internal: Sales', speaker: 'SDR lead', source: 'Pulse survey', date: '2026-11-21', text: 'Confusing to explain included resolutions versus credits. Need a one-liner.' },
    { audience: 'Internal: Sales', speaker: 'Enterprise AE', source: 'Pulse survey', date: '2026-11-21', text: 'Enterprise buyers love that the audit log and SSO are included. Easy upgrade story.' },
    { audience: 'Internal: Sales', speaker: 'AE, SMB', source: 'Pulse survey', date: '2026-11-22', text: 'Starter at $329 feels too much for tiny teams, they will churn to cheaper tools.' },
    { audience: 'Internal: Finance', speaker: 'FP&A lead', source: 'Granola: pricing committee', date: '2026-11-20', text: 'Margin floor is reasonable and the model is predictable enough to forecast with the platform fee.' },
    { audience: 'Internal: Finance', speaker: 'CFO', source: 'Granola: pricing committee', date: '2026-11-20', text: 'Good that overage protects margin on heavy AI users. Concern about revenue dip during migration.' },
    { audience: 'Prospects', speaker: 'VP Support, fintech', source: 'Gong: discovery call', date: '2026-11-12', text: 'Paying per resolution makes sense, the ROI is easy to see against our cost per ticket.' },
    { audience: 'Prospects', speaker: 'Director Support Ops, retail', source: 'Gong: demo', date: '2026-11-14', text: 'Brightline quoted cheaper per resolution. What do we get for the platform fee?' },
    { audience: 'Prospects', speaker: 'Head of CX, SaaS', source: 'Gong: pricing call', date: '2026-11-16', text: 'I like that the bill is predictable with the included allowance and a cap on overage.' },
    { audience: 'Prospects', speaker: 'VP Support, travel', source: 'Gong: negotiation', date: '2026-11-17', text: 'Seasonal spikes worry me, an unpredictable bill in summer would be a surprise for finance.' },
    { audience: 'Prospects', speaker: 'Support manager, health', source: 'Post-demo survey', date: '2026-11-18', text: 'Great value if it really resolves half our tickets. Worth it.' },
    { audience: 'Prospects', speaker: 'COO, ecommerce', source: 'Gong: discovery call', date: '2026-11-19', text: 'Too expensive for our volume right now, the Starter tier is close but the price is high.' },
    { audience: 'CAB', speaker: 'CAB member, logistics', source: 'Granola: CAB session', date: '2026-11-05', text: 'Moving off seats is the right call. We cut agents and still pay for seats today, which feels unfair.' },
    { audience: 'CAB', speaker: 'CAB member, insurance', source: 'Granola: CAB session', date: '2026-11-05', text: 'Resolution pricing is fair as long as failed handoffs are not billed. Clear definition matters.' },
    { audience: 'CAB', speaker: 'CAB member, telecom', source: 'Gong: CAB recording', date: '2026-11-05', text: 'We would pay more for custom actions. That is where the real value and time savings are.' },
    { audience: 'CAB', speaker: 'CAB member, retail', source: 'CAB survey', date: '2026-11-07', text: 'Rollover of unused resolutions would make this easy to approve. Happy with the direction.' },
    { audience: 'CAB', speaker: 'CAB member, SaaS', source: 'CAB survey', date: '2026-11-07', text: 'Concern that migration raises our renewal. Need price protection for year one.' },
    { audience: 'Customers', speaker: 'Admin, mid-market', source: 'CS call notes', date: '2026-11-22', text: 'The new tiers are clear and the analytics in Pro are a good reason to upgrade.' },
    { audience: 'Customers', speaker: 'Support lead, SMB', source: 'CS call notes', date: '2026-11-23', text: 'Nervous that overage will hit us. We need a cap.' }
  ];

  const hypotheses = [
    { text: 'Mid-market buyers will pay about 20% more for custom actions', confidence: 'Medium', status: 'Supported', evidence: 'CAB telecom quote; MaxDiff rank 2; Pro WTP above band', owner: 'PMM' },
    { text: 'Per-resolution pricing reduces price-related losses to Brightline', confidence: 'Medium', status: 'Untested', evidence: 'Win/loss: 31% of losses cite price', owner: 'PMM' },
    { text: 'A capped overage removes procurement objections', confidence: 'High', status: 'Supported', evidence: '4 of 6 predictability mentions positive once cap explained', owner: 'Sales' },
    { text: 'Starter at $329 is too high for teams under 5 agents', confidence: 'Low', status: 'Untested', evidence: '2 negative mentions; Starter WTP study n=60', owner: 'PMM' },
    { text: 'Seat-heavy customers will churn on migration', confidence: 'Low', status: 'Rejected', evidence: 'CAB and CS calls: grandfathering offset concern', owner: 'CS' }
  ];

  const budgetMap = [
    { segment: 'SMB', owner: 'Head of Support', line: 'Support tooling', threshold: '$5K card / no PO', timing: 'Monthly', check: 'Starter annual $3,948 sits under the no-PO limit' },
    { segment: 'Mid-market', owner: 'VP Support', line: 'Support tooling', threshold: '$50K without CFO', timing: 'Fiscal Q1 budgets', check: 'Pro list $19,080 plus overage stays under $50K at expected volume' },
    { segment: 'Enterprise', owner: 'VP CX + Procurement', line: 'CX platform', threshold: '$100K triggers security review', timing: 'Annual, Oct planning', check: 'Enterprise list $78,000 sits under the review trigger; large deals cross it' }
  ];

  const interviewGuide = [
    'What do you spend today to resolve a support ticket, end to end?',
    'Which budget line would this come from, and who signs off above what amount?',
    'What did you compare us with, including doing nothing or building it in house?',
    'When did the product first feel worth paying for? What happened that day?',
    'If your bill doubled because volume doubled, how would finance react?',
    'At what monthly price would this feel too cheap to trust? Too expensive to consider?'
  ];

  const decisionLog = [
    { date: '2026-11-20', decision: 'Value metric: automated resolutions', owner: 'Director, PMM', approvers: 'CPO, CFO', alternatives: 'Seats (rejected: falls as AI succeeds); credits (rejected: buyers cannot map to outcomes)' },
    { date: '2026-11-24', decision: 'Hybrid model: platform fee + included resolutions + capped overage', owner: 'Director, PMM', approvers: 'Pricing committee', alternatives: 'Pure per-resolution (rejected: bill volatility)' }
  ];

  return { company, intake, modelProfile, valueMetrics, documents, competitors, sizes, tiers, packaging, wtpResponses, valueDrivers, economics, scenarioTiers, customerImpact, features, feedback, hypotheses, budgetMap, interviewGuide, decisionLog };
});
