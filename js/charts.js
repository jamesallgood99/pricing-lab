/* Small SVG chart helpers. Thin marks, recessive grid, hover tooltips. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
    // Colors come from the GTM design tokens so light and dark mode both work.
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  const color = (n) => cssVar(n) || ({ a: '#2e6be6', b: '#11a07a', c: '#7b5cf0', d: '#d0612f', ink: '#17233a', neg: '#c23b3b' })[n];
  const COLORS = ['a', 'd', 'b', 'c'];

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (parent) parent.appendChild(n);
    return n;
  }
  function niceTicks(min, max, count = 5) {
    const span = max - min || 1;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || 10 * mag;
    const ticks = [];
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(10));
    return ticks;
  }
  const tip = () => document.getElementById('tooltip');
  function showTip(html, evt) {
    const t = tip(); t.innerHTML = html; t.hidden = false;
    const x = Math.min(window.innerWidth - t.offsetWidth - 12, evt.clientX + 14);
    t.style.left = x + 'px'; t.style.top = (evt.clientY + 14) + 'px';
  }
  function hideTip() { tip().hidden = true; }

  /**
   * Multi-line chart with a crosshair tooltip.
   * series: [{ name, color, points: [{x, y}] , dash }]
   */
  function lineChart(container, series, o) {
    const W = o.width || 760, H = o.height || 280, m = { t: 14, r: 18, b: 36, l: 64 };
    const xs = series.flatMap((s) => s.points.map((p) => p.x));
    const ys = series.flatMap((s) => s.points.map((p) => p.y));
    const xMin = o.xMin ?? Math.min(...xs), xMax = o.xMax ?? Math.max(...xs);
    const yMin = o.yMin ?? Math.min(0, ...ys), yMax = o.yMax ?? Math.max(...ys) * 1.05;
    const X = (v) => m.l + ((v - xMin) / (xMax - xMin)) * (W - m.l - m.r);
    const Y = (v) => H - m.b - ((v - yMin) / (yMax - yMin)) * (H - m.t - m.b);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': o.label || 'Line chart' });
    niceTicks(yMin, yMax).forEach((t) => {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: 'gridline' }, svg);
      el('text', { x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end' }, svg).textContent = o.yFmt ? o.yFmt(t) : t;
    });
    niceTicks(xMin, xMax, o.xTicks || 6).forEach((t) => {
      el('text', { x: X(t), y: H - m.b + 18, 'text-anchor': 'middle' }, svg).textContent = o.xFmt ? o.xFmt(t) : t;
    });
    el('line', { x1: m.l, x2: W - m.r, y1: Y(yMin), y2: Y(yMin), class: 'axis' }, svg);
    if (o.xTitle) el('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle' }, svg).textContent = o.xTitle;
    (o.markers || []).forEach((mk) => {
      el('line', { x1: X(mk.x), x2: X(mk.x), y1: m.t, y2: H - m.b, stroke: color('ink'), 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.55 }, svg);
      el('text', { x: X(mk.x) + 4, y: m.t + 10 + (mk.row || 0) * 13, class: 'ink', style: 'font-weight:600' }, svg).textContent = mk.label;
    });
    series.forEach((s, i) => {
      const d = s.points.map((p, j) => `${j ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
      el('path', { d, fill: 'none', stroke: s.color || color(COLORS[i]), 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': s.dash || '' }, svg);
    });
    // Crosshair
    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: color('ink-3'), 'stroke-width': 1, visibility: 'hidden' }, svg);
    const dots = series.map((s, i) => el('circle', { r: 4, fill: s.color || color(COLORS[i]), stroke: color('panel'), 'stroke-width': 2, visibility: 'hidden' }, svg));
    const hit = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    hit.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const xv = xMin + ((px - m.l) / (W - m.l - m.r)) * (xMax - xMin);
      const rows = series.map((s, i) => {
        const p = s.points.reduce((a, b) => (Math.abs(b.x - xv) < Math.abs(a.x - xv) ? b : a));
        dots[i].setAttribute('cx', X(p.x)); dots[i].setAttribute('cy', Y(p.y)); dots[i].setAttribute('visibility', 'visible');
        return { s, p };
      });
      cross.setAttribute('x1', X(rows[0].p.x)); cross.setAttribute('x2', X(rows[0].p.x)); cross.setAttribute('visibility', 'visible');
      showTip(`<b>${o.xFmt ? o.xFmt(rows[0].p.x) : rows[0].p.x}</b><br>` + rows.map(({ s, p }) => `${s.name}: ${o.yFmt ? o.yFmt(p.y) : p.y}`).join('<br>'), e);
    });
    hit.addEventListener('mouseleave', () => { hideTip(); cross.setAttribute('visibility', 'hidden'); dots.forEach((d) => d.setAttribute('visibility', 'hidden')); });
    container.appendChild(svg);
    container.appendChild(legend(series.map((s, i) => ({ name: s.name, color: s.color || color(COLORS[i]), dash: s.dash }))));
  }

  function legend(items, dot) {
    const div = document.createElement('div');
    div.className = 'legend';
    div.innerHTML = items.map((it) => `<span><i class="${dot ? 'dot' : ''}" style="background:${it.color}${it.dash ? ';background:repeating-linear-gradient(90deg,' + it.color + ' 0 4px,transparent 4px 7px)' : ''}"></i>${it.name}</span>`).join('');
    return div;
  }

  /**
   * Value vs effort scatter with quadrant lines.
   * points: [{ x, y, label, color, tip }]
   */
  function quadrant(container, points, o) {
    const W = o.width || 760, H = o.height || 380, m = { t: 22, r: 24, b: 40, l: 52 };
    const xMax = o.xMax || Math.max(...points.map((p) => p.x)) * 1.1;
    const yMax = o.yMax || 100;
    const X = (v) => m.l + (v / xMax) * (W - m.l - m.r);
    const Y = (v) => H - m.b - (v / yMax) * (H - m.t - m.b);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': o.label || 'Scatter' });
    niceTicks(0, yMax).forEach((t) => {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: 'gridline' }, svg);
      el('text', { x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end' }, svg).textContent = t;
    });
    niceTicks(0, xMax).forEach((t) => { el('text', { x: X(t), y: H - m.b + 16, 'text-anchor': 'middle' }, svg).textContent = t; });
    el('line', { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), class: 'axis' }, svg);
    el('line', { x1: X(o.xCut), x2: X(o.xCut), y1: m.t, y2: H - m.b, stroke: color('ink-3'), 'stroke-dasharray': '4 4' }, svg);
    el('line', { x1: m.l, x2: W - m.r, y1: Y(o.yCut), y2: Y(o.yCut), stroke: color('ink-3'), 'stroke-dasharray': '4 4' }, svg);
    const q = [['Build or promote now', m.l + 6, m.t - 6, 'start'], ['Strategic bet', W - m.r - 6, m.t - 6, 'end'], ['Quick extra', m.l + 6, H - m.b - 6, 'start'], ['Deprioritize', W - m.r - 6, H - m.b - 6, 'end']];
    q.forEach(([t, x, y, a]) => { el('text', { x, y, 'text-anchor': a, style: 'font-weight:600' }, svg).textContent = t; });
    el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = o.xTitle || '';
    const yt = el('text', { x: 14, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(m.t + H - m.b) / 2})` }, svg); yt.textContent = o.yTitle || '';
    // Direct labels with simple collision avoidance: skip a label that would overlap one already placed.
    const placed = [];
    [...points].sort((a, b) => b.y - a.y).forEach((p) => {
      const right = X(p.x) > W - m.r - 150;
      const w = p.label.length * 6.2, x0 = right ? X(p.x) - 9 - w : X(p.x) + 9, y0 = Y(p.y) - 6;
      const box = { x0, x1: x0 + w, y0, y1: y0 + 12 };
      const hit = placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 + 2 && box.y1 > b.y0 - 2);
      if (!hit) { placed.push(box); el('text', { x: right ? X(p.x) - 9 : X(p.x) + 9, y: Y(p.y) + 4, 'text-anchor': right ? 'end' : 'start', class: 'ink' }, svg).textContent = p.label; }
    });
    points.forEach((p) => {
      const c = el('circle', { cx: X(p.x), cy: Y(p.y), r: 6, fill: p.color, stroke: color('panel'), 'stroke-width': 2 }, svg);
      const h = el('circle', { cx: X(p.x), cy: Y(p.y), r: 14, fill: 'transparent' }, svg);
      h.addEventListener('mousemove', (e) => showTip(p.tip, e));
      h.addEventListener('mouseleave', hideTip);
      void c;
    });
    container.appendChild(svg);
  }

  /** Diverging horizontal bars around zero, for sentiment from -1 to 1. rows: [{ label, value, note }] */
  function diverging(container, rows, o = {}) {
    const W = o.width || 760, rowH = 34, m = { t: 22, r: 60, b: 8, l: 170 };
    const H = m.t + rows.length * rowH + m.b;
    const X = (v) => m.l + ((v + 1) / 2) * (W - m.l - m.r);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': o.label || 'Sentiment by audience' });
    [-1, -0.5, 0, 0.5, 1].forEach((t) => {
      el('line', { x1: X(t), x2: X(t), y1: m.t - 4, y2: H - m.b, class: t === 0 ? 'axis' : 'gridline' }, svg);
      el('text', { x: X(t), y: 12, 'text-anchor': 'middle' }, svg).textContent = t === -1 ? '-1 negative' : t === 1 ? '+1 positive' : t;
    });
    rows.forEach((r, i) => {
      const y = m.t + i * rowH + 8;
      el('text', { x: m.l - 10, y: y + 13, 'text-anchor': 'end', class: 'ink', style: 'font-weight:600' }, svg).textContent = r.label;
      const x0 = X(0), x1 = X(r.value);
      const neg = r.value < 0;
      const w = Math.max(2, Math.abs(x1 - x0));
      el('rect', { x: neg ? x1 : x0, y, width: w, height: 18, rx: 4, fill: neg ? color('neg') : color('a') }, svg);
      el('text', { x: neg ? x1 - 6 : x0 + w + 6, y: y + 13, 'text-anchor': neg ? 'end' : 'start', class: 'ink', style: 'font-weight:650' }, svg).textContent = (r.value > 0 ? '+' : '') + r.value.toFixed(2);
      const h = el('rect', { x: m.l, y: y - 6, width: W - m.l - m.r, height: rowH - 2, fill: 'transparent' }, svg);
      h.addEventListener('mousemove', (e) => showTip(`<b>${r.label}</b><br>${r.note}`, e));
      h.addEventListener('mouseleave', hideTip);
    });
    container.appendChild(svg);
  }

  root.Charts = { lineChart, quadrant, diverging, legend, color, showTip, hideTip };
})(window);
