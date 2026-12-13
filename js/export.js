/* Executive workbook export. Uses xlsx-js-style (SheetJS with cell styles). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Exporter = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NAVY = '101828', AMBER = 'FFF4D6', INPUT = 'EAF1FC', LINE = 'D0D5DD';
  const border = { bottom: { style: 'thin', color: { rgb: LINE } } };
  const S = {
    title: { font: { bold: true, sz: 16, color: { rgb: NAVY } } },
    sub: { font: { italic: true, sz: 10, color: { rgb: '555A63' } } },
    head: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: NAVY } }, alignment: { vertical: 'center', wrapText: true }, border },
    cell: { alignment: { vertical: 'top', wrapText: true }, border },
    label: { font: { bold: true }, alignment: { vertical: 'top', wrapText: true }, border },
    input: { fill: { fgColor: { rgb: INPUT } }, border, font: { color: { rgb: '1F5FBF' } } },
    lowConf: { fill: { fgColor: { rgb: AMBER } }, alignment: { vertical: 'top', wrapText: true }, border },
    decision: { font: { bold: true, sz: 12, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1F5FBF' } }, alignment: { wrapText: true, vertical: 'center' } }
  };
  const USD = '"$"#,##0', USD2 = '"$"#,##0.00', PCT = '0%', PCT1 = '0.0%';

  const SHEETS = [
    { name: 'Executive summary', audience: 'CEO, CFO, CRO' },
    { name: 'Recommendation', audience: 'Pricing committee' },
    { name: 'Packaging and price', audience: 'Product, sales, finance' },
    { name: 'Competitive benchmark', audience: 'PMM, sales leadership' },
    { name: 'Scenarios', audience: 'CFO, FP&A' },
    { name: 'Tier economics', audience: 'CFO, FP&A' },
    { name: 'Customer impact', audience: 'CRO, CS', modes: ['iterate', 'modelChange'] },
    { name: 'Value and messaging', audience: 'Marketing, sales' },
    { name: 'Feedback summary', audience: 'Pricing committee' },
    { name: 'Evidence log', audience: 'Anyone auditing' },
    { name: 'Decision log', audience: 'Pricing committee' }
  ];
  function sheetList(m) { return SHEETS.filter((s) => !s.modes || s.modes.includes(m.diagnosis.mode.id)); }

  // Build a sheet from rows of cells. A cell may be a value or { v, t, f, z, s }.
  function makeSheet(XLSX, rows, widths, opts = {}) {
    const ws = {};
    let maxC = 0;
    rows.forEach((row, r) => {
      (row || []).forEach((c, ci) => {
        if (c === undefined || c === null || c === '') return;
        const cell = typeof c === 'object' && !Array.isArray(c) ? { ...c } : { v: c };
        if (cell.t === undefined) cell.t = cell.f ? 'n' : typeof cell.v === 'number' ? 'n' : 's';
        if (cell.s === undefined) cell.s = S.cell;
        ws[XLSX.utils.encode_cell({ r, c: ci })] = cell;
        maxC = Math.max(maxC, ci);
      });
    });
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(rows.length - 1, 0), c: maxC } });
    ws['!cols'] = widths.map((w) => ({ wch: w }));
    if (opts.merges) ws['!merges'] = opts.merges;
    if (opts.freezeRow != null) ws['!views'] = [{ state: 'frozen', ySplit: opts.freezeRow, topLeftCell: 'A' + (opts.freezeRow + 1) }];
    return ws;
  }
  const H = (v) => ({ v, s: S.head });
  const n = (v, z) => ({ v: Number(v) || 0, t: 'n', z, s: S.cell });
  const L = (v) => ({ v, s: S.label });
  const title = (t, sub) => [[{ v: t, s: S.title }], [{ v: sub, s: S.sub }], []];

  function build(m, deps) {
    const XLSX = deps.XLSX, D = deps.DemoData, E = deps.Engine;
    const wb = XLSX.utils.book_new();
    const today = new Date().toISOString().slice(0, 10);
    const add = (name, ws) => XLSX.utils.book_append_sheet(wb, ws, name);
    const included = sheetList(m).map((s) => s.name);

    /* 1. Executive summary: one printed page */
    const base36 = m.scenarios.Base[35], base12 = m.scenarios.Base[11];
    const rows = [
      [{ v: `DECISION REQUESTED: Approve ${m.top.name.toLowerCase()} pricing on ${m.metric.name.toLowerCase()} for ${D.company.product}`, s: S.decision }],
      [{ v: `${D.company.name} · Pricing Lab export · ${today} · All figures annual USD unless noted`, s: S.sub }],
      [],
      [H('Item'), H('Recommendation'), H('Why')],
      [L('Pricing mode'), m.diagnosis.mode.name, m.diagnosis.reasons[0]],
      [L('Pricing model'), m.top.name, `Scores ${m.top.total}/100 vs ${m.models[1].name} at ${m.models[1].total}`],
      [L('Value metric'), m.metric.name, m.metric.evidence],
      ...m.prices.map((p, i) => [L(`${p.name} price`), { v: p.recommended, t: 'n', z: USD + '" / yr"', s: S.cell }, `${p.position} vs competitors; ${(p.priceToValue * 100).toFixed(1)}% of differentiated value; ${D.tiers[i].included.toLocaleString()} resolutions included`]),
      [L('ARR at month 12 (base)'), n(base12.arr, USD), 'New-customer revenue under proposed tiers'],
      [L('ARR at month 36 (base)'), n(base36.arr, USD), `Conservative $${(m.scenarios.Conservative[35].arr / 1e6).toFixed(1)}M · Aggressive $${(m.scenarios.Aggressive[35].arr / 1e6).toFixed(1)}M`],
      [L('Gross margin at month 36'), n(base36.grossMargin, PCT), 'After AI inference and support cost'],
      [L('ARR exposed in migration'), n(m.atRisk, USD), 'Existing segments whose bill rises more than 5%'],
      [],
      [H('Top risks'), H(''), H('')],
      ...m.risks.slice(0, 3).map((r, i) => [L(`${i + 1}`), { v: r, s: S.cell }, '']),
      [],
      [{ v: 'Sheets: ' + included.join(' · '), s: S.sub }]
    ];
    const risksStart = rows.findIndex((r) => r[0] && r[0].v === 'Top risks');
    add('Executive summary', makeSheet(XLSX, rows, [28, 30, 70], {
      merges: [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } }, ...m.risks.slice(0, 3).map((_, i) => ({ s: { r: risksStart + 1 + i, c: 1 }, e: { r: risksStart + 1 + i, c: 2 } }))]
    }));
    wb.Sheets['Executive summary']['!rows'] = [{ hpt: 30 }];
    wb.Sheets['Executive summary']['!margins'] = { left: 0.5, right: 0.5, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };

    /* 2. Recommendation and alternatives */
    add('Recommendation', makeSheet(XLSX, [
      ...title('Recommendation and alternatives', 'Scores 1 to 5 per criterion; total weighted to 100. Top three shown first.'),
      [H('Rank'), H('Model'), H('Total /100'), ...E.CRITERIA.map((c) => H(`${c.name} (${Math.round(c.weight * 100)}%)`)), H('Drivers')],
      ...m.models.map((r, i) => [n(i + 1), { v: r.name, s: i === 0 ? S.label : S.cell }, n(r.total), ...E.CRITERIA.map((c) => n(r.scores[c.id], '0.0')), r.reasons.join(' ') || '–']),
      [],
      [H('Value metric'), H('Score'), H('Value correlation'), H('Meterable'), H('Understandable'), H('Predictable'), H('Evidence')],
      ...m.metrics.map((v) => [v.name, n(v.score), n(v.valueCorrelation, '0.00'), n(v.meterability, '0.00'), n(v.understandability, '0.00'), n(v.predictability, '0.00'), v.evidence])
    ], [24, 30, 12, 16, 16, 16, 16, 16, 60], { freezeRow: 4 }));

    /* 3. Packaging and price points */
    add('Packaging and price', makeSheet(XLSX, [
      ...title('Packaging and price points', 'Annual USD per account. Recommended price sits inside the WTP range and above the cost floor.'),
      [H('Tier'), H('Recommended / yr'), H('Platform fee / mo'), H('Included resolutions / mo'), H('Overage / resolution'), H('Value target'), H('Cost floor'), H('Competitor low'), H('Competitor high'), H('WTP low'), H('WTP high'), H('Price to value'), H('Position'), H('Notes')],
      ...m.prices.map((p, i) => { const t = D.tiers[i]; return [L(p.name), n(p.recommended, USD), n(t.platformFee, USD), n(t.included, '#,##0'), n(t.overage, USD2), n(p.valueTarget, USD), n(p.costFloor, USD), n(p.competitorBand[0], USD), n(p.competitorBand[1], USD), n(p.wtp[0], USD), n(p.wtp[1], USD), n(p.priceToValue, PCT1), p.position, p.notes.join(' ') || '–']; }),
      [],
      [H('Feature'), ...D.tiers.map((t) => H(t.name)), H('Fence rationale')],
      ...D.packaging.features.map((f, i) => { const fence = D.packaging.fences.find((x) => x.feature === f); return [f, ...D.tiers.map((t) => { const v = D.packaging.matrix[t.name][i]; return v === true ? 'Yes' : v === false ? '–' : v; }), fence ? (fence.rationale || 'MISSING: add a rationale') : '']; })
    ], [26, 16, 14, 14, 14, 14, 14, 14, 14, 12, 12, 12, 12, 50], { freezeRow: 4 }));

    /* 4. Competitive benchmark */
    const bm = [...title('Competitive benchmark', 'Monthly cost for the same workload, normalized per automated resolution. Low-confidence rows shaded.'),
      [H('Vendor'), ...m.benchmark.flatMap((b) => [H(`${b.size.name} (${b.size.resolutions.toLocaleString()}/mo): monthly`), H(`${b.size.name}: per resolution`)]), H('Confidence')]];
    m.benchmark[0].rows.forEach((r, i) => {
      const low = r.confidence === 'Low';
      const st = (z) => ({ t: 'n', z, s: low ? S.lowConf : S.cell });
      bm.push([{ v: r.us ? 'Acme Assist (proposed)' : r.name, s: low ? S.lowConf : S.label }, ...m.benchmark.flatMap((b) => { const c = b.rows[i]; return c.gap ? [{ v: c.gap === 'Unknown' ? '??? Unknown' : c.gap, s: S.lowConf }, { v: c.gapNote || 'No public price', s: S.lowConf }] : [{ v: Math.round(c.monthly), ...st(USD) }, { v: c.perUnit, ...st(USD2) }]; }), { v: r.us ? 'Own pricing' : r.confidence, s: low ? S.lowConf : S.cell }]);
    });
    bm.push([], [H('Competitor'), H('Value metric'), H('Published pricing'), H('Source'), H('Captured'), H('Confidence')]);
    D.competitors.forEach((c) => bm.push([L(c.name), c.metric, c.tiers.map((t) => `${t.name}: ${t.price}`).join('; '), c.source, c.captured, { v: c.confidence, s: c.confidence === 'Low' ? S.lowConf : S.cell }]));
    add('Competitive benchmark', makeSheet(XLSX, bm, [26, 18, 18, 18, 18, 18, 18, 14], { freezeRow: 4 }));

    /* 5. Scenarios with live formulas */
    const st = D.scenarioTiers;
    const sc = [...title('Scenarios (live formulas)', 'Blue cells are inputs: change them and every month recalculates. Multipliers apply to all tiers.'),
      [H('Tier'), H('Annual list price'), H('Discount'), H('New accounts / mo'), H('Monthly churn'), H('Monthly expansion'), H('Annual cost to serve')]];
    st.forEach((t) => sc.push([L(t.name), { v: t.annualPrice, t: 'n', z: USD, s: S.input }, { v: t.discount, t: 'n', z: PCT, s: S.input }, { v: t.newPerMonth, t: 'n', z: '0.0', s: S.input }, { v: t.monthlyChurn, t: 'n', z: PCT1, s: S.input }, { v: t.monthlyExpansion, t: 'n', z: PCT1, s: S.input }, { v: Math.round(t.costToServe), t: 'n', z: USD, s: S.input }]));
    const inRow = (i) => 5 + i; // Excel row of tier i inputs (1-based): header on row 4
    sc.push([], [L('New-account multiplier'), { v: 1, t: 'n', z: '0.00', s: S.input }, L('Churn multiplier'), { v: 1, t: 'n', z: '0.00', s: S.input }, L('Discount multiplier'), { v: 1, t: 'n', z: '0.00', s: S.input }]);
    const multRow = 5 + st.length + 1;
    sc.push([]);
    const headRow = [H('Month')];
    st.forEach((t) => headRow.push(H(`${t.name} accounts`), H(`${t.name} ARR / account`)));
    headRow.push(H('Total ARR'), H('Gross margin'));
    sc.push(headRow);
    const firstMonthRow = sc.length + 1; // 1-based Excel row
    const col = (i) => XLSX.utils.encode_col(i);
    for (let mo = 1; mo <= 36; mo++) {
      const r = firstMonthRow + mo - 1;
      const row = [n(mo)];
      st.forEach((t, i) => {
        const aC = col(1 + i * 2), pC = col(2 + i * 2), ir = inRow(i);
        const accounts = mo === 1 ? `$D$${ir}*$B$${multRow}` : `${aC}${r - 1}*(1-$E$${ir}*$D$${multRow})+$D$${ir}*$B$${multRow}`;
        const perAcct = mo === 1 ? `$B$${ir}*(1-MIN(0.9,$C$${ir}*$F$${multRow}))*(1+$F$${ir})` : `${pC}${r - 1}*(1+$F$${ir})`;
        row.push({ f: accounts, t: 'n', z: '#,##0.0', s: S.cell }, { f: perAcct, t: 'n', z: USD, s: S.cell });
      });
      const arrTerms = st.map((_, i) => `${col(1 + i * 2)}${r}*${col(2 + i * 2)}${r}`).join('+');
      const gpTerms = st.map((_, i) => `${col(1 + i * 2)}${r}*(${col(2 + i * 2)}${r}-$G$${inRow(i)})`).join('+');
      const arrCol = col(1 + st.length * 2);
      row.push({ f: arrTerms, t: 'n', z: USD, s: S.label }, { f: `IF(${arrCol}${r}=0,0,(${gpTerms})/${arrCol}${r})`, t: 'n', z: PCT, s: S.cell });
      sc.push(row);
    }
    sc.push([], [L('Scenario comparison (from the app at export time)')], [H('Month'), H('Conservative ARR'), H('Base ARR'), H('Aggressive ARR')]);
    [12, 24, 36].forEach((mo) => sc.push([n(mo), n(m.scenarios.Conservative[mo - 1].arr, USD), n(m.scenarios.Base[mo - 1].arr, USD), n(m.scenarios.Aggressive[mo - 1].arr, USD)]));
    add('Scenarios', makeSheet(XLSX, sc, [24, 16, 16, 16, 16, 16, 18, 16, 16, 16], { freezeRow: firstMonthRow - 1 }));

    /* 6. Tier economics */
    add('Tier economics', makeSheet(XLSX, [
      ...title('Unit economics by tier', 'Thresholds: CAC payback under 18 months, LTV to CAC above 3, gross margin above 60%.'),
      [H('Tier'), H('Net revenue / acct / yr'), H('Gross profit'), H('Gross margin'), H('CAC'), H('CAC payback (months)'), H('LTV'), H('LTV : CAC'), H('Status'), H('Flags'), H('Suggested fixes')],
      ...m.economics.map((t) => [L(t.name), n(t.revenue, USD), n(t.grossProfit, USD), n(t.grossMargin, PCT), n(t.cac, USD), n(t.payback, '0.0'), n(t.ltv, USD), n(t.ltvCac, '0.0'), { v: t.healthy ? 'Healthy' : 'Needs attention', s: t.healthy ? S.cell : S.lowConf }, t.flags.join('; ') || '–', t.fixes.join(' ') || '–'])
    ], [16, 16, 14, 12, 12, 14, 14, 10, 16, 40, 50], { freezeRow: 4 }));

    /* 7. Customer impact (iterations and model changes only) */
    if (included.includes('Customer impact')) {
      add('Customer impact', makeSheet(XLSX, [
        ...title('Customer impact of migration', `ARR exposed (bill up more than 5%): $${Math.round(m.atRisk).toLocaleString()}`),
        [H('Segment'), H('Accounts'), H('Current ARR'), H('Bill change'), H('ARR change'), H('Plan')],
        ...m.impact.map((i, k) => [L(i.segment), n(i.accounts, '#,##0'), n(i.arr, USD), n(i.change, '+0%;-0%'), { f: `C${5 + k}*D${5 + k}`, t: 'n', z: USD, s: S.cell }, i.note])
      ], [28, 12, 16, 12, 16, 70], { freezeRow: 4 }));
    }

    /* 8. Value and messaging */
    const vm = [...title('Value and messaging', m.messaging.headline),
      [H('Value driver'), H('Category'), H('Persona'), H('Annual value'), H('Formula'), H('Claim'), ...D.competitors.map((c) => H(`vs ${c.name}`))],
      ...D.valueDrivers.map((d) => [L(d.name), d.category, d.persona, n(d.annualValue, USD), d.formula, d.claim, ...D.competitors.map((c) => d.uniqueVs[c.name])]),
      [L('Differentiated value'), '', '', n(m.totalValue, USD), '', '', ...D.competitors.map((c) => n(E.differentiatedValue(D.valueDrivers, c.name), USD))],
      [],
      [H('Tier'), H('Pricing-page line'), H('Proof')],
      ...m.messaging.pageCopy.map((p) => [L(p.tier), p.line, p.proof]),
      [],
      [H('Objection'), H('Response')],
      ...m.messaging.objections.map((o) => [L(o.objection), o.response])];
    add('Value and messaging', makeSheet(XLSX, vm, [26, 40, 30, 14, 34, 50, 14, 14, 14]));

    /* 9. Feedback summary */
    const fb = [...title('Feedback and sentiment', 'Scores from -1 (negative) to +1 (positive). Samples under 5 are flagged.'),
      [H('Audience'), H('Mentions'), H('Avg sentiment'), H('Positive'), H('Negative'), H('Sample')],
      ...m.sentiment.audiences.map((a) => [L(a.audience), n(a.n), n(a.avg, '+0.00;-0.00'), n(a.positive), n(a.negative), { v: a.smallSample ? 'Small' : 'OK', s: a.smallSample ? S.lowConf : S.cell }]),
      [],
      [H('Theme'), H('Mentions'), H('Avg sentiment'), H('Representative quote'), H('Source')],
      ...m.sentiment.byTopic.map((t) => [L(t.topic), n(t.n), n(t.avg, '+0.00;-0.00'), `"${t.quote}"`, t.quoteSource]),
      [],
      [H('Audience gaps')],
      ...m.sentiment.gaps.map((g) => [g])];
    add('Feedback summary', makeSheet(XLSX, fb, [26, 12, 14, 60, 34, 10]));

    /* 10. Evidence log */
    const ev = [...title('Evidence log', 'Every input behind the recommendation, with source, date and confidence. Amber = low confidence or unresolved.'),
      [H('Input'), H('Value'), H('Source'), H('Date'), H('Confidence'), H('Status')]];
    m.triangulation.forEach((q) => ev.push([L(q.question), q.status === 'range' ? q.support.map((s) => s.value).join('; ') : q.answer, q.support.map((s) => s.doc).join('; '), '', q.status === 'confirmed' ? 'High' : 'Medium', { v: q.status + (q.conflicts.length ? `: ${q.conflicts.map((c) => `${c.doc} says "${c.value}"`).join('; ')}` : ''), s: q.status === 'conflict' ? S.lowConf : S.cell }]));
    D.documents.forEach((d) => d.extracted.forEach((x) => ev.push([d.type, x, d.title, d.date, 'Medium', 'Extracted'])));
    D.competitors.forEach((c) => ev.push([{ v: 'Competitor price', s: c.confidence === 'Low' ? S.lowConf : S.cell }, c.tiers.map((t) => t.price).join('; '), `${c.name}: ${c.source}`, c.captured, { v: c.confidence, s: c.confidence === 'Low' ? S.lowConf : S.cell }, 'Benchmark']));
    D.tiers.forEach((t) => ev.push(['WTP study', `Van Westendorp range $${Math.round(m.vw[t.name].pmc).toLocaleString()} to $${Math.round(m.vw[t.name].pme).toLocaleString()}`, `${t.name} survey, n=${m.vw[t.name].n}`, '', m.vw[t.name].n >= 50 ? 'High' : 'Medium', 'Survey']));
    D.hypotheses.forEach((h) => ev.push(['Hypothesis', h.text, h.evidence, '', { v: h.confidence, s: h.confidence === 'Low' ? S.lowConf : S.cell }, h.status]));
    add('Evidence log', makeSheet(XLSX, ev, [26, 60, 44, 12, 12, 50], { freezeRow: 4 }));

    /* 11. Decision log and rollout */
    add('Decision log', makeSheet(XLSX, [
      ...title('Decision log and rollout', 'Owner, approvers and the alternatives considered.'),
      [H('Date'), H('Decision'), H('Owner'), H('Approvers'), H('Alternatives rejected')],
      ...D.decisionLog.map((d) => [d.date, d.decision, d.owner, d.approvers, d.alternatives]),
      [today, `Pending: approve ${m.top.name} at ${m.prices.map((p) => `${p.name} $${p.recommended.toLocaleString()}`).join(', ')}`, 'Director, PMM', 'Pricing committee', `${m.models[1].name} (score ${m.models[1].total}); ${m.models[2].name} (score ${m.models[2].total})`],
      [],
      [H('Rollout milestone'), H('Owner'), H('Gate')],
      ['Sales enablement and objection library live', 'PMM', 'Before any customer communication'],
      ['New pricing on website for new customers', 'PMM, Web', 'Committee approval'],
      ['Existing customers notified (90 days ahead)', 'CS', 'Grandfathering plan approved'],
      ['Migration at renewal; price protection for year one in AI-heavy segment', 'CS, Finance', 'Billing support for allowances and caps'],
      ['30/60/90-day review: discount depth, price-related losses, churn', 'PMM, RevOps', 'Dashboard in place']
    ], [14, 60, 18, 22, 60]));

    return wb;
  }

  function download(m) {
    const XLSX = window.XLSX;
    if (!XLSX) { alert('The spreadsheet library did not load. Check your connection and try again.'); return; }
    const wb = build(m, { XLSX, DemoData: window.DemoData, Engine: window.Engine });
    XLSX.writeFile(wb, `Pricing-Lab-${window.DemoData.company.name.replace(/\s+/g, '-')}-executive.xlsx`);
  }

  return { SHEETS, sheetList, build, download };
});
