/* LS — componentes de interface (sheets, modais, toasts, lightbox, helpers) */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;

  const ui = {};

  ui.icon = LP.icon;

  ui.toast = function (msg, type = 'ok', ms = 3200) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const ico = type === 'ok' ? 'checkCircle' : type === 'error' ? 'alert' : type === 'warn' ? 'alert' : 'info';
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span class="toast-ic">${LP.icon(ico, 18)}</span><span>${e(msg)}</span>`;
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstChild);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 260);
    }, ms);
  };

  /* ---------- Sheet (bottom sheet no celular, diálogo no desktop) ---------- */
  ui.sheet = function (opts = {}) {
    const root = document.getElementById('sheet-root');
    if (!root) return null;
    const title = opts.title ? `<h3>${e(opts.title)}</h3>` : '';
    const sub = opts.subtitle ? `<p>${e(opts.subtitle)}</p>` : '';
    root.innerHTML = `
      <div class="overlay sheet-overlay" onclick="if(event.target===this) LP.ui.closeSheet()">
        <div class="sheet ${opts.wide ? 'sheet-wide' : ''} ${opts.className || ''}" role="dialog" aria-modal="true" aria-label="${e(opts.title || 'Janela')}">
          <div class="sheet-grab" aria-hidden="true"></div>
          <div class="sheet-head">
            <div class="sheet-head-txt">${title}${sub}</div>
            <button type="button" class="icon-btn ghost sheet-x" aria-label="Fechar" onclick="LP.ui.closeSheet()">${LP.icon('x', 20)}</button>
          </div>
          <div class="sheet-body">${opts.body || ''}</div>
          ${opts.footer ? `<div class="sheet-foot">${opts.footer}</div>` : ''}
        </div>
      </div>`;
    document.body.classList.add('no-scroll');
    ui._sheetOpts = opts;
    requestAnimationFrame(() => {
      const ov = root.querySelector('.overlay');
      if (ov) ov.classList.add('show');
      const sheet = root.querySelector('.sheet');
      if (sheet) sheet.classList.add('show');
    });
    if (typeof opts.onOpen === 'function') {
      setTimeout(() => {
        try { opts.onOpen(root.querySelector('.sheet')); } catch (err) { console.warn(err); }
      }, 30);
    }
    return root.querySelector('.sheet');
  };

  ui.closeSheet = function () {
    const root = document.getElementById('sheet-root');
    if (!root) return;
    const opts = ui._sheetOpts || {};
    root.innerHTML = '';
    ui._sheetOpts = null;
    document.body.classList.remove('no-scroll');
    if (typeof opts.onClose === 'function') {
      try { opts.onClose(); } catch (err) { /* ignora */ }
    }
  };

  /* ---------- Confirmação (Promise<boolean>) ---------- */
  ui.confirm = function (opts = {}) {
    return new Promise((resolve) => {
      const root = document.getElementById('modal-root');
      if (!root) return resolve(false);
      ui._confirmResolve = resolve;
      const danger = !!opts.danger;
      const icon = opts.icon || (danger ? 'alert' : 'help');
      root.innerHTML = `
        <div class="overlay modal-overlay show" onclick="if(event.target===this) LP.ui._confirmAnswer(false)">
          <div class="dialog" role="alertdialog" aria-modal="true" aria-label="${e(opts.title || 'Confirmar')}">
            <div class="dialog-ico ${danger ? 'danger' : ''}">${LP.icon(icon, 24)}</div>
            <h3>${e(opts.title || 'Confirmar')}</h3>
            <p>${String(opts.message || '').replace(/\n/g, '<br>')}</p>
            <div class="dialog-actions">
              <button type="button" class="btn btn-soft" onclick="LP.ui._confirmAnswer(false)">${e(opts.cancelText || 'Cancelar')}</button>
              <button type="button" class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'}" onclick="LP.ui._confirmAnswer(true)">${e(opts.confirmText || 'Confirmar')}</button>
            </div>
          </div>
        </div>`;
    });
  };
  ui._confirmAnswer = function (val) {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('no-scroll');
    const r = ui._confirmResolve;
    ui._confirmResolve = null;
    if (typeof r === 'function') r(!!val);
  };

  /* ---------- Lightbox ---------- */
  ui.lightbox = function (src, caption = '') {
    const root = document.getElementById('lightbox-root');
    if (!root || !src) return;
    root.innerHTML = `
      <div class="overlay lightbox-overlay show" onclick="LP.ui.closeLightbox()">
        <button type="button" class="icon-btn lightbox-x" aria-label="Fechar foto">${LP.icon('x', 22)}</button>
        <figure class="lightbox-fig" onclick="event.stopPropagation()">
          <img src="${src}" alt="${e(caption || 'Foto')}">
          ${caption ? `<figcaption>${e(caption)}</figcaption>` : ''}
        </figure>
      </div>`;
    document.body.classList.add('no-scroll');
  };
  ui.closeLightbox = function () {
    const root = document.getElementById('lightbox-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('no-scroll');
  };

  /* ---------- Imagens ---------- */
  ui.compressImage = function (file, opts = {}) {
    const maxSide = opts.maxSide || 1200;
    const quality = opts.quality != null ? opts.quality : 0.72;
    const mime = opts.mime || 'image/jpeg';
    const bg = opts.bg === undefined ? '#ffffff' : opts.bg;
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || '')) return reject(new Error('Escolha um arquivo de imagem.'));
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            const sc = Math.min(1, maxSide / Math.max(w, h));
            w = Math.max(1, Math.round(w * sc)); h = Math.max(1, Math.round(h * sc));
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const x = c.getContext('2d');
            if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
            x.drawImage(img, 0, 0, w, h);
            resolve(c.toDataURL(mime, quality));
          } catch (err) { reject(err); }
        };
        img.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'));
        img.src = fr.result;
      };
      fr.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
      fr.readAsDataURL(file);
    });
  };

  ui.readTextFile = function (file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
      fr.readAsText(file);
    });
  };

  ui.pickFile = function (accept, cb) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept || '*/*';
    inp.style.display = 'none';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (f) cb(f);
    };
    document.body.appendChild(inp);
    inp.click();
  };

  /* ---------- Componentes visuais reutilizáveis ---------- */
  ui.statusPill = function (status) {
    const m = LP.calc.statusMeta(status);
    return `<span class="pill status" style="background:${m.bg};color:${m.color}"><i></i>${e(m.label)}</span>`;
  };

  ui.plateChip = function (plate) {
    const p = U.fmtPlate(plate || '');
    if (!p) return '<span class="plate plate-empty">SEM PLACA</span>';
    return `<span class="plate">${e(p)}</span>`;
  };

  ui.avatar = function (name, size = 36) {
    const n = String(name || '?').trim() || '?';
    const bg = U.avatarColor(n);
    return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.max(10, Math.round(size * 0.36))}px;background:${bg}">${e(U.initials(n))}</span>`;
  };

  ui.priorityChip = function (p) {
    const meta = (LP.defaults.PRIORITIES || {})[p] || LP.defaults.PRIORITIES.normal;
    if (!p || p === 'normal') return '';
    return `<span class="pill priority" style="color:${meta.color};background:color-mix(in srgb, ${meta.color} 13%, transparent)">${LP.icon('flag', 11)} ${e(meta.label)}</span>`;
  };

  ui.empty = function (opts = {}) {
    return `<div class="empty">
      <div class="empty-ic">${LP.icon(opts.icon || 'sparkles', 26)}</div>
      <h4>${e(opts.title || 'Nada por aqui')}</h4>
      ${opts.text ? `<p>${e(opts.text)}</p>` : ''}
      ${opts.action || ''}
    </div>`;
  };

  ui.balanceChip = function (job) {
    const t = LP.calc.jobTotals(job);
    if (t.total <= 0) return '<span class="pill neutral">Sem valor</span>';
    if (t.balance <= 0.009) return `<span class="pill paid">${LP.icon('checkCircle', 12)} Pago</span>`;
    if (t.paid > 0) return `<span class="pill partial">Saldo ${U.BRL(t.balance)}</span>`;
    return `<span class="pill unpaid">Em aberto</span>`;
  };

  ui.promiseChip = function (job) {
    if (!job.promisedDate || !['aprovado', 'peca', 'funilaria', 'pintura', 'montagem', 'pronto'].includes(job.status)) return '';
    const d = U.daysUntil(job.promisedDate);
    if (d < 0) return `<span class="pill late">${LP.icon('clock', 12)} Atrasado ${Math.abs(d)}d</span>`;
    if (d === 0) return `<span class="pill due-today">${LP.icon('clock', 12)} Entrega hoje</span>`;
    if (d === 1) return `<span class="pill due-soon">Entrega amanhã</span>`;
    if (d <= 3) return `<span class="pill due-soon">Entrega em ${d} dias</span>`;
    return `<span class="pill neutral">${LP.icon('calendar', 12)} ${U.fmtDateShort(job.promisedDate)}</span>`;
  };

  ui.docIcon = function (kind, size = 18) {
    return LP.icon(kind, size);
  };

  LP.ui = ui;
})();
