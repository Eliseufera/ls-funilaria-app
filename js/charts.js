/* LS — gráficos SVG leves */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;

  function niceMax(v) {
    if (!(v > 0)) return 100;
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / pow;
    let m;
    if (n <= 1) m = 1; else if (n <= 2) m = 2; else if (n <= 2.5) m = 2.5; else if (n <= 5) m = 5; else m = 10;
    return m * pow;
  }

  function bars(opts) {
    const labels = opts.labels || [];
    const values = (opts.values || []).map((v) => U.num(v));
    const W = 320, H = opts.height || 150;
    const left = 8, right = 8, top = 22, bottom = 24;
    const plotW = W - left - right, plotH = H - top - bottom;
    const max = niceMax(Math.max(...values, 0));
    const n = Math.max(labels.length, 1);
    const step = plotW / n;
    const bw = Math.min(34, step * 0.56);
    const color = opts.color || '#f2c230';
    let s = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${U.esc(opts.title || 'Gráfico de barras')}" style="display:block;color:var(--muted);overflow:visible">`;
    // linhas de grade
    for (let i = 0; i <= 3; i++) {
      const y = top + (plotH * i) / 3;
      s += `<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="currentColor" stroke-opacity="${i === 3 ? 0.28 : 0.12}" stroke-width="1"/>`;
      const val = max * (1 - i / 3);
      if (opts.gridLabels !== false) s += `<text x="${left}" y="${y - 4}" font-size="8.5" fill="currentColor" opacity=".62">${opts.money ? U.BRLk(val) : U.n0(val)}</text>`;
    }
    values.forEach((v, i) => {
      const cx = left + step * i + step / 2;
      const h = Math.max(0, (v / max) * plotH);
      const x = cx - bw / 2, y = top + plotH - h;
      if (v > 0) {
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h, 2).toFixed(1)}" rx="4" fill="${color}"><title>${U.esc(labels[i] || '')}: ${U.BRL(v)}</title></rect>`;
        if (opts.showValues !== false) {
          s += `<text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor" opacity=".9">${U.BRLk(v)}</text>`;
        }
      }
      s += `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity=".75">${U.esc(labels[i] || '')}</text>`;
    });
    s += '</svg>';
    return s;
  }

  function grouped(opts) {
    const labels = opts.labels || [];
    const series = opts.series || [];
    const W = 320, H = opts.height || 170;
    const left = 8, right = 8, top = 22, bottom = 26;
    const plotW = W - left - right, plotH = H - top - bottom;
    const all = [];
    series.forEach((sr) => (sr.values || []).forEach((v) => all.push(U.num(v))));
    const max = niceMax(Math.max(...all, 0));
    const n = Math.max(labels.length, 1);
    const step = plotW / n;
    const k = series.length || 1;
    const gap = 3;
    const bw = Math.min(18, (step * 0.72 - gap * (k - 1)) / k);
    let s = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${U.esc(opts.title || 'Gráfico comparativo')}" style="display:block;color:var(--muted);overflow:visible">`;
    for (let i = 0; i <= 3; i++) {
      const y = top + (plotH * i) / 3;
      s += `<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="currentColor" stroke-opacity="${i === 3 ? 0.28 : 0.12}" stroke-width="1"/>`;
      const val = max * (1 - i / 3);
      if (opts.gridLabels !== false) s += `<text x="${left}" y="${y - 4}" font-size="8.5" fill="currentColor" opacity=".62">${U.BRLk(val)}</text>`;
    }
    labels.forEach((lab, i) => {
      const cx = left + step * i + step / 2;
      const groupW = bw * k + gap * (k - 1);
      series.forEach((sr, j) => {
        const v = U.num((sr.values || [])[i]);
        const h = Math.max(0, (v / max) * plotH);
        const x = cx - groupW / 2 + j * (bw + gap);
        const y = top + plotH - h;
        if (v > 0) {
          s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h, 2).toFixed(1)}" rx="3.5" fill="${sr.color}"><title>${U.esc(sr.name)} — ${U.esc(lab)}: ${U.BRL(v)}</title></rect>`;
        }
      });
      s += `<text x="${cx.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity=".75">${U.esc(lab)}</text>`;
    });
    s += '</svg>';
    return s;
  }

  function legend(items) {
    return `<div class="chart-legend">${items.map((it) => `<span><i style="background:${it.color}"></i>${U.esc(it.name)}</span>`).join('')}</div>`;
  }

  LP.charts = { bars, grouped, legend, niceMax };
})();
