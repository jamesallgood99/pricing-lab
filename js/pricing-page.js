/* Pricing page mockup: a customer-facing pricing page built from the recommended model, tiers and packaging. */
(function (root) {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Charm pricing: round the monthly figure to the nearest ten, then end in 9.
  const charm = (v) => Math.max(9, Math.round(v / 10) * 10 - 1);
  const usd = (n, d = 0) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

  // How each pricing model reads on a pricing page.
  const MODEL_COPY = {
    hybrid: { unit: '/ month', meter: (t) => `${t.included.toLocaleString()} AI resolutions included, then ${usd(t.overage, 2)} each`, billing: 'Platform fee plus included resolutions. Overage is capped at 25% of your plan each month, and unused resolutions roll over for one quarter.' },
    usage: { unit: 'per resolution', meter: (t) => `Volume rate from ${t.included.toLocaleString()} resolutions a month`, billing: 'Pay only for resolved conversations. Volume discounts apply automatically.' },
    credits: { unit: '/ month in credits', meter: (t) => `${(t.included * 1).toLocaleString()} credits a month, about one per resolution`, billing: 'Buy credits monthly or annually. Unused credits roll over for one quarter.' },
    outcome: { unit: '/ month minimum', meter: (t) => `${usd(t.overage, 2)} per resolved conversation, ${t.included.toLocaleString()} included`, billing: 'You pay for resolved conversations only. Handoffs to a human are never billed.' },
    seat: { unit: '/ seat / month', meter: (t) => `${t.seats} agent seats included`, billing: 'Billed per agent seat. Add seats at any time.' },
    flat: { unit: '/ month', meter: () => 'Unlimited AI resolutions within fair use', billing: 'One flat monthly price per plan.' },
    tiered: { unit: '/ month', meter: (t) => `Up to ${t.included.toLocaleString()} AI resolutions a month`, billing: 'Move between plans as your volume changes.' },
    freemium: { unit: '/ month', meter: (t) => `${t.included.toLocaleString()} AI resolutions included`, billing: 'Start free, then upgrade as volume grows.' }
  };

  // Feature rows grouped for the comparison table. Values come from the packaging matrix.
  const GROUPS = [
    { name: 'Usage', rows: ['AI resolutions included / mo', '__overage', '__seats'] },
    { name: 'Channels', rows: ['Email + chat channels', 'Voice channel'] },
    { name: 'Automation', rows: ['Human handoff', 'Custom actions (API)'] },
    { name: 'Insights', rows: ['QA analytics'] },
    { name: 'Security and admin', rows: ['Audit log', 'SSO and SCIM', 'Data residency'] },
    { name: 'Support', rows: ['Premium support'] }
  ];

  function plans(m, D, opts) {
    const copy = MODEL_COPY[m.top.id] || MODEL_COPY.hybrid;
    const list = D.tiers.map((t, i) => {
      const annualMonthly = charm(m.prices[i].recommended / 12);
      const monthly = charm(annualMonthly * 1.2);
      const perUnit = m.top.id === 'seat' ? charm(annualMonthly / t.seats) : null;
      return {
        name: t.name, tagline: t.tagline, proof: t.proof, tier: t,
        price: m.top.id === 'usage' ? usd(t.overage, 2) : usd(perUnit || (opts.billing === 'annual' ? annualMonthly : monthly)),
        unit: copy.unit, meter: copy.meter(t),
        cta: i === D.tiers.length - 1 ? 'Talk to sales' : 'Start free trial',
        popular: i === 1
      };
    });
    if (m.top.id === 'freemium') list.unshift({ name: 'Free', tagline: 'Try AI resolution on your own help center.', price: '$0', unit: '/ month', meter: '50 AI resolutions a month', cta: 'Get started', tier: { name: 'Free' } });
    return { list, copy };
  }

  function cell(D, tierName, feature, t) {
    if (feature === '__overage') return t ? usd(t.overage, 2) : '–';
    if (feature === '__seats') return t ? String(t.seats) : '–';
    const idx = D.packaging.features.indexOf(feature);
    const v = D.packaging.matrix[tierName] ? D.packaging.matrix[tierName][idx] : false;
    return v;
  }
  const label = (f) => (f === '__overage' ? 'Overage per resolution' : f === '__seats' ? 'Agent seats included' : f);
  const CHECK = '<svg class="pp-check" viewBox="0 0 20 20" aria-label="Included"><circle cx="10" cy="10" r="10"/><path d="M5.8 10.4l2.7 2.7 5.7-5.9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DASH = '<span class="pp-dash" aria-label="Not included">–</span>';

  function render(m, D, opts) {
    const { list, copy } = plans(m, D, opts);
    const headline = D.company.pricingHeadline || 'Pay for tickets resolved, not seats filled.';
    const sub = 'Every plan includes human handoff, email and chat. Pick the volume you need and scale as AI takes more of the queue.';
    return `<div class="pp" id="pp-artboard" style="--pp-brand:${opts.brand}">
      <header class="pp-nav"><div class="pp-logo"><span class="pp-logo-mark"></span>${esc(D.company.product)}</div><nav><span>Product</span><span>Customers</span><span class="on">Pricing</span><span>Docs</span></nav><span class="pp-nav-cta">Book a demo</span></header>
      <section class="pp-hero"><h1>${esc(headline)}</h1><p>${esc(sub)}</p>
        <div class="pp-billing"><span class="${opts.billing === 'monthly' ? 'on' : ''}">Monthly</span><span class="${opts.billing === 'annual' ? 'on' : ''}">Annual <em>save 2 months</em></span></div></section>
      <section class="pp-plans" style="grid-template-columns:repeat(${list.length},1fr)">${list.map((p) => `
        <article class="pp-plan ${p.popular ? 'popular' : ''}">${p.popular ? '<div class="pp-badge">Most popular</div>' : ''}
          <h2>${esc(p.name)}</h2><p class="pp-tag">${esc(p.tagline)}</p>
          <div class="pp-price"><b>${p.price}</b><span>${esc(p.unit)}</span></div>
          <p class="pp-billed">${m.top.id === 'usage' ? 'Billed monthly on usage' : opts.billing === 'annual' ? 'Billed annually' : 'Billed monthly'}</p>
          <div class="pp-meter">${esc(p.meter)}</div>
          <span class="pp-cta ${p.popular ? 'solid' : ''}">${p.cta}</span>
          ${p.proof ? `<p class="pp-proof">${esc(p.proof)}</p>` : ''}
        </article>`).join('')}</section>
      <p class="pp-note">${esc(copy.billing)}</p>
      ${opts.compare ? `<section class="pp-compare"><h2>Compare plans</h2>
        <table><thead><tr><th></th>${list.map((p) => `<th class="${p.popular ? 'popular' : ''}">${esc(p.name)}</th>`).join('')}</tr></thead>
        <tbody>${GROUPS.map((g) => `<tr class="pp-group"><td colspan="${list.length + 1}">${g.name}</td></tr>` + g.rows.map((f) => `<tr><td>${esc(label(f))}</td>${list.map((p) => { const t = D.tiers.find((x) => x.name === p.tier.name); const v = cell(D, p.tier.name, f, t); return `<td class="${p.popular ? 'popular' : ''}">${v === true ? CHECK : v === false || v == null ? DASH : esc(v)}</td>`; }).join('')}</tr>`).join('')).join('')}</tbody></table></section>` : ''}
      <footer class="pp-foot">Prices in USD. ${esc(D.company.name)} is a fictional company; figures are from the Pricing Lab demo.</footer>
    </div>`;
  }

  async function exportPng(node, filename) {
    const lib = root.htmlToImage;
    if (!lib) throw new Error('The image library did not load. Check your connection and try again.');
    const opts = { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true };
    // Embed the web font ourselves: the library cannot read cross-origin font stylesheets,
    // and without the font the PNG falls back to a wider system face and text wraps.
    const fontEmbedCSS = await embedFonts().catch(() => '');
    if (fontEmbedCSS) opts.fontEmbedCSS = fontEmbedCSS;
    let url;
    try { url = await lib.toPng(node, opts); } catch (e) { url = await lib.toPng(node, { ...opts, skipFonts: true }); }
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    return url;
  }

  let fontCache = null;
  async function embedFonts() {
    if (fontCache) return fontCache;
    const link = document.querySelector('link[href*="fonts.googleapis.com"]');
    if (!link) return '';
    const css = await fetch(link.href).then((r) => r.text());
    // Keep only the Latin faces, then inline each font file as a data URL.
    const faces = css.split('@font-face').slice(1).map((f) => '@font-face' + f.slice(0, f.indexOf('}') + 1)).filter((f) => /U\+0000-00FF/.test(f) || !/unicode-range/.test(f));
    const toData = (u) => fetch(u).then((r) => r.blob()).then((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }));
    const out = await Promise.all(faces.map(async (f) => { const m = f.match(/url\(([^)]+)\)/); if (!m) return f; const u = m[1].replace(/["']/g, ''); return u.startsWith('data:') ? f : f.replace(m[0], `url(${await toData(u)})`); }));
    fontCache = out.join('\n');
    return fontCache;
  }

  root.PricingPage = { render, exportPng, plans, charm };
})(window);
