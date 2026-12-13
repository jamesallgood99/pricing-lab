/* One computed model of the workspace, shared by the UI and the executive export. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Model = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const kmoney = (n) => (Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : Math.abs(n) >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n));
  function compute(s, E, D) {
    const diagnosis = E.diagnoseStage(s.intake);
    const models = E.scoreModels(s.profile);
    const metrics = E.scoreValueMetrics(D.valueMetrics);
    const triangulation = E.triangulate(D.documents);
    const vw = {}; D.tiers.forEach((t) => { vw[t.name] = E.vanWestendorp(D.wtpResponses[t.name]); });
    const prices = D.tiers.map((t) => E.setPricePoint({ ...t, annualCostToServe: t.annualCostToServe * s.econ.aiCost, wtp: vw[t.name].range }));
    const acmeCost = (r) => { const t = r <= 800 ? D.tiers[0] : r <= 5000 ? D.tiers[1] : D.tiers[2]; return { tier: t.name, cost: t.platformFee + Math.max(0, r - t.included) * t.overage }; };
    const benchmark = D.sizes.map((sz) => {
      const a = acmeCost(sz.resolutions);
      const rows = [{ name: `Acme Assist (${a.tier})`, monthly: a.cost, us: true }].concat(D.competitors.map((c) => { const gap = c.unavailable && c.unavailable[sz.name]; return { name: c.name, monthly: gap ? null : c.cost(sz.resolutions), gap: gap || null, gapNote: gap && c.unavailableNote ? c.unavailableNote[gap] || null : null, confidence: c.confidence }; }));
      rows.forEach((r) => { r.perUnit = r.monthly == null ? null : r.monthly / sz.resolutions; });
      return { size: sz, rows };
    });
    const economics = D.economics.map((t) => E.tierEconomics({ ...t, discount: Math.min(0.9, t.discount * s.econ.discount), annualChurn: t.annualChurn * s.econ.churn, cac: t.cac * s.econ.cac, costToServe: t.costToServe * s.econ.aiCost }));
    const scenTiers = D.scenarioTiers.map((t) => ({ ...t, costToServe: t.costToServe * s.econ.aiCost }));
    const scenarios = {
      Base: E.scenario(scenTiers, 36, { newAccounts: 1, churn: s.econ.churn, discount: s.econ.discount }),
      Conservative: E.scenario(scenTiers, 36, { newAccounts: 0.75, churn: s.econ.churn * 1.3, discount: s.econ.discount * 1.25 }),
      Aggressive: E.scenario(scenTiers, 36, { newAccounts: 1.25, churn: s.econ.churn * 0.8, discount: s.econ.discount * 0.85 })
    };
    const sentiment = E.aggregateSentiment(D.feedback);
    const features = E.bangForBuck(D.features);
    const messaging = E.messagingPack(D.company.product, D.valueDrivers, D.competitors, D.tiers);
    const totalValue = D.valueDrivers.reduce((a, d) => a + d.annualValue, 0);
    const impact = D.customerImpact;
    const atRisk = impact.filter((i) => i.change > 0.05).reduce((a, i) => a + i.arr, 0);
    const top = models[0], metric = metrics[0];
    const risks = [];
    economics.filter((e) => !e.healthy).forEach((e) => risks.push(`${e.name}: ${e.flags.join('; ')}`));
    sentiment.gaps.slice(0, 1).forEach((g) => risks.push(g));
    if (atRisk) risks.push(`${kmoney(atRisk)} of ARR sits in segments whose bill rises more than 5% on migration`);
    triangulation.filter((q) => q.status === 'conflict').forEach((q) => risks.push(`Source conflict on "${q.question}" still open`));
    return { diagnosis, models, metrics, triangulation, vw, prices, benchmark, economics, scenarios, sentiment, features, messaging, totalValue, impact, atRisk, top, metric, risks };
  }

  return { compute };
});
