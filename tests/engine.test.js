// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const D = require('../js/data.js');

test('stage diagnosis picks the right mode', () => {
  assert.equal(E.diagnoseStage({ hasPayingCustomers: false }).mode.id, 'first');
  assert.equal(E.diagnoseStage({ hasPayingCustomers: true, newProduct: true }).mode.id, 'addon');
  assert.equal(E.diagnoseStage({ hasPayingCustomers: true, metricFits: false }).mode.id, 'modelChange');
  assert.equal(E.diagnoseStage({ hasPayingCustomers: true, metricFits: true, goal: 'raise' }).mode.id, 'iterate');
});

test('high variable cost pushes usage-linked models above flat and seat', () => {
  const r = E.scoreModels({ variableCost: 0.9, valuePerUser: 0.2, usageVariance: 0.7 });
  const rank = (id) => r.findIndex((m) => m.id === id);
  assert.ok(rank('hybrid') < rank('seat'));
  assert.ok(rank('hybrid') < rank('flat'));
  r.forEach((m) => assert.ok(m.total > 0 && m.total <= 100));
});

test('Van Westendorp finds ordered price points', () => {
  const vw = E.vanWestendorp(D.wtpResponses.Pro);
  assert.ok(vw.pmc < vw.opp || vw.pmc <= vw.ipp, JSON.stringify(vw));
  assert.ok(vw.opp <= vw.pme && vw.ipp <= vw.pme, JSON.stringify(vw));
});

test('price point respects cost floor', () => {
  const p = E.setPricePoint({ name: 'T', differentiatedValue: 1000, valueShare: 0.1, annualCostToServe: 500, targetMargin: 0.75, competitorBand: [100, 200], wtp: [50, 3000] });
  assert.ok(p.recommended >= 2000);
  assert.ok(p.notes.length > 0);
});

test('tier economics flags slow payback', () => {
  const e = E.tierEconomics({ name: 'x', annualPrice: 6000, discount: 0, costToServe: 1200, cac: 12000, annualChurn: 0.2, annualExpansion: 0 });
  assert.equal(e.payback, 30);
  assert.equal(e.healthy, false);
});

test('bang for buck groups every feature', () => {
  const r = E.bangForBuck(D.features);
  assert.equal(r.length, D.features.length);
  r.forEach((f) => assert.ok(['Build or promote now', 'Strategic bet', 'Quick extra', 'Deprioritize'].includes(f.group)));
  r.filter((f) => f.status === 'built').forEach((f) => assert.ok(f.packaging));
});

test('sentiment handles negation', () => {
  assert.equal(E.scoreSentiment('Honestly this is not worth it and way too expensive').label, 'Negative');
  assert.equal(E.scoreSentiment('Great value, the ROI is easy to justify').label, 'Positive');
});

test('triangulation flags conflicts', () => {
  const t = E.triangulate(D.documents);
  assert.ok(t.some((q) => q.status === 'conflict'));
});

test('scenario grows ARR', () => {
  const s = E.scenario(D.scenarioTiers, 36);
  assert.equal(s.length, 36);
  assert.ok(s[35].arr > s[0].arr);
});
