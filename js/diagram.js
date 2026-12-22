/* LS — diagrama interativo do carro (vista superior) */
(function () {
  const LP = window.LP = window.LP || {};

  const BASE = 'M 90 28 C 68 28 58 40 54 60 L 44 116 C 38 150 34 190 34 232 L 34 350 C 34 410 42 452 56 486 C 64 514 80 534 104 536 L 256 536 C 280 534 296 514 304 486 C 318 452 326 410 326 350 L 326 232 C 326 190 322 150 316 116 L 306 60 C 302 40 292 28 270 28 Z';

  const panels = [
    { id: 'paradiante', name: 'Para-choque dianteiro', d: 'M 64 38 Q 96 22 180 22 Q 264 22 296 38 L 304 64 Q 252 52 180 52 Q 108 52 56 64 Z', label: { x: 180, y: 43, size: 8.6 }, badge: [244, 39] },
    { id: 'capo', name: 'Capô', d: 'M 88 68 Q 132 58 180 58 Q 228 58 272 68 L 284 162 Q 232 174 180 174 Q 128 174 76 162 Z', label: { x: 180, y: 112, size: 12.5 }, badge: [240, 86] },
    { id: 'farol-e', name: 'Farol esquerdo', d: 'M 54 64 Q 62 60 72 60 L 82 70 L 80 88 Q 62 86 50 80 Z', badge: [66, 75] },
    { id: 'farol-d', name: 'Farol direito', d: 'M 306 64 Q 298 60 288 60 L 278 70 L 280 88 Q 298 86 310 80 Z', badge: [294, 75] },
    { id: 'paralama-d-e', name: 'Paralama dianteiro esquerdo', d: 'M 56 92 Q 44 132 39 178 L 37 228 L 80 228 L 86 178 L 84 102 Q 70 92 56 92 Z', label: { x: 59, y: 162, rot: -90, size: 8.2, text: 'Paralama diant. E' }, badge: [64, 210] },
    { id: 'paralama-d-d', name: 'Paralama dianteiro direito', d: 'M 304 92 Q 316 132 321 178 L 323 228 L 280 228 L 274 178 L 276 102 Q 290 92 304 92 Z', label: { x: 301, y: 162, rot: 90, size: 8.2, text: 'Paralama diant. D' }, badge: [296, 210] },
    { id: 'retrovisor-e', name: 'Retrovisor esquerdo (capa)', d: 'M 48 210 L 30 210 Q 18 212 18 221 Q 20 232 32 230 L 48 230 Z', badge: [32, 220] },
    { id: 'retrovisor-d', name: 'Retrovisor direito (capa)', d: 'M 312 210 L 330 210 Q 342 212 342 221 Q 340 232 328 230 L 312 230 Z', badge: [328, 220] },
    { id: 'porta-d-e', name: 'Porta dianteira esquerda', d: 'M 80 238 L 80 322 L 38 322 Q 33 286 35 242 L 50 236 Z', label: { x: 55, y: 280, rot: -90, size: 8.6, text: 'Porta dianteira E' }, badge: [67, 300] },
    { id: 'porta-d-d', name: 'Porta dianteira direita', d: 'M 280 238 L 280 322 L 322 322 Q 327 286 325 242 L 310 236 Z', label: { x: 305, y: 280, rot: 90, size: 8.6, text: 'Porta dianteira D' }, badge: [293, 300] },
    { id: 'porta-t-e', name: 'Porta traseira esquerda', d: 'M 80 328 L 80 412 L 40 412 Q 34 370 37 328 Z', label: { x: 55, y: 370, rot: -90, size: 8.6, text: 'Porta traseira E' }, badge: [67, 392] },
    { id: 'porta-t-d', name: 'Porta traseira direita', d: 'M 280 328 L 280 412 L 320 412 Q 326 370 323 328 Z', label: { x: 305, y: 370, rot: 90, size: 8.6, text: 'Porta traseira D' }, badge: [293, 392] },
    { id: 'lateral-t-e', name: 'Lateral traseira esquerda', d: 'M 80 418 L 82 482 Q 72 498 60 490 Q 46 462 42 418 Z', label: { x: 59, y: 454, rot: -90, size: 8, text: 'Lateral traseira E' }, badge: [64, 484] },
    { id: 'lateral-t-d', name: 'Lateral traseira direita', d: 'M 280 418 L 278 482 Q 288 498 300 490 Q 314 462 318 418 Z', label: { x: 301, y: 454, rot: 90, size: 8, text: 'Lateral traseira D' }, badge: [296, 484] },
    { id: 'teto', name: 'Teto', d: 'M 80 238 Q 130 248 180 248 Q 230 248 280 238 L 280 352 Q 230 362 180 362 Q 130 362 80 352 Z', label: { x: 180, y: 334, size: 12.5 }, badge: [238, 266] },
    { id: 'tampa', name: 'Tampa traseira / porta-malas', d: 'M 88 416 Q 130 406 180 406 Q 230 406 272 416 L 278 476 Q 232 488 180 488 Q 128 488 82 476 Z', label: { x: 180, y: 447, size: 11.5, text: 'Tampa traseira' }, badge: [238, 470] },
    { id: 'lanterna-e', name: 'Lanterna esquerda', d: 'M 56 474 Q 68 488 80 490 L 78 504 Q 58 502 48 488 Z', badge: [66, 492] },
    { id: 'lanterna-d', name: 'Lanterna direita', d: 'M 304 474 Q 292 488 280 490 L 282 504 Q 302 502 312 488 Z', badge: [294, 492] },
    { id: 'paratraseiro', name: 'Para-choque traseiro', d: 'M 60 498 Q 110 510 180 510 Q 250 510 300 498 L 292 524 Q 250 540 180 540 Q 110 540 68 524 Z', label: { x: 180, y: 525, size: 8.6 }, badge: [252, 516] }
  ];
  const byId = {};
  panels.forEach((p) => { byId[p.id] = p; });

  const PAL = {
    light: { body: '#dde4eb', panel: '#f8fafc', line: '#9aa7b4', text: '#5e6b78', sel: '#f5c93b', selLine: '#9b7400', selText: '#231900', glass: '#c8d3df', tire: '#1d232b', rim: '#8b97a4', shadow: 'rgba(15,23,32,.13)', badgeBg: '#151a20', badgeTx: '#ffd75e' },
    dark: { body: '#232b35', panel: '#2a3440', line: '#465465', text: '#a7b4c2', sel: '#f2c230', selLine: '#ffe08a', selText: '#1a1405', glass: '#151c24', tire: '#0a0e13', rim: '#5d6b7a', shadow: 'rgba(0,0,0,.38)', badgeBg: '#0c1015', badgeTx: '#ffd75e' }
  };

  function countOf(marks, id) {
    if (!marks) return 0;
    const v = marks[id];
    if (Array.isArray(v)) return v.length;
    if (typeof v === 'number') return v;
    if (v && typeof v === 'object') return +v.count || (Array.isArray(v.items) ? v.items.length : 0);
    return 0;
  }

  /**
   * Gera o SVG do carro.
   * opts: { marks, interactive, dark, onclick, mini, showLabels }
   */
  function svg(opts = {}) {
    const marks = opts.marks || {};
    const dark = !!opts.dark;
    const P = dark ? PAL.dark : PAL.light;
    const interactive = !!opts.interactive;
    const onclick = opts.onclick || (interactive ? 'LP.actions.panelTap' : '');
    const showLabels = opts.showLabels !== false && !opts.mini;
    const minFont = opts.mini ? 0.8 : 1;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 560" class="car-svg${interactive ? ' interactive' : ''}" role="${interactive ? 'group' : 'img'}" aria-label="Diagrama do carro — toque em uma peça para adicionar serviços" style="display:block;width:100%;height:auto;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;user-select:none;-webkit-user-select:none">`;
    s += `<ellipse cx="180" cy="538" rx="148" ry="11" fill="${P.shadow}"/>`;
    // pneus
    s += `<g pointer-events="none">`;
    for (const [x, y] of [[21, 142], [309, 142], [21, 362], [309, 362]]) {
      s += `<rect x="${x}" y="${y}" width="30" height="68" rx="11" fill="${P.tire}"/><rect x="${x + 8}" y="${y + 9}" width="8" height="50" rx="4" fill="${P.rim}" opacity=".55"/>`;
    }
    s += `</g>`;
    // base do carro
    s += `<path d="${BASE}" fill="${P.body}" stroke="${P.line}" stroke-width="1.4" pointer-events="none"/>`;
    // vidros (não clicáveis)
    s += `<g pointer-events="none">`;
    s += `<path d="M 88 180 Q 132 190 180 190 Q 228 190 272 180 L 284 232 Q 232 242 180 242 Q 128 242 76 232 Z" fill="${P.glass}" stroke="${P.line}" stroke-width="1.2"/>`;
    s += `<path d="M 82 365 Q 130 371 180 371 Q 230 371 278 365 L 280 407 Q 230 400 180 400 Q 130 400 80 407 Z" fill="${P.glass}" stroke="${P.line}" stroke-width="1.2"/>`;
    s += `</g>`;
    // painéis
    for (const p of panels) {
      const c = countOf(marks, p.id);
      const sel = c > 0;
      const fill = sel ? P.sel : P.panel;
      const stroke = sel ? P.selLine : P.line;
      const txt = sel ? P.selText : P.text;
      const clickAttr = onclick ? ` onclick="${onclick}('${p.id}', event)"` : '';
      s += `<g class="car-hit" data-panel="${p.id}"${clickAttr} style="${onclick ? 'cursor:pointer' : ''}">`;
      s += `<path class="shape" d="${p.d}" fill="${fill}" stroke="${stroke}" stroke-width="${sel ? 1.9 : 1.3}" stroke-linejoin="round"/>`;
      if (!sel) {
        // highlight sutil para indicar que é clicável
        s += `<path d="${p.d}" fill="transparent" stroke="transparent" stroke-width="0" pointer-events="all"/>`;
      }
      if (showLabels && p.label) {
        const L = p.label;
        const size = L.size * minFont;
        const tr = L.rot ? ` transform="rotate(${L.rot} ${L.x} ${L.y})"` : '';
        s += `<text x="${L.x}" y="${L.y}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="${txt}" pointer-events="none"${tr}>${L.text || p.name}</text>`;
      }
      if (sel) {
        const [bx, by] = p.badge;
        s += `<circle cx="${bx}" cy="${by}" r="10.5" fill="${P.badgeBg}" stroke="${P.sel}" stroke-width="1.6" pointer-events="none"/>`;
        s += `<text x="${bx}" y="${by + 0.5}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="800" fill="${P.badgeTx}" pointer-events="none">${c}</text>`;
      }
      s += `</g>`;
    }
    // detalhe do teto solar (não clicável, deixa o clique passar para o teto)
    s += `<rect x="146" y="258" width="68" height="44" rx="10" fill="${P.glass}" stroke="${P.line}" stroke-width="1.2" pointer-events="none"/>`;
    s += `</svg>`;
    return s;
  }

  LP.diagram = { panels, byId, svg, countOf, BASE };
})();
