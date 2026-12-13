/* Pricing Lab UI. Renders each workflow tab from one computed model of the workspace. */
(function () {
  'use strict';
  const E = window.Engine, D = window.DemoData, C = window.Charts;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n, d = 0) => (n == null || !isFinite(n) ? '–' : '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const kmoney = (n) => (Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : Math.abs(n) >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n));
  const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';

  /* ---------- State ---------- */
  const DEFAULT = {
    tab: 'diagnose',
    intake: { ...D.intake },
    profile: { ...D.modelProfile },
    econ: { discount: 1, churn: 1, cac: 1, aiCost: 1 },
    vwTier: 'Pro',
    feedbackAudience: 'All',
    pp: { billing: 'annual', compare: true, brand: '#2e6be6' }
  };
  let state = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem('pricing-lab-state')); if (s && s.intake) return { ...JSON.parse(JSON.stringify(DEFAULT)), ...s, pp: { ...DEFAULT.pp, ...(s.pp || {}) } }; } catch (e) { /* storage unavailable */ }
    return JSON.parse(JSON.stringify(DEFAULT));
  }
  function save() { try { localStorage.setItem('pricing-lab-state', JSON.stringify(state)); } catch (e) { /* ignore */ } }

  const compute = (st = state) => window.Model.compute(st, E, D);

  /* ---------- Navigation ---------- */
  const ICONS = {
    diagnose: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3h5v5',
    documents: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Zm0 0v5h5M9 13h6M9 17h6',
    competitors: 'M5 4h5v5H5zM14 15h5v5h-5zM10 6.5h3a2 2 0 0 1 2 2V15M14 17.5h-3a2 2 0 0 1-2-2V9',
    model: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    wtp: 'M12 3v18M16.5 7.5c-.6-1.4-2.3-2.5-4.5-2.5-2.5 0-4.5 1.3-4.5 3.3 0 4.7 9 2.6 9 7.4 0 2-2 3.3-4.5 3.3-2.4 0-4.2-1.2-4.8-2.8',
    packaging: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01',
    economics: 'M3 17l6-6 4 4 8-8M15 7h6v6',
    discovery: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.4-4.4',
    feedback: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
    messaging: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z',
    export: 'M12 4v11m0 0-4-4m4 4 4-4M4 20h16',
    pricingpage: 'M3 5h18v14H3zM3 9h18M8 13h3M13 13h3M8 16h3M13 16h3',
    github: 'M9 19c-4 1.3-4-2-6-2.5m12 5v-3.5a3 3 0 0 0-.9-2.4c3-.3 6-1.5 6-6.6a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.1-.3-3.6 1.4a12.4 12.4 0 0 0-6.5 0C6 .8 4.9 1.1 4.9 1.1a4.8 4.8 0 0 0-.1 3.6 5.2 5.2 0 0 0-1.4 3.6c0 5.1 3 6.3 6 6.6a3 3 0 0 0-.9 2.4V22'
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
  const NAV = [
    { group: 'Start', items: [{ id: 'diagnose', name: 'Diagnose', hint: 'start here' }, { id: 'documents', name: 'Documents', hint: 'triangulate' }, { id: 'competitors', name: 'Competitors', hint: 'benchmark' }] },
    { group: 'Decide', items: [{ id: 'model', name: 'Model', hint: 'recommend' }, { id: 'wtp', name: 'Willingness to pay', hint: 'survey' }, { id: 'packaging', name: 'Packaging', hint: 'tiers' }, { id: 'economics', name: 'Economics', hint: 'payback' }] },
    { group: 'Research', items: [{ id: 'discovery', name: 'Discovery', hint: 'bang for buck' }, { id: 'feedback', name: 'Feedback', hint: 'sentiment' }] },
    { group: 'Ship', items: [{ id: 'messaging', name: 'Messaging', hint: 'value' }, { id: 'pricingpage', name: 'Pricing page', hint: 'mockup' }, { id: 'export', name: 'Export', hint: '.xlsx' }] }
  ];
  const TIER_VARS = ['a', 'b', 'c'];
  const vc = (i) => `--vc:var(--${TIER_VARS[i % 3]});--vsoft:var(--${TIER_VARS[i % 3]}-soft)`;
  const brandMark = `<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--ink)"/><rect x="7" y="19" width="5" height="6" rx="1" fill="var(--a)"/><rect x="13.5" y="14" width="5" height="11" rx="1" fill="var(--b)"/><rect x="20" y="8" width="5" height="17" rx="1" fill="var(--c)"/></svg>`;
  function renderSidebar(m) {
    $('#sidebar').innerHTML = `<div class="brand">${brandMark}<span class="brand-name">Pricing Lab</span></div>
      <nav class="nav" aria-label="Main">${NAV.map((g) => `<div class="nav-group-label">${g.group}</div>` + g.items.map((it) => `<button data-tab="${it.id}" ${state.tab === it.id ? 'aria-current="page"' : ''}>${icon(it.id)}${it.name}<span class="verb-hint">${it.hint}</span></button>`).join('')).join('')}</nav>
      <div class="side-card"><h4>Workspace</h4><div class="big">${esc(D.company.name)} · ${esc(D.company.product)}</div><div class="sub">${m.diagnosis.mode.name}</div></div>
      <div class="side-card"><h4>Recommendation</h4><div class="big">${esc(m.top.name)}</div><div class="sub">Priced on ${esc(m.metric.name.toLowerCase())}</div></div>
      <div class="sidebar-foot"><span class="mode-pill demo">Demo data</span><a class="btn small ghost" href="https://github.com/jamesallgood99/pricing-lab" target="_blank" rel="noreferrer">${icon('github')}Source and method</a></div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { state.tab = b.dataset.tab; save(); render(); $('#main').focus(); window.scrollTo(0, 0); }
  });

  /* ---------- Pages ---------- */
  const exportBtn = `<button class="btn primary" data-download>${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M4 20h16"/></svg>'}Export .xlsx</button>`;
  const head = (title, lead, right = '') => `<div class="page-head"><div><h1>${title}</h1><p class="lead">${lead}</p></div><div class="actions">${right}${exportBtn}</div></div>`;
  const statusPill = (s) => ({ confirmed: '<span class="pill good">✓ Confirmed</span>', conflict: '<span class="pill bad">! Conflict</span>', 'single source': '<span class="pill warn">Single source</span>', range: '<span class="pill info">Range</span>', missing: '<span class="pill">Missing</span>' }[s]);

  // Score tint from the GTM Simulator segment matrix: pale slate when low, deep ink-blue when high.
  const tint = (score, lo = 1, hi = 5) => {
    const t = Math.max(0, Math.min(1, (score - lo) / (hi - lo)));
    const a = [236, 239, 243], b = [31, 74, 168];
    return `background:rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')});color:${t > 0.52 ? '#fff' : '#17233a'}`;
  };
  const pages = {};

  pages.diagnose = (m) => {
    const i = state.intake;
    const sel = (key, opts) => `<select data-intake="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(i[key]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    const chk = (key, label) => `<label class="toggle"><input type="checkbox" data-intake="${key}" ${i[key] ? 'checked' : ''}> ${label}</label>`;
    return head('Diagnose the pricing stage', 'Answer a few questions and the tool decides whether this is brand-new pricing or an iteration, which sets the steps, inputs and defaults for everything after it.') +
      `<div class="grid g2">
        <div class="card"><h2>Intake</h2><p class="card-sub">${esc(D.company.description)}</p>
          <div class="grid" style="gap:10px;margin-bottom:14px">
            ${chk('hasPayingCustomers', 'We have paying customers')}
            ${chk('newProduct', 'This prices a new product or add-on')}
            ${chk('metricFits', 'Our current value metric still tracks customer value')}
            ${chk('aiHeavy', 'AI features carry meaningful compute cost')}
          </div>
          <div class="form-grid">
            <label class="field">Primary goal ${sel('goal', [['launch', 'Launch pricing'], ['raise', 'Raise prices'], ['repackage', 'Repackage tiers'], ['discount', 'Clean up discounting'], ['newMetric', 'Change the value metric']])}</label>
            <label class="field">Company stage ${sel('companyStage', [['preseed', 'Pre-seed'], ['seed', 'Seed'], ['seriesA', 'Series A'], ['seriesB', 'Series B'], ['growth', 'Series C+'], ['public', 'Public']])}</label>
            <label class="field">Sales motion ${sel('motion', [['plg', 'Product-led'], ['sales', 'Sales-led'], ['hybrid', 'Hybrid']])}</label>
            <label class="field">Product stage ${sel('productStage', [['prelaunch', 'Pre-launch / beta'], ['growth', 'Growth'], ['mature', 'Mature']])}</label>
          </div>
        </div>
        <div>
          <div class="card hero" style="margin-bottom:16px"><div class="kicker">Pricing mode</div><div class="mode">${m.diagnosis.mode.name}</div>
            <ul class="bullets">${m.diagnosis.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
          <div class="card"><h2>What this workspace emphasizes</h2><p class="card-sub">Steps the workflow weights for this mode.</p>
            <ol style="margin:0;padding-left:20px">${m.diagnosis.emphasis.map((s) => `<li>${s}</li>`).join('')}</ol></div>
          <div class="card"><h3>Today</h3><p class="muted" style="margin:0">${esc(D.company.currentPricing)}<br>${esc(D.company.goal)}</p></div>
        </div>
      </div>`;
  };

  pages.documents = (m) => head('Documents and triangulation', 'Source documents are parsed into structured inputs, then cross-checked on four questions. Agreement becomes evidence; disagreement goes to a resolve-before-scoring queue.') +
    `<div class="card"><h2>Triangulation</h2><p class="card-sub">${m.triangulation.filter((q) => q.status === 'conflict').length} conflicts to resolve before model scoring is final.</p>
      <div class="table-wrap"><table><thead><tr><th>Question</th><th>Status</th><th>Best-supported answer</th><th>Supported by</th><th>Conflicting sources</th></tr></thead><tbody>
      ${m.triangulation.map((q) => `<tr><td><b>${q.question}</b></td><td>${statusPill(q.status)}</td><td>${q.status === 'range' ? q.support.map((s) => esc(s.value)).join('<br>') : esc(q.answer)}</td><td class="small">${q.support.map((s) => esc(s.doc)).join('<br>')}</td><td class="small">${q.conflicts.map((c) => `${esc(c.doc)}: <i>${esc(c.value)}</i>`).join('<br>') || '–'}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="grid g3">${D.documents.map((d) => `<div class="card"><div class="kicker">${d.type} · ${d.date}</div><h3>${esc(d.title)}</h3><ul class="bullets small">${d.extracted.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="card"><h2>Try the extractor</h2><p class="card-sub">Paste a pricing page, PRD or persona doc. The demo uses simple pattern matching; the full product uses an LLM with source-linked extraction.</p>
      <textarea id="paste" placeholder="Example:&#10;Growth plan: $49 per seat per month&#10;- Shared inbox&#10;- AI summaries&#10;Buyer: VP of Customer Support"></textarea>
      <div style="margin-top:10px"><button class="btn primary" id="extract">Extract</button></div><div id="extract-out" style="margin-top:12px"></div></div>`;

  pages.competitors = (m) => head('Competitive pricing', 'Competitor prices normalized to cost per automated resolution at three customer sizes, each with its source, capture date and confidence.') +
    `<div class="grid g3">${D.competitors.map((c) => `<div class="card"><div class="kicker">${c.metric}</div><h3>${c.name}</h3>
      <p class="small" style="margin:0 0 8px">${c.tiers.map((t) => `<b>${t.name}:</b> ${esc(t.price)}`).join('<br>')}</p>
      <span class="pill ${c.confidence === 'High' ? 'good' : c.confidence === 'Medium' ? 'warn' : 'bad'}">${c.confidence} confidence</span>
      <p class="small muted" style="margin:8px 0 0">${c.source} · captured ${c.captured}</p></div>`).join('')}</div>
    <div class="card"><h2>Normalized monthly cost</h2><p class="card-sub">Same workload for every vendor. "??? Unknown" means no public price and nothing seen in deals yet; N/A means the vendor does not sell at that size. Lower cost per resolution is not automatically better; see the differentiation map in Value messaging.</p>
    <div class="table-wrap"><table><thead><tr><th>Vendor</th>${m.benchmark.map((b) => `<th class="num">${b.size.name} · ${b.size.resolutions.toLocaleString()}/mo</th>`).join('')}</tr></thead><tbody>
    ${m.benchmark[0].rows.map((r, i) => `<tr${r.us ? ' style="background:var(--a-soft)"' : ''}><td><b>${esc(r.us ? 'Acme Assist' : r.name)}</b>${r.confidence === 'Low' ? ' <span class="pill bad">estimate</span>' : ''}</td>${m.benchmark.map((b) => { const c = b.rows[i]; return c.gap ? `<td class="num"><span class="pill ${c.gap === 'N/A' ? '' : 'warn'}">${c.gap === 'Unknown' ? '??? Unknown' : c.gap}</span><br><span class="small muted">${esc(c.gapNote || 'No public price; nothing seen in deals')}</span></td>` : `<td class="num">${money(c.monthly)}<br><span class="small muted">${money(c.perUnit, 2)} / resolution${c.us ? ' · ' + c.name.match(/\((.*)\)/)[1] : ''}</span></td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></div>`;

  pages.model = (m) => {
    const p = state.profile;
    const slider = (k, l) => `<div class="slider-row"><span>${l}</span><input type="range" min="0" max="1" step="0.05" value="${p[k]}" data-profile="${k}"><output>${Math.round(p[k] * 100)}</output></div>`;
    return head('Pricing model and value metric', 'Every major model is scored against this product\'s profile. Move the sliders to see how the recommendation shifts.') +
      `<div class="grid g2"><div class="card"><h2>Product profile</h2><p class="card-sub">Set from triangulated docs; adjust if you disagree.</p>
        ${slider('variableCost', 'Variable cost to serve')}${slider('usageVariance', 'Usage variance across customers')}${slider('outcomeMeasurable', 'Outcome is measurable')}${slider('valuePerUser', 'Value grows with users')}${slider('buyerWantsPredictability', 'Buyer wants predictable bills')}</div>
        <div class="card hero" style="--vc:var(--b)"><div class="kicker">Recommended model</div><div class="mode">${m.top.name}</div><p style="margin:0 0 6px">Score ${m.top.total} / 100, ahead of ${m.models[1].name} (${m.models[1].total}).</p>
          <div class="kicker" style="margin-top:12px">Value metric</div><div class="mode" style="font-size:17px">${m.metric.name}</div><p class="small" style="margin:0">${esc(m.metric.evidence)}</p></div></div>
      <div class="card"><h2>Model scorecard</h2><p class="card-sub">Weights: ${E.CRITERIA.map((c) => `${c.name} ${pct(c.weight)}`).join(' · ')}. Scores 1 to 5.</p><div class="table-wrap"><table><thead><tr><th>Model</th><th class="num">Total</th><th></th>${E.CRITERIA.map((c) => `<th style="text-align:center">${c.name}</th>`).join('')}<th>Why it moved</th></tr></thead><tbody>
      ${m.models.map((r, i) => `<tr><td><b>${r.name}</b>${i === 0 ? ' <span class="pill good">Top</span>' : ''}</td><td class="num"><b>${r.total}</b></td><td style="width:110px"><div class="bar"><span style="width:${r.total}%"></span></div></td>${E.CRITERIA.map((c) => `<td class="mtd"><div class="mcell" style="${tint(r.scores[c.id])}">${r.scores[c.id].toFixed(1)}</div></td>`).join('')}<td class="small">${r.reasons.map(esc).join(' ') || '–'}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="card"><h2>Value-metric scorecard</h2><div class="table-wrap"><table><thead><tr><th>Candidate unit</th><th class="num">Score</th><th class="num">Value correlation</th><th class="num">Meterable</th><th class="num">Understandable</th><th class="num">Predictable</th><th>Evidence</th></tr></thead><tbody>
      ${m.metrics.map((v) => `<tr><td><b>${v.name}</b></td><td class="num"><b>${v.score}</b></td><td class="num">${v.valueCorrelation}</td><td class="num">${v.meterability}</td><td class="num">${v.understandability}</td><td class="num">${v.predictability}</td><td class="small">${esc(v.evidence)}</td></tr>`).join('')}</tbody></table></div></div>`;
  };

  pages.wtp = (m) => {
    const v = m.vw[state.vwTier];
    return head('Willingness to pay', 'Van Westendorp price sensitivity by tier. Prices are annual, per account.', `<div class="tabs" role="tablist">${D.tiers.map((t) => `<button role="tab" data-vw="${t.name}" aria-selected="${state.vwTier === t.name}">${t.name}</button>`).join('')}</div>`) +
      `<div class="grid g4">
        <div class="stat"><div class="label">Point of marginal cheapness</div><div class="value">${money(v.pmc)}</div><div class="note">Floor of the acceptable range</div></div>
        <div class="stat"><div class="label">Optimal price point</div><div class="value">${money(v.opp)}</div><div class="note">Fewest reject as too cheap or too expensive</div></div>
        <div class="stat"><div class="label">Indifference price point</div><div class="value">${money(v.ipp)}</div><div class="note">Equal share call it cheap and expensive</div></div>
        <div class="stat"><div class="label">Point of marginal expensiveness</div><div class="value">${money(v.pme)}</div><div class="note">Ceiling of the acceptable range</div></div></div>
      <div class="card"><h2>${state.vwTier}: price sensitivity curves</h2><p class="card-sub">n = ${v.n} ICP respondents. Hover for the share of respondents at each price.</p><div id="vw-chart"></div></div>
      <div class="card"><h3>Survey template</h3><ol class="small" style="margin:0;padding-left:18px"><li>At what price would ${D.company.product} be so cheap you would doubt its quality?</li><li>At what price would it be a bargain?</li><li>At what price would it start to feel expensive, but you would still consider it?</li><li>At what price would it be too expensive to consider?</li></ol><p class="small muted" style="margin:8px 0 0">Recommended sample: 50 to 150 respondents per segment. Gabor-Granger and value-anchored variants are available in the full product.</p></div>`;
  };

  pages.packaging = (m) => {
    const lo = 0, scaleFor = (p) => { const hi = Math.max(p.wtp[1], p.competitorBand[1], p.valueTarget, p.costFloor) * 1.1; return (x) => ((x - lo) / (hi - lo)) * 100; };
    return head('Packaging and price points', 'Each tier shows the value-based target, cost floor, competitor band and willingness-to-pay range on one scale, with the recommended price.') +
      `<div class="grid g3">${m.prices.map((p, i) => { const t = D.tiers[i], S = scaleFor(p); return `<div class="card variant-card" style="${vc(i)}">
        <div class="kicker">${p.name} · ${p.position}</div><h2>${money(p.recommended)}<span class="small muted" style="font-weight:400"> / year recommended</span></h2>
        <p class="small muted" style="margin:2px 0 6px">Listed as ${money(t.platformFee)}/mo platform fee, ${t.included.toLocaleString()} resolutions included, then ${money(t.overage, 2)} each.</p>
        <div class="scale" aria-label="Price scale for ${p.name}">
          <div class="track"></div>
          <div class="band wtp" style="left:${S(p.wtp[0])}%;width:${S(p.wtp[1]) - S(p.wtp[0])}%" title="WTP range"></div>
          <div class="band comp" style="left:${S(p.competitorBand[0])}%;width:${S(p.competitorBand[1]) - S(p.competitorBand[0])}%" title="Competitor band"></div>
          <div class="mark floor" style="left:${S(p.costFloor)}%" title="Cost floor"></div>
          <div class="mark value" style="left:${S(p.valueTarget)}%" title="Value target"></div>
          <div class="mark rec" style="left:${S(p.recommended)}%"></div>
          <div class="rec-label" style="left:${S(p.recommended)}%">${kmoney(p.recommended)}</div>
        </div>
        <table class="small" style="margin-top:14px"><tbody>
          <tr><td>Value target (${pct(t.valueShare)} of ${kmoney(t.differentiatedValue)})</td><td class="num">${money(p.valueTarget)}</td></tr>
          <tr><td>Cost floor (${pct(t.targetMargin)} margin)</td><td class="num">${money(p.costFloor)}</td></tr>
          <tr><td>Competitor band</td><td class="num">${kmoney(p.competitorBand[0])} to ${kmoney(p.competitorBand[1])}</td></tr>
          <tr><td>WTP range</td><td class="num">${kmoney(p.wtp[0])} to ${kmoney(p.wtp[1])}</td></tr>
          <tr><td>Price to value</td><td class="num">${pct(p.priceToValue, 1)}</td></tr></tbody></table>
        ${p.notes.map((n) => `<p class="flag">! ${esc(n)}</p>`).join('')}</div>`; }).join('')}</div>
      <div class="legend" style="margin:-4px 0 18px"><span><i style="background:var(--a-soft);box-shadow:inset 0 0 0 1px var(--a);height:8px"></i>WTP range</span><span><i style="background:var(--d-soft);box-shadow:inset 0 0 0 1px var(--d);height:8px"></i>Competitor band</span><span><i style="background:var(--hi)"></i>Cost floor</span><span><i style="background:var(--b)"></i>Value target</span><span><i style="background:var(--ink)"></i>Recommended</span></div>
      <div class="card"><h2>Feature-to-tier matrix</h2><div class="table-wrap"><table><thead><tr><th>Feature</th>${D.tiers.map((t) => `<th>${t.name}</th>`).join('')}<th>Fence rationale</th></tr></thead><tbody>
      ${D.packaging.features.map((f, i) => { const fence = D.packaging.fences.find((x) => x.feature === f); return `<tr><td>${f}</td>${D.tiers.map((t) => { const v = D.packaging.matrix[t.name][i]; return `<td>${v === true ? '<span class="check">✓</span>' : v === false ? '<span class="cross">–</span>' : v}</td>`; }).join('')}<td class="small">${fence ? (fence.rationale ? esc(fence.rationale) : '<span class="flag">! No rationale: why is this fenced?</span>') : ''}</td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  };

  pages.economics = (m) => {
    const e = state.econ;
    const sl = (k, l) => `<div class="slider-row"><span>${l}</span><input type="range" min="0.5" max="1.5" step="0.05" value="${e[k]}" data-econ="${k}"><output>${Math.round(e[k] * 100)}%</output></div>`;
    const last = (k) => m.scenarios[k][35];
    return head('Unit economics by tier', 'Whether each tier makes money once the cost to acquire and serve its customers is counted. Thresholds: CAC payback under 18 months, LTV to CAC above 3, gross margin above 60%.') +
      `<div class="grid g2"><div class="card"><h2>Sensitivity</h2><p class="card-sub">Multipliers on the base assumptions; 100% is the plan.</p>${sl('discount', 'Discount depth')}${sl('churn', 'Churn')}${sl('cac', 'Customer acquisition cost')}${sl('aiCost', 'AI inference cost')}</div>
      <div class="grid g3" style="align-content:start">${['Conservative', 'Base', 'Aggressive'].map((k) => `<div class="stat"><div class="label">${k}: month-36 ARR</div><div class="value">${kmoney(last(k).arr)}</div><div class="note">Gross margin ${pct(last(k).grossMargin)}</div></div>`).join('')}</div></div>
      <div class="card"><h2>Tier economics</h2><div class="table-wrap"><table><thead><tr><th>Tier</th><th class="num">Net revenue / acct / yr</th><th class="num">Gross margin</th><th class="num">CAC</th><th class="num">CAC payback (mo)</th><th class="num">LTV</th><th class="num">LTV : CAC</th><th>Status</th><th>Suggested fix</th></tr></thead><tbody>
      ${m.economics.map((t) => `<tr><td><b>${t.name}</b></td><td class="num">${money(t.revenue)}</td><td class="num">${pct(t.grossMargin)}</td><td class="num">${money(t.cac)}</td><td class="num">${t.payback}</td><td class="num">${money(t.ltv)}</td><td class="num">${t.ltvCac}</td><td>${t.healthy ? '<span class="pill good">✓ Healthy</span>' : `<span class="pill bad">! ${t.flags.length} flag${t.flags.length > 1 ? 's' : ''}</span><div class="flag">${t.flags.map(esc).join('<br>')}</div>`}</td><td class="small">${t.fixes.map(esc).join('<br>') || '–'}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="card"><h2>ARR over 36 months</h2><p class="card-sub">New-customer revenue under the proposed tiers. Conservative: 25% fewer new accounts, 30% higher churn, deeper discounts.</p><div id="scen-chart"></div></div>
      <div class="card"><h2>Migration impact on the existing base</h2><p class="card-sub">${kmoney(m.atRisk)} of ARR sits in segments whose bill rises more than 5%.</p><div class="table-wrap"><table><thead><tr><th>Segment</th><th class="num">Accounts</th><th class="num">Current ARR</th><th class="num">Bill change</th><th>Plan</th></tr></thead><tbody>
      ${m.impact.map((i) => `<tr><td><b>${i.segment}</b></td><td class="num">${i.accounts}</td><td class="num">${kmoney(i.arr)}</td><td class="num">${i.change > 0 ? '+' : ''}${pct(i.change)}</td><td class="small">${esc(i.note)}</td></tr>`).join('')}</tbody></table></div></div>`;
  };

  pages.discovery = (m) => head('Discovery research', 'Behavioral evidence, buyer budgets, tested hypotheses and a bang-for-buck ranking of built and proposed features.') +
    `<div class="card"><h2>Bang for buck: value vs. effort</h2><p class="card-sub">Value blends MaxDiff importance (45%), adoption (30%) and price impact (25%). Effort is build size for proposed features (S=1, M=2, L=4, XL=8) or upkeep for built ones, plus run cost. Hover a point for detail.</p>
      <div id="bfb-chart"></div><div class="legend"><span><i class="dot" style="background:var(--a)"></i>Built</span><span><i class="dot" style="background:var(--d)"></i>Proposed</span></div></div>
    <div class="card"><h2>Feature ranking</h2><div class="table-wrap"><table><thead><tr><th>Feature</th><th>Status</th><th class="num">Importance</th><th class="num">Adoption</th><th class="num">Price impact</th><th>Effort</th><th class="num">Value</th><th class="num">Value per effort</th><th>Action</th><th>Packaging move</th></tr></thead><tbody>
    ${m.features.map((f) => `<tr><td><b>${f.name}</b></td><td>${f.status === 'built' ? 'Built' : 'Proposed'}</td><td class="num">${f.importance}</td><td class="num">${pct(f.adoption)}</td><td class="num">${f.priceImpact}</td><td>${f.status === 'built' ? 'Upkeep' : f.effort}</td><td class="num">${f.value}</td><td class="num"><b>${f.ratio}</b></td><td><span class="pill ${f.group === 'Build or promote now' ? 'good' : f.group === 'Strategic bet' ? 'info' : f.group === 'Deprioritize' ? 'bad' : ''}">${f.group}</span></td><td class="small">${f.packaging || '–'}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid g2">
      <div class="card"><h2>Usage-to-value</h2><p class="card-sub">Which usage predicts retention and expansion (from product analytics).</p>${D.valueMetrics.map((v) => `<div class="slider-row" style="grid-template-columns:170px 1fr 48px"><span>${v.name}</span><div class="bar"><span style="width:${v.valueCorrelation * 100}%"></span></div><output>${v.valueCorrelation}</output></div>`).join('')}<p class="small muted">Correlation of each unit with 12-month net revenue retention.</p></div>
      <div class="card"><h2>Discovery interview guide</h2><p class="card-sub">Mode: ${m.diagnosis.mode.name}. Answers are coded into value drivers, objections and WTP signals.</p><ol class="small" style="margin:0;padding-left:18px">${D.interviewGuide.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div></div>
    <div class="card"><h2>Budget and procurement map</h2><div class="table-wrap"><table><thead><tr><th>Segment</th><th>Budget owner</th><th>Budget line</th><th>Approval threshold</th><th>Timing</th><th>Price check</th></tr></thead><tbody>${D.budgetMap.map((b) => `<tr><td><b>${b.segment}</b></td><td>${b.owner}</td><td>${b.line}</td><td>${b.threshold}</td><td>${b.timing}</td><td class="small">${esc(b.check)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h2>Hypothesis tracker</h2><div class="table-wrap"><table><thead><tr><th>Hypothesis</th><th>Confidence</th><th>Status</th><th>Evidence</th><th>Owner</th></tr></thead><tbody>${D.hypotheses.map((h) => `<tr><td>${esc(h.text)}</td><td>${h.confidence}</td><td><span class="pill ${h.status === 'Supported' ? 'good' : h.status === 'Rejected' ? 'bad' : 'warn'}">${h.status}</span></td><td class="small">${esc(h.evidence)}</td><td>${h.owner}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h2>Synthetic buyer panel</h2><p class="muted" style="margin:0">Connects to the GTM Simulator to run draft price points and messages against synthetic personas built from the persona docs, so real surveys go to two or three finalists. Synthetic results are always labeled and never count as WTP evidence.</p></div>`;

  pages.feedback = (m) => {
    const s = m.sentiment;
    const auds = ['All', ...s.audiences.map((a) => a.audience)];
    const items = s.items.filter((i) => state.feedbackAudience === 'All' || i.audience === state.feedbackAudience);
    return head('Feedback and sentiment', 'Pricing reactions from internal stakeholders, prospects, CAB members and customers, pulled from Gong, Granola, Slack and surveys, scored from negative to positive.') +
      `${s.gaps.length ? `<div class="notice"><b>Audience gaps.</b> ${s.gaps.map(esc).join(' ')}</div>` : ''}
      <div class="card"><h2>Sentiment by audience</h2><p class="card-sub">Average score per mention. Hover for counts; small samples are labeled.</p><div id="sent-chart"></div></div>
      <div class="card"><h2>Themes</h2><div class="table-wrap"><table><thead><tr><th>Topic</th><th class="num">Mentions</th><th class="num">Avg sentiment</th><th>Representative quote</th></tr></thead><tbody>
      ${s.byTopic.sort((a, b) => b.n - a.n).map((t) => `<tr><td><b>${t.topic}</b></td><td class="num">${t.n}</td><td class="num" style="color:${t.avg < 0 ? 'var(--hi)' : 'var(--a)'};font-weight:650">${t.avg > 0 ? '+' : ''}${t.avg.toFixed(2)}</td><td><div class="quote">"${esc(t.quote)}"<span class="src">${esc(t.quoteSource)}</span></div></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="page-head" style="margin-bottom:8px"><h2>All mentions</h2><select id="aud-filter">${auds.map((a) => `<option ${a === state.feedbackAudience ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="table-wrap"><table><thead><tr><th>Date</th><th>Audience</th><th>Source</th><th>Quote</th><th>Sentiment</th><th>Topics</th></tr></thead><tbody>
      ${items.map((i) => `<tr><td class="small">${i.date}</td><td class="small">${esc(i.audience)}</td><td class="small">${esc(i.source)}</td><td>"${esc(i.text)}"<div class="small muted">${esc(i.speaker)}</div></td><td><span class="pill ${i.label === 'Positive' ? 'info' : i.label === 'Negative' ? 'bad' : ''}">${i.label} ${i.score > 0 ? '+' : ''}${i.score}</span></td><td class="small">${i.topics.join(', ')}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>Internal pulse survey</h3><p class="small muted" style="margin:0">Sent to named stakeholders on each draft recommendation: "How confident are you selling (or approving) this pricing?" (1 to 5) and "What will customers push back on first?"</p></div>`;
  };

  pages.messaging = (m) => {
    const mp = m.messaging;
    const cell = (v) => ({ unique: '<span class="pill good">Unique</span>', parity: '<span class="pill">Parity</span>', behind: '<span class="pill bad">Behind</span>' }[v]);
    return head('Value-based messaging', 'Price explained as a share of the value delivered, with differentiation framed around what only this product does.') +
      `<div class="card hero" style="--vc:var(--c);margin-bottom:16px"><div class="kicker">Headline</div><div class="mode">${esc(mp.headline)}</div><p class="small" style="margin:0">Typical mid-size customer value: ${money(m.totalValue)} a year. Pro at ${money(m.prices[1].recommended)} is ${pct(m.prices[1].recommended / m.totalValue)} of that.</p></div>
      <div class="card"><h2>Value drivers</h2><div class="table-wrap"><table><thead><tr><th>Driver</th><th>Category</th><th>Persona</th><th class="num">Annual value</th><th>Formula</th><th>Claim</th></tr></thead><tbody>${D.valueDrivers.map((d) => `<tr><td><b>${d.name}</b></td><td>${d.category}</td><td>${d.persona}</td><td class="num">${money(d.annualValue)}</td><td class="small"><code>${esc(d.formula)}</code></td><td class="small">${esc(d.claim)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h2>Differentiation map</h2><p class="card-sub">Only value the alternative cannot deliver counts toward the price justification.</p><div class="table-wrap"><table><thead><tr><th>Value driver</th>${D.competitors.map((c) => `<th>vs ${c.name}</th>`).join('')}</tr></thead><tbody>
      ${D.valueDrivers.map((d) => `<tr><td><b>${d.name}</b></td>${D.competitors.map((c) => `<td>${cell(d.uniqueVs[c.name])}</td>`).join('')}</tr>`).join('')}
      <tr><td><b>Differentiated value</b></td>${D.competitors.map((c) => `<td><b>${money(E.differentiatedValue(D.valueDrivers, c.name))}</b></td>`).join('')}</tr></tbody></table></div></div>
      <div class="grid g3">${mp.battlecards.map((b) => `<div class="card"><div class="kicker">Pricing battlecard</div><h3>vs ${b.competitor}</h3><p class="small"><b>Win on</b></p><ul class="bullets small">${b.winOn.map((w) => `<li>${esc(w)}</li>`).join('') || '<li>–</li>'}</ul>${b.neutralize.length ? `<p class="small"><b>Neutralize</b></p><ul class="bullets small">${b.neutralize.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}<p class="small"><b>Price response:</b> ${esc(b.priceResponse)}</p></div>`).join('')}</div>
      <div class="grid g2"><div class="card"><h2>Pricing-page copy</h2>${mp.pageCopy.map((p) => `<p style="margin:0 0 10px"><b>${p.tier}.</b> ${esc(p.line)}<br><span class="small muted">${esc(p.proof)}</span></p>`).join('')}</div>
      <div class="card"><h2>Objection library</h2>${mp.objections.map((o) => `<p style="margin:0 0 10px"><b>"${esc(o.objection)}"</b><br><span class="small">${esc(o.response)}</span></p>`).join('')}</div></div>`;
  };

  const BRANDS = [['#2e6be6', 'Blue'], ['#11a07a', 'Green'], ['#7b5cf0', 'Violet'], ['#d0612f', 'Orange'], ['#17233a', 'Ink']];
  pages.pricingpage = (m) => {
    const o = state.pp;
    const pngBtn = `<button class="btn" data-png><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01"/></svg>Download PNG</button>`;
    return head('Pricing page mockup', `A customer-facing pricing page built from the recommended model, ${esc(m.top.name.toLowerCase())}, plus the tier prices and packaging matrix. Download it as a PNG for the leadership deck or as a brief for creative.`, pngBtn) +
      `<div class="card"><div class="pp-controls">
        <div class="tabs" role="tablist" aria-label="Billing">${['annual', 'monthly'].map((b) => `<button role="tab" data-ppbilling="${b}" aria-selected="${o.billing === b}">${b === 'annual' ? 'Annual billing' : 'Monthly billing'}</button>`).join('')}</div>
        <label class="toggle"><input type="checkbox" data-ppcompare ${o.compare ? 'checked' : ''}> Feature comparison table</label>
        <span class="toggle">Accent <span class="swatches">${BRANDS.map(([c, n]) => `<button style="background:${c}" data-ppbrand="${c}" aria-label="${n}" aria-pressed="${o.brand === c}"></button>`).join('')}</span></span>
        <span class="small muted" style="margin-left:auto">Monthly prices round the recommended annual price to end in 9; monthly billing adds 20%.</span>
      </div></div>
      <div class="pp-stage">${window.PricingPage.render(m, D, o)}</div>`;
  };

  pages.export = (m) => {
    const sheets = window.Exporter.sheetList(m);
    return head('Executive export', 'One workbook a CFO, CRO or CEO can read in five minutes and audit in thirty. The first sheet answers what to charge, why, and what happens; every later sheet is the evidence.') +
      `<div class="grid g2"><div class="card"><h2>Executive summary preview</h2><table><tbody>
        <tr><td class="muted">Decision requested</td><td><b>Approve ${esc(m.top.name.toLowerCase())} pricing on ${esc(m.metric.name.toLowerCase())}</b></td></tr>
        <tr><td class="muted">Pricing mode</td><td>${m.diagnosis.mode.name}</td></tr>
        <tr><td class="muted">Model and metric</td><td>${m.top.name} · ${m.metric.name}</td></tr>
        ${m.prices.map((p) => `<tr><td class="muted">${p.name}</td><td>${money(p.recommended)} / yr · ${p.position}</td></tr>`).join('')}
        <tr><td class="muted">Month-36 ARR (base)</td><td>${kmoney(m.scenarios.Base[35].arr)}</td></tr>
        <tr><td class="muted">Top risks</td><td><ol style="margin:0;padding-left:18px">${m.risks.slice(0, 3).map((r) => `<li class="small">${esc(r)}</li>`).join('')}</ol></td></tr></tbody></table></div>
        <div class="card"><h2>Sheets in the workbook</h2><ul class="clean sheet-list">${sheets.map((s, i) => `<li><span>${i + 1}. ${s.name}</span><span class="small muted">${s.audience}</span></li>`).join('')}</ul>
        <p class="small muted" style="margin-top:10px">Scenarios keeps live formulas with shaded input cells. Every figure is traceable in the evidence log; low-confidence inputs are shaded amber.</p></div></div>`;
  };

  /* ---------- After-render hooks (charts and inputs) ---------- */
  function afterRender(m) {
    document.querySelectorAll('[data-intake]').forEach((n) => n.addEventListener('change', () => {
      state.intake[n.dataset.intake] = n.type === 'checkbox' ? n.checked : n.value; save(); render();
    }));
    document.querySelectorAll('[data-profile]').forEach((n) => n.addEventListener('change', () => { state.profile[n.dataset.profile] = +n.value; save(); render(); }));
    document.querySelectorAll('[data-profile],[data-econ]').forEach((n) => n.addEventListener('input', () => { n.nextElementSibling.textContent = n.dataset.econ ? Math.round(n.value * 100) + '%' : Math.round(n.value * 100); }));
    document.querySelectorAll('[data-econ]').forEach((n) => n.addEventListener('change', () => { state.econ[n.dataset.econ] = +n.value; save(); render(); }));
    document.querySelectorAll('[data-vw]').forEach((n) => n.addEventListener('click', () => { state.vwTier = n.dataset.vw; save(); render(); }));
    document.querySelectorAll('[data-ppbilling]').forEach((b) => b.addEventListener('click', () => { state.pp.billing = b.dataset.ppbilling; save(); render(); }));
    document.querySelectorAll('[data-ppbrand]').forEach((b) => b.addEventListener('click', () => { state.pp.brand = b.dataset.ppbrand; save(); render(); }));
    const ppc = $('[data-ppcompare]'); if (ppc) ppc.addEventListener('change', () => { state.pp.compare = ppc.checked; save(); render(); });
    const png = $('[data-png]'); if (png) png.addEventListener('click', async () => {
      png.disabled = true; const label = png.innerHTML; png.textContent = 'Rendering…';
      try { await window.PricingPage.exportPng($('#pp-artboard'), `${D.company.product.replace(/\s+/g, '-')}-pricing-page.png`); }
      catch (e) { alert(e.message); }
      finally { png.disabled = false; png.innerHTML = label; }
    });
    const af = $('#aud-filter'); if (af) af.addEventListener('change', () => { state.feedbackAudience = af.value; save(); render(); });
    const ex = $('#extract'); if (ex) ex.addEventListener('click', () => {
      const r = E.extractFromText($('#paste').value);
      $('#extract-out').innerHTML = `<div class="grid g3"><div><h3>Prices</h3>${r.prices.map((p) => `<div>${money(p.amount, 2)} per ${esc(p.unit)}</div>`).join('') || '<span class="muted">None found</span>'}</div><div><h3>Features</h3>${r.features.map((f) => `<div>${esc(f)}</div>`).join('') || '<span class="muted">None found</span>'}</div><div><h3>Roles</h3>${r.personas.map((f) => `<div>${esc(f)}</div>`).join('') || '<span class="muted">None found</span>'}</div></div>`;
    });
    document.querySelectorAll('[data-download]').forEach((b) => b.addEventListener('click', () => window.Exporter.download(m)));

    const vwEl = $('#vw-chart');
    if (vwEl) {
      const v = m.vw[state.vwTier];
      const pick = (k) => v.grid.map((g) => ({ x: g.price, y: g[k] }));
      C.lineChart(vwEl, [
        { name: 'Too cheap', points: pick('tooCheap'), color: C.color('a'), dash: '5 3' },
        { name: 'Bargain', points: pick('cheap'), color: C.color('a') },
        { name: 'Getting expensive', points: pick('expensive'), color: C.color('d') },
        { name: 'Too expensive', points: pick('tooExpensive'), color: C.color('d'), dash: '5 3' }
      ], { yMin: 0, yMax: 1, yFmt: (y) => Math.round(y * 100) + '%', xFmt: (x) => kmoney(x), xTitle: 'Annual price per account', label: 'Van Westendorp curves',
        markers: [{ x: v.opp, label: 'OPP ' + kmoney(v.opp) }, { x: v.ipp, label: 'IPP ' + kmoney(v.ipp), row: 1 }] });
    }
    const sc = $('#scen-chart');
    if (sc) {
      const cols = { Conservative: C.color('d'), Base: C.color('a'), Aggressive: C.color('b') };
      C.lineChart(sc, Object.keys(cols).map((k) => ({ name: k, color: cols[k], points: m.scenarios[k].map((r) => ({ x: r.month, y: r.arr })) })),
        { xMin: 1, xMax: 36, yFmt: kmoney, xFmt: (x) => 'Month ' + x, xTitle: 'Months after launch', label: 'ARR scenarios' });
    }
    const bf = $('#bfb-chart');
    if (bf) {
      C.quadrant(bf, m.features.map((f) => ({ x: f.effortPoints, y: f.value, label: f.name, color: f.status === 'built' ? C.color('a') : C.color('d'), labelOn: f.value >= 50 || f.effortPoints >= 6,
        tip: `<b>${esc(f.name)}</b> (${f.status})<br>Value ${f.value} · Effort ${f.effortPoints}<br>${f.group}${f.packaging ? '<br>' + f.packaging : ''}` })),
      { xCut: E.BFB.effortCut, yCut: E.BFB.valueCut, xMax: 10, yMax: 100, xTitle: 'Effort (build size or upkeep, plus run cost)', yTitle: 'Value score', label: 'Value versus effort by feature' });
    }
    const se = $('#sent-chart');
    if (se) C.diverging(se, m.sentiment.audiences.map((a) => ({ label: a.audience + (a.smallSample ? ' *' : ''), value: a.avg, note: `${a.n} mentions: ${a.positive} positive, ${a.negative} negative${a.smallSample ? '<br>* Small sample' : ''}` })));
  }

  const banner = `<div class="banner"><span>You're looking at demo data for a fictional company. Document extraction and sentiment run on simple rules here, not a model, so the shape is realistic but the inputs are canned.</span><button class="btn small" data-tour-open>Take the tour</button></div>`;
  function render() {
    const m = compute();
    renderSidebar(m);
    $('#main').innerHTML = banner + pages[state.tab](m);
    afterRender(m);
  }


  /* ---------- Product tour (same pattern as the GTM Simulator) ---------- */
  const TOUR_KEY = 'pricing-lab-tour-seen';
  let tourStep = 0;
  function tourSteps(m) {
    const top = m.features.filter((f) => f.group === 'Build or promote now').slice(0, 3);
    return [
      { tab: 'diagnose', kicker: 'Pricing Lab', title: 'Pricing discovery for product marketers',
        body: 'Go from "what should we charge, and how?" to a defensible recommendation, the value story that sells it, and a workbook your CFO can audit. This demo follows a fictional company moving its AI support agent off per-seat pricing.',
        visual: `<div><span class="tv-label">Workflow</span><div class="small" style="display:flex;gap:6px;flex-wrap:wrap">${['Diagnose', 'Documents', 'Competitors', 'Model', 'WTP', 'Packaging', 'Economics', 'Discovery', 'Feedback', 'Messaging', 'Export'].map((x, i) => `<span class="pill ${['info', 'good', 'violet'][Math.floor(i / 4)]}">${i + 1}. ${x}</span>`).join('')}</div></div>` },
      { tab: 'diagnose', kicker: 'Step 1 · Diagnose', title: 'First it decides what kind of pricing work this is',
        body: 'New pricing and a change to existing pricing need different steps. A short intake sorts the work into one of four modes, and the rest of the workspace adapts: a model change brings migration impact and bill-shock checks forward.',
        visual: `<div><span class="tv-label">Pricing mode</span><div class="tv-big">${m.diagnosis.mode.name}</div><p class="muted small" style="margin-top:6px">${esc(m.diagnosis.reasons[0])}</p></div>` },
      { tab: 'packaging', kicker: 'Decide', title: 'Every price point shows where it came from',
        body: 'Each tier sits on one scale with its value-based target, cost floor, competitor band and willingness-to-pay range, so the number can be defended in front of finance and sales.',
        visual: `<div><span class="tv-label">Recommended annual price</span>${m.prices.map((p, i) => `<div class="tv-row"><b style="color:var(--${TIER_VARS[i]})">${p.name}</b><div class="bar"><span style="width:${Math.min(100, p.priceToValue * 400)}%;background:var(--${TIER_VARS[i]})"></span></div><b style="text-align:right">${kmoney(p.recommended)}</b></div>`).join('')}<p class="muted small" style="margin-top:6px">Bars show price as a share of differentiated value.</p></div>` },
      { tab: 'discovery', kicker: 'Research', title: 'Bang for buck: what to build, promote or retire',
        body: 'Buyer importance, adoption and price impact are weighed against rough development effort, for features you have and features you might build.',
        visual: `<div><span class="tv-label">Build or promote now</span>${top.map((f) => `<div class="tv-row"><b>${esc(f.name)}</b><div class="bar"><span style="width:${f.value}%"></span></div><span class="muted" style="text-align:right">${f.status}</span></div>`).join('')}</div>` },
      { tab: 'feedback', kicker: 'Research', title: 'Sentiment shows where the price will land',
        body: 'Reactions from sales, finance, prospects, CAB members and customers are scored from Gong, Granola, Slack and surveys. Gaps between audiences flag enablement problems before launch.',
        visual: `<div><span class="tv-label">Average sentiment by audience</span>${m.sentiment.audiences.map((a) => `<div class="tv-row"><b>${esc(a.audience)}</b><div class="bar"><span style="width:${Math.abs(a.avg) * 100}%;background:${a.avg < 0 ? 'var(--neg)' : 'var(--a)'}"></span></div><b style="text-align:right">${a.avg > 0 ? '+' : ''}${a.avg.toFixed(2)}</b></div>`).join('')}</div>` },
      { tab: 'export', kicker: 'Ship', title: 'One workbook for the pricing committee',
        body: 'The export opens with the decision requested and the top risks, then carries the evidence: alternatives, packaging, benchmarks, live-formula scenarios, tier economics, messaging, feedback and a full evidence log.',
        visual: `<div><span class="tv-label">Executive workbook</span><div class="tv-big">${window.Exporter.sheetList(m).length} sheets</div><p class="muted small" style="margin-top:6px">${window.Exporter.sheetList(m).map((x) => x.name).join(' · ')}</p></div>` }
    ];
  }
  function renderTour() {
    const el = $('#tour');
    const steps = tourSteps(compute());
    const st = steps[tourStep];
    el.innerHTML = `<div class="tour-backdrop" data-tour-close></div><div class="tour-dialog" role="dialog" aria-modal="true" aria-label="Product tour">
      <div class="tour-bar"><span class="tour-kicker">${st.kicker}</span><button class="btn ghost small" data-tour-close aria-label="Close tour">✕</button></div>
      <div class="tour-visual">${st.visual}</div>
      <div class="tour-copy"><h2>${st.title}</h2><p>${st.body}</p></div>
      <div class="tour-foot"><ol class="tour-steps">${steps.map((_, i) => `<li><button data-tour-step="${i}" aria-label="Step ${i + 1}" ${i === tourStep ? 'aria-current="step"' : ''}></button></li>`).join('')}</ol>
        <div class="tour-buttons">${tourStep ? '<button class="btn" data-tour-back>Back</button>' : ''}<button class="btn primary" data-tour-next>${tourStep === steps.length - 1 ? 'Explore the demo' : tourStep ? 'Next' : 'Start the tour'}</button></div></div></div>`;
    el.hidden = false;
    if (state.tab !== st.tab) { state.tab = st.tab; save(); render(); }
    el.querySelector('[data-tour-next]').focus();
  }
  function closeTour() { $('#tour').hidden = true; try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) { /* ignore */ } }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tour-open]')) { tourStep = 0; renderTour(); return; }
    if (e.target.closest('[data-tour-close]')) { closeTour(); return; }
    if (e.target.closest('[data-tour-next]')) { const last = tourSteps(compute()).length - 1; if (tourStep >= last) closeTour(); else { tourStep++; renderTour(); } return; }
    if (e.target.closest('[data-tour-back]')) { tourStep = Math.max(0, tourStep - 1); renderTour(); return; }
    const sb = e.target.closest('[data-tour-step]'); if (sb) { tourStep = +sb.dataset.tourStep; renderTour(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#tour').hidden) closeTour(); });

  window.PricingLab = { compute, get state() { return state; } };
  render();
  let seenTour = false; try { seenTour = localStorage.getItem(TOUR_KEY) === '1'; } catch (e) { /* ignore */ }
  if (!seenTour || /[?&]tour/.test(location.search)) renderTour();
})();
