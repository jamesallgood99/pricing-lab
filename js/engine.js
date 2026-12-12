/* Pricing Lab engine: pure functions, no DOM. Works in the browser (window.Engine) and Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const round = (x, d = 0) => { const m = Math.pow(10, d); return Math.round(x * m) / m; };
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : 0);

  /* ---------- 1. Stage diagnosis ---------- */
  const MODES = {
    first: { id: 'first', name: 'New product, first pricing' },
    addon: { id: 'addon', name: 'New product or add-on in an existing company' },
    iterate: { id: 'iterate', name: 'Iteration on current pricing' },
    modelChange: { id: 'modelChange', name: 'Model change' }
  };

  function diagnoseStage(intake) {
    const reasons = [];
    let mode;
    if (!intake.hasPayingCustomers) {
      mode = MODES.first;
      reasons.push('No paying customers yet, so there is no pricing to iterate on.');
    } else if (intake.newProduct) {
      mode = MODES.addon;
      reasons.push('Paying customer base exists and the work prices a new product or add-on.');
    } else if (!intake.metricFits || intake.goal === 'newMetric') {
      mode = MODES.modelChange;
      reasons.push('Current value metric no longer tracks customer value, so the model itself changes.');
    } else {
      mode = MODES.iterate;
      reasons.push('Current model works; the goal is to adjust price, packaging or discounting.');
    }
    if (intake.aiHeavy) reasons.push('AI features carry variable compute cost, so a cost floor applies to every tier.');
    if (intake.motion === 'sales') reasons.push('Sales-led motion: discount governance and packaging fences are emphasized.');
    if (intake.motion === 'plg') reasons.push('Product-led motion: transparent pricing and a free or low entry tier are emphasized.');
    if (['preseed', 'seed', 'seriesA'].includes(intake.companyStage)) reasons.push('Early-stage company: defaults favor fewer tiers and a simpler model.');

    const steps = {
      first: ['Model and value metric', 'Competitor benchmark', 'WTP research', 'Packaging', 'Messaging'],
      addon: ['Fit with current packaging', 'Cannibalization check', 'Add-on vs tier placement', 'AI cost floor', 'Messaging'],
      iterate: ['Realized price and discounts', 'Tier fences', 'Escalators', 'Grandfathering', 'Rollout comms'],
      modelChange: ['Migration impact', 'Dual-running period', 'Bill-shock checks', 'Change management', 'Rollout comms']
    }[mode.id];
    return { mode, reasons, emphasis: steps };
  }

  /* ---------- 2. Model scoring ---------- */
  const CRITERIA = [
    { id: 'valueAlignment', name: 'Value alignment', weight: 0.3 },
    { id: 'buyerPredictability', name: 'Buyer predictability', weight: 0.2 },
    { id: 'revenuePredictability', name: 'Revenue predictability', weight: 0.15 },
    { id: 'marginProtection', name: 'Margin protection', weight: 0.2 },
    { id: 'salesSimplicity', name: 'Sales simplicity', weight: 0.15 }
  ];

  // Base scores 1-5 per model, before profile adjustments.
  const MODELS = [
    { id: 'flat', name: 'Flat rate', base: { valueAlignment: 2, buyerPredictability: 5, revenuePredictability: 4, marginProtection: 2, salesSimplicity: 5 } },
    { id: 'seat', name: 'Per seat', base: { valueAlignment: 3, buyerPredictability: 4, revenuePredictability: 4, marginProtection: 3, salesSimplicity: 4 } },
    { id: 'tiered', name: 'Tiered (good-better-best)', base: { valueAlignment: 3, buyerPredictability: 4, revenuePredictability: 4, marginProtection: 3, salesSimplicity: 4 } },
    { id: 'usage', name: 'Usage-based', base: { valueAlignment: 4, buyerPredictability: 2, revenuePredictability: 2, marginProtection: 5, salesSimplicity: 2 } },
    { id: 'credits', name: 'Credits (prepaid commit)', base: { valueAlignment: 3, buyerPredictability: 4, revenuePredictability: 4, marginProtection: 4, salesSimplicity: 3 } },
    { id: 'hybrid', name: 'Hybrid (platform fee + usage)', base: { valueAlignment: 4, buyerPredictability: 3, revenuePredictability: 4, marginProtection: 4, salesSimplicity: 3 } },
    { id: 'outcome', name: 'Outcome-based', base: { valueAlignment: 5, buyerPredictability: 2, revenuePredictability: 2, marginProtection: 3, salesSimplicity: 2 } },
    { id: 'freemium', name: 'Freemium + paid tiers', base: { valueAlignment: 3, buyerPredictability: 4, revenuePredictability: 3, marginProtection: 2, salesSimplicity: 4 } }
  ];

  /**
   * profile: { variableCost 0-1, usageVariance 0-1, outcomeMeasurable 0-1, valuePerUser 0-1,
   *            buyerWantsPredictability 0-1, motion 'plg'|'sales'|'hybrid', earlyStage bool }
   */
  function scoreModels(profile) {
    const p = Object.assign({ variableCost: 0.5, usageVariance: 0.5, outcomeMeasurable: 0.3, valuePerUser: 0.5, buyerWantsPredictability: 0.5, motion: 'hybrid', earlyStage: false }, profile);
    const results = MODELS.map((m) => {
      const s = Object.assign({}, m.base);
      const why = [];
      const adj = (k, d, reason) => { s[k] = clamp(s[k] + d, 1, 5); if (reason) why.push(reason); };

      if (p.variableCost > 0.6) {
        if (['flat', 'seat', 'tiered', 'freemium'].includes(m.id)) adj('marginProtection', -1.5, 'High variable cost is not covered by a fixed price.');
        if (['usage', 'hybrid', 'credits'].includes(m.id)) adj('marginProtection', 0.5, 'Price scales with the cost to serve.');
      }
      if (p.valuePerUser < 0.4 && m.id === 'seat') adj('valueAlignment', -1.5, 'Value does not grow with headcount.');
      if (p.valuePerUser > 0.7 && m.id === 'seat') adj('valueAlignment', 1, 'Each user gets value directly.');
      if (p.outcomeMeasurable > 0.6 && m.id === 'outcome') { adj('valueAlignment', 0, 'Outcomes are discrete and measurable.'); adj('salesSimplicity', 1); }
      if (p.outcomeMeasurable < 0.4 && m.id === 'outcome') { adj('valueAlignment', -2, 'Outcomes are hard to define or attribute.'); adj('revenuePredictability', -0.5); }
      if (p.usageVariance > 0.6 && m.id === 'usage') adj('buyerPredictability', -1, 'Usage swings make bills unpredictable.');
      if (p.usageVariance > 0.6 && m.id === 'hybrid') adj('buyerPredictability', 0.5, 'Included allowance absorbs usage swings.');
      if (p.buyerWantsPredictability > 0.6) {
        const bp = (s.buyerPredictability - 3) * 0.5;
        adj('buyerPredictability', bp, bp < 0 ? 'Buyers in this market push back on variable bills.' : null);
      }
      if (p.motion === 'plg' && m.id === 'freemium') adj('salesSimplicity', 0.5, 'Fits a product-led motion.');
      if (p.motion === 'sales' && m.id === 'freemium') adj('valueAlignment', -1, 'Free tier adds little in a sales-led motion.');
      if (p.earlyStage && ['outcome', 'credits'].includes(m.id)) adj('salesSimplicity', -0.5, 'Adds operational complexity for an early-stage team.');

      const total = sum(CRITERIA.map((c) => s[c.id] * c.weight));
      return { id: m.id, name: m.name, scores: s, total: round((total / 5) * 100), reasons: why };
    });
    return results.sort((a, b) => b.total - a.total);
  }

  /* ---------- 3. Value metric scorecard ---------- */
  // candidate: { name, valueCorrelation 0-1, meterability 0-1, understandability 0-1, predictability 0-1 }
  function scoreValueMetrics(candidates) {
    return candidates
      .map((c) => ({ ...c, score: round(100 * (0.4 * c.valueCorrelation + 0.2 * c.meterability + 0.2 * c.understandability + 0.2 * c.predictability)) }))
      .sort((a, b) => b.score - a.score);
  }

  /* ---------- 4. Van Westendorp ---------- */
  // responses: [{ tooCheap, cheap, expensive, tooExpensive }] prices per respondent
  function vanWestendorp(responses, steps = 200) {
    const all = responses.flatMap((r) => [r.tooCheap, r.cheap, r.expensive, r.tooExpensive]);
    const lo = Math.min(...all), hi = Math.max(...all);
    const n = responses.length;
    const grid = [];
    for (let i = 0; i <= steps; i++) {
      const p = lo + ((hi - lo) * i) / steps;
      grid.push({
        price: p,
        tooCheap: responses.filter((r) => r.tooCheap >= p).length / n,
        notCheap: responses.filter((r) => r.cheap < p).length / n,
        cheap: responses.filter((r) => r.cheap >= p).length / n,
        expensive: responses.filter((r) => r.expensive <= p).length / n,
        notExpensive: responses.filter((r) => r.expensive > p).length / n,
        tooExpensive: responses.filter((r) => r.tooExpensive <= p).length / n
      });
    }
    const cross = (a, b) => {
      for (let i = 1; i < grid.length; i++) {
        const d0 = grid[i - 1][a] - grid[i - 1][b], d1 = grid[i][a] - grid[i][b];
        if (d0 === 0) return grid[i - 1].price;
        if ((d0 > 0 && d1 <= 0) || (d0 < 0 && d1 >= 0)) {
          const t = d0 / (d0 - d1);
          return grid[i - 1].price + t * (grid[i].price - grid[i - 1].price);
        }
      }
      return null;
    };
    const pmc = cross('tooCheap', 'notCheap');
    const pme = cross('tooExpensive', 'notExpensive');
    return {
      n,
      grid,
      pmc: pmc && round(pmc, 2),
      opp: round(cross('tooCheap', 'tooExpensive'), 2),
      ipp: round(cross('cheap', 'expensive'), 2),
      pme: pme && round(pme, 2),
      range: [pmc && round(pmc, 2), pme && round(pme, 2)]
    };
  }

  /* ---------- 5. Price point setter ---------- */
  // tier: { name, differentiatedValue (annual $), valueShare 0-1, annualCostToServe, targetMargin 0-1, competitorBand [lo,hi], wtp [lo,hi] } all annual $
  function setPricePoint(t) {
    const valueTarget = t.differentiatedValue * t.valueShare;
    const costFloor = t.annualCostToServe / (1 - t.targetMargin);
    const floor = Math.max(costFloor, t.wtp ? t.wtp[0] : 0);
    const ceiling = t.wtp ? t.wtp[1] : Infinity;
    const notes = [];
    let rec = clamp(valueTarget, floor, ceiling);
    if (valueTarget < costFloor) notes.push('Value target sits below the cost floor: tighten the allowance or move features up a tier.');
    if (t.wtp && valueTarget > t.wtp[1]) notes.push('Value target exceeds stated willingness to pay: strengthen the value story before pricing at full value.');
    if (t.competitorBand) {
      if (rec > t.competitorBand[1] * 1.25) notes.push('More than 25% above the competitor band: needs clear differentiated value in messaging.');
      else if (rec < t.competitorBand[0]) notes.push('Below the competitor band: check whether this signals low quality.');
    }
    if (costFloor > ceiling) { rec = costFloor; notes.push('Cost floor exceeds willingness to pay: this tier cannot be profitable as packaged.'); }
    rec = Math.round(rec / 10) * 10;
    const position = t.competitorBand ? (rec > t.competitorBand[1] ? 'Premium' : rec < t.competitorBand[0] ? 'Value' : 'Parity') : 'n/a';
    return { name: t.name, valueTarget: Math.round(valueTarget), costFloor: Math.round(costFloor), competitorBand: t.competitorBand, wtp: t.wtp, recommended: rec, priceToValue: round(rec / t.differentiatedValue, 3), position, notes };
  }

  /* ---------- 6. Tier unit economics ---------- */
  // tier: { name, annualPrice, discount 0-1, costToServe (annual), cac, annualChurn 0-1, annualExpansion 0-1 }
  function tierEconomics(t, thresholds = { maxPayback: 18, minLtvCac: 3 }) {
    const revenue = t.annualPrice * (1 - t.discount);
    const grossProfit = revenue - t.costToServe;
    const grossMargin = revenue ? grossProfit / revenue : 0;
    const monthlyGP = grossProfit / 12;
    const payback = monthlyGP > 0 ? t.cac / monthlyGP : Infinity;
    const netChurn = Math.max(0.05, t.annualChurn - t.annualExpansion * 0.5);
    const ltv = grossProfit / netChurn;
    const ltvCac = t.cac ? ltv / t.cac : Infinity;
    const flags = [];
    if (payback > thresholds.maxPayback) flags.push(`CAC payback ${round(payback, 1)} months exceeds ${thresholds.maxPayback}`);
    if (ltvCac < thresholds.minLtvCac) flags.push(`LTV to CAC ${round(ltvCac, 1)} is below ${thresholds.minLtvCac}`);
    if (grossMargin < 0.6) flags.push(`Gross margin ${Math.round(grossMargin * 100)}% is below 60%`);
    const fixes = [];
    if (payback > thresholds.maxPayback) fixes.push('Shift this tier to a self-serve or inside-sales motion to cut CAC.');
    if (grossMargin < 0.6) fixes.push('Raise the floor price or tighten the usage allowance.');
    if (ltvCac < thresholds.minLtvCac && t.annualChurn > 0.2) fixes.push('Churn is the drag: improve onboarding or add an annual-commit discount.');
    return { name: t.name, revenue: Math.round(revenue), grossProfit: Math.round(grossProfit), grossMargin: round(grossMargin, 3), cac: t.cac, payback: round(payback, 1), ltv: Math.round(ltv), ltvCac: round(ltvCac, 1), healthy: flags.length === 0, flags, fixes };
  }

  /* ---------- 7. Bang for buck ---------- */
  const EFFORT_POINTS = { S: 1, M: 2, L: 4, XL: 8 };
  const BFB = { valueCut: 45, effortCut: 1.5 };
  // feature: { name, status 'built'|'proposed', importance 0-100 (MaxDiff), adoption 0-1, priceImpact 0-1, effort 'S'..'XL', runCost 0-1 }
  function bangForBuck(features) {
    const scored = features.map((f) => {
      const value = 0.45 * (f.importance / 100) + 0.3 * f.adoption + 0.25 * f.priceImpact;
      // Built features cost only their maintenance and run cost; proposed ones carry build effort.
      const effort = f.status === 'built' ? 0.5 + 2 * (f.runCost || 0) : EFFORT_POINTS[f.effort] + 2 * (f.runCost || 0);
      return { ...f, value: round(value * 100), effortPoints: round(effort, 1), ratio: round((value * 100) / effort, 1) };
    });
    scored.forEach((s) => {
      const hiV = s.value >= BFB.valueCut, loE = s.effortPoints <= BFB.effortCut;
      s.group = hiV && loE ? 'Build or promote now' : hiV ? 'Strategic bet' : loE ? 'Quick extra' : 'Deprioritize';
      if (s.status === 'built') {
        s.packaging = s.importance >= 70 && s.priceImpact >= 0.5 ? 'Promote to a higher tier or add-on'
          : s.adoption >= 0.6 && s.importance >= 40 ? 'Include in every tier'
          : s.importance < 25 && s.adoption < 0.2 ? 'Retire' : 'Keep in current tier';
      }
    });
    return scored.sort((a, b) => b.ratio - a.ratio);
  }
  function median(a) { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  /* ---------- 8. Sentiment ---------- */
  const POS = ['worth', 'fair', 'love', 'value', 'great', 'easy', 'clear', 'happy', 'reasonable', 'justify', 'roi', 'saves', 'impressed', 'predictable', 'excited', 'good'];
  const NEG = ['expensive', 'too much', 'pricey', 'confusing', 'unpredictable', 'surprise', 'cheaper', 'worried', 'concern', 'hard to justify', 'pushback', 'frustrat', 'not worth', 'can\'t justify', 'complicated', 'nervous', 'churn', 'cancel'];
  const TOPICS = {
    'Price level': ['expensive', 'cheap', 'price', 'cost', 'pricey', 'budget', 'afford', 'worth'],
    'Model or metric': ['per seat', 'seat', 'usage', 'resolution', 'credit', 'per user', 'metric', 'outcome'],
    'Predictability': ['predictable', 'unpredictable', 'overage', 'surprise', 'bill', 'forecast', 'cap'],
    'Packaging': ['tier', 'plan', 'package', 'add-on', 'bundle', 'feature'],
    'Competitor comparison': ['competitor', 'cheaper', 'brightline', 'nimbus', 'corvo', 'alternative'],
    'Perceived value': ['value', 'roi', 'saves', 'time', 'impact', 'worth', 'justify']
  };
  function scoreSentiment(text) {
    const t = ' ' + text.toLowerCase() + ' ';
    const count = (list) => list.reduce((n, w) => n + (t.split(w).length - 1), 0);
    const neg = count(NEG);
    // Negated phrases contain positive stems ("not worth", "can't justify"); drop them before counting positives.
    const stripped = t.replace(/not worth|can't justify|hard to justify|not good|isn't clear|not clear/g, ' ');
    const pos = POS.reduce((n, w) => n + (stripped.split(w).length - 1), 0);
    const score = pos + neg === 0 ? 0 : round((pos - neg) / (pos + neg), 2);
    const topics = Object.keys(TOPICS).filter((k) => TOPICS[k].some((w) => t.includes(w)));
    return { score, label: score > 0.2 ? 'Positive' : score < -0.2 ? 'Negative' : 'Neutral', topics };
  }
  function aggregateSentiment(items) {
    const scored = items.map((i) => ({ ...i, ...scoreSentiment(i.text) }));
    const byAudience = {};
    scored.forEach((s) => { (byAudience[s.audience] = byAudience[s.audience] || []).push(s); });
    const audiences = Object.keys(byAudience).map((a) => {
      const list = byAudience[a];
      return { audience: a, n: list.length, avg: round(mean(list.map((x) => x.score)), 2), positive: list.filter((x) => x.label === 'Positive').length, negative: list.filter((x) => x.label === 'Negative').length, smallSample: list.length < 5 };
    });
    const used = new Set();
    const byTopic = Object.keys(TOPICS).map((topic) => {
      const list = scored.filter((s) => s.topics.includes(topic));
      // Prefer the strongest quote not already used for another theme.
      const ranked = [...list].sort((a, b) => b.topics.length - a.topics.length).sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
      const quote = ranked.find((q) => !used.has(q.text)) || ranked[0];
      if (quote) used.add(quote.text);
      return { topic, n: list.length, avg: list.length ? round(mean(list.map((x) => x.score)), 2) : null, quote: quote ? quote.text : null, quoteSource: quote ? `${quote.speaker}, ${quote.source}` : null };
    }).filter((t) => t.n > 0);
    const gaps = [];
    for (let i = 0; i < audiences.length; i++) for (let j = i + 1; j < audiences.length; j++) {
      const a = audiences[i], b = audiences[j];
      const d = Math.abs(a.avg - b.avg);
      if (d >= 0.5) gaps.push({ d, text: `${a.audience} (${a.avg}) and ${b.audience} (${b.avg}) disagree by ${round(d, 2)}.${internal(a) !== internal(b) ? ' An internal-vs-external gap usually signals an enablement problem, not a pricing one.' : ''}` });
    }
    gaps.sort((x, y) => y.d - x.d);
    return { items: scored, audiences, byTopic, gaps: gaps.map((g) => g.text) };
  }
  const internal = (a) => /internal|sales|cs|finance/i.test(a.audience);

  /* ---------- 9. Document triangulation ---------- */
  // docs: [{ id, type, title, date, fields: { buyer, value, unit, alternativeCost } }]
  const QUESTIONS = [
    { key: 'buyer', q: 'Who is the buyer?' },
    { key: 'value', q: 'What value do they get?' },
    { key: 'unit', q: 'What unit tracks that value?' },
    { key: 'alternativeCost', q: 'What do alternatives cost?' }
  ];
  function triangulate(docs) {
    return QUESTIONS.map(({ key, q }) => {
      const answers = docs.filter((d) => d.fields && d.fields[key]).map((d) => ({ doc: d.title, type: d.type, value: d.fields[key] }));
      const tally = {};
      answers.forEach((a) => { const k = normalize(a.value); (tally[k] = tally[k] || []).push(a); });
      const groups = Object.values(tally).sort((a, b) => b.length - a.length);
      // Alternative costs are expected to differ by competitor, so several values form a range, not a conflict.
      const status = answers.length === 0 ? 'missing' : key === 'alternativeCost' && groups.length > 1 ? 'range' : groups.length === 1 ? (answers.length >= 2 ? 'confirmed' : 'single source') : 'conflict';
      return { key, question: q, status, answer: groups[0] ? groups[0][0].value : null, support: status === 'range' ? answers : groups[0] || [], conflicts: status === 'range' ? [] : groups.slice(1).flat() };
    });
  }
  const normalize = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Very light heuristic extraction for pasted text in the demo.
  function extractFromText(text) {
    const prices = [...text.matchAll(/\$\s?([\d,]+(?:\.\d+)?)\s*(?:\/|per)\s*([a-z ]{2,20})/gi)].map((m) => ({ amount: Number(m[1].replace(/,/g, '')), unit: m[2].trim() }));
    const features = text.split('\n').filter((l) => /^\s*[-*•]\s+/.test(l)).map((l) => l.replace(/^\s*[-*•]\s+/, '').trim()).slice(0, 20);
    const personas = [...new Set((text.match(/\b(VP|Director|Head|Manager|Chief)\b[^,.\n]{0,40}/g) || []).map((s) => s.trim()))].slice(0, 8);
    return { prices, features, personas };
  }

  /* ---------- 10. Scenario model ---------- */
  // tiers: [{ name, annualPrice, discount, newPerMonth, monthlyChurn, monthlyExpansion, costToServe }]
  function scenario(tiers, months = 36, mult = { newAccounts: 1, churn: 1, discount: 1 }) {
    const out = [];
    const state = tiers.map(() => ({ accounts: 0, arrPerAccount: 0 }));
    for (let m = 1; m <= months; m++) {
      let arr = 0, gp = 0;
      tiers.forEach((t, i) => {
        const s = state[i];
        const price = t.annualPrice * (1 - Math.min(0.9, t.discount * mult.discount));
        if (!s.arrPerAccount) s.arrPerAccount = price;
        s.accounts = s.accounts * (1 - t.monthlyChurn * mult.churn) + t.newPerMonth * mult.newAccounts;
        s.arrPerAccount *= 1 + t.monthlyExpansion;
        arr += s.accounts * s.arrPerAccount;
        gp += s.accounts * (s.arrPerAccount - t.costToServe);
      });
      out.push({ month: m, arr: Math.round(arr), grossMargin: arr ? round(gp / arr, 3) : 0 });
    }
    return out;
  }

  /* ---------- 11. Messaging ---------- */
  // drivers: [{ name, category, persona, annualValue, uniqueVs: { competitor: 'unique'|'parity'|'behind' } }]
  function differentiatedValue(drivers, competitor) {
    return sum(drivers.filter((d) => !competitor || (d.uniqueVs && d.uniqueVs[competitor] === 'unique')).map((d) => d.annualValue));
  }
  function messagingPack(product, drivers, competitors, tiers) {
    const top = [...drivers].sort((a, b) => b.annualValue - a.annualValue);
    const lead = top[0];
    const headline = `${product} ${lead.headline}`;
    const pageCopy = tiers.map((t) => ({ tier: t.name, line: t.tagline, proof: t.proof }));
    const battlecards = competitors.map((c) => {
      const unique = drivers.filter((d) => d.uniqueVs[c.name] === 'unique');
      const behind = drivers.filter((d) => d.uniqueVs[c.name] === 'behind');
      return {
        competitor: c.name,
        differentiatedValue: differentiatedValue(drivers, c.name),
        winOn: unique.map((d) => `${d.name}: ${d.claim}`),
        neutralize: behind.map((d) => `${d.name}: ${d.counter}`),
        priceResponse: `${c.name} lists lower on paper. Compare cost per ${c.valueUnitCompare || 'outcome'}, then show the ${unique.length === 1 ? "one thing" : unique.length + " things"} only we do.`
      };
    });
    const objections = [
      { objection: 'It\'s too expensive.', response: `At typical volume the customer gets about $${fmt(sum(drivers.map((d) => d.annualValue)))} a year in value; the price is a fraction of that. Walk the value calculator with their numbers.` },
      { objection: 'Competitor X is cheaper.', response: 'Compare cost per resolved outcome, not list price. Our included allowance and resolution rate change the math.' },
      { objection: 'Usage bills are unpredictable.', response: 'Every plan includes a monthly allowance, overage is capped, and unused credits roll over for one quarter.' }
    ];
    return { headline, valueNarrative: top.map((d) => `${d.name} (${d.category}): ${d.claim}`), pageCopy, battlecards, objections };
  }
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  return { MODES, CRITERIA, MODELS, diagnoseStage, scoreModels, scoreValueMetrics, vanWestendorp, setPricePoint, tierEconomics, bangForBuck, BFB, scoreSentiment, aggregateSentiment, triangulate, extractFromText, scenario, differentiatedValue, messagingPack, round, clamp, fmt };
});
