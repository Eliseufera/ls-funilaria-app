/* LS — orçamentos/OS, pátio, detalhe e editor */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const C = LP.calc;
  LP.views = LP.views || {};

  const FUEL_LEVELS = ['Reserva', '1/4', '1/2', '3/4', 'Cheio'];

  const JOB_FILTERS = [
    { id: 'todos', label: 'Todos', fn: () => true },
    { id: 'orcamentos', label: 'Orçamentos', fn: (j) => ['orcamento', 'enviado'].includes(j.status) },
    { id: 'enviado', label: 'Aguard. aprovação', fn: (j) => j.status === 'enviado' },
    { id: 'patio', label: 'Na oficina', fn: (j) => C.isShopStatus(j.status) },
    { id: 'pronto', label: 'Prontos', fn: (j) => j.status === 'pronto' },
    { id: 'entregue', label: 'Entregues', fn: (j) => j.status === 'entregue' },
    { id: 'recusado', label: 'Recusados', fn: (j) => j.status === 'recusado' }
  ];
  LP.views.JOB_FILTERS = JOB_FILTERS;

  function sizeLabel(id) {
    const s = (LP.defaults.SIZES || []).find((x) => x.id === id);
    return s ? s.label : 'Hatch';
  }

  function toast(msg, type) { LP.ui.toast(msg, type || 'ok'); }

  /* ============================================================
   *  MÓDULO 2 · Ficha técnica de tinta e colorimetria (uso interno)
   *  Campos (todos opcionais): paintCode, paintManufacturer, paintNotes
   *  Ficam na OS (histórico) e no veículo (ficha atual).
   * ============================================================ */
  const PAINT_BRANDS = ['Wanda', 'PPG', 'Sherwin-Williams', 'Lazzuril', 'Sikkens', 'BASF', 'Axalta', 'Outro'];
  const paintHas = (o) => !!(o && (o.paintCode || o.paintManufacturer || o.paintNotes));
  function paintBrandOptions(selected) {
    const sel = selected || '';
    const list = !sel || PAINT_BRANDS.includes(sel) ? PAINT_BRANDS : PAINT_BRANDS.concat([sel]);
    return `<option value="">Selecionar</option>${list.map((m) => `<option value="${e(m)}" ${sel === m ? 'selected' : ''}>${e(m)}</option>`).join('')}`;
  }
  function paintHistory(state, vehicleId, exceptId) {
    return (state.jobs || [])
      .filter((j) => j.vehicleId === vehicleId && j.id !== exceptId && paintHas(j))
      .sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));
  }
  function paintLine(o) {
    const p = [];
    if (o.paintManufacturer) p.push(e(o.paintManufacturer));
    if (o.paintCode) p.push('cor ' + e(o.paintCode));
    return p.join(' · ');
  }
  function paintCardHTML(state, v, job, isNew) {
    if (!v || !v.id) return '';
    const hist = paintHistory(state, v.id, job ? job.id : '');
    const base = paintHas(v) ? v : (hist[0] || null);
    if (!base) return '';
    return `
      <div class="paint-card ${isNew ? 'alert' : ''}">
        <div class="paint-head">${ico('droplet', 16)} <b>${isNew ? 'Atenção: este veículo já tem ficha de tinta' : 'Ficha de tinta deste veículo'}</b><span class="paint-tag">${ico('lock', 11)} Uso interno</span></div>
        <div class="paint-grid">
          <div><small>Código da cor original</small><b>${e(base.paintCode || '—')}</b></div>
          <div><small>Fabricante da tinta</small><b>${e(base.paintManufacturer || '—')}</b></div>
        </div>
        ${base.paintNotes ? `<div class="paint-notes"><small>Acerto de tonalidade</small><p>${e(base.paintNotes)}</p></div>` : ''}
        ${hist.length ? `<details class="paint-hist"><summary>Histórico de tinta deste veículo (${hist.length} ${hist.length === 1 ? 'OS anterior' : 'OS anteriores'})</summary>
          ${hist.slice(0, 8).map((j) => `<div class="paint-hist-row"><div><b>OS nº ${e(j.number)}</b> <span>${U.fmtDate(j.createdDate)}</span></div><div>${paintLine(j) || '—'}</div>${j.paintNotes ? `<p>${e(j.paintNotes)}</p>` : ''}</div>`).join('')}
        </details>` : ''}
      </div>`;
  }
  function syncPaintInputs() {
    const E = LP.editor; if (!E || !E.job) return;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('ed-paint-code', E.job.paintCode); set('ed-paint-brand', E.job.paintManufacturer); set('ed-paint-notes', E.job.paintNotes);
  }
  LP.views.paint = { BRANDS: PAINT_BRANDS, has: paintHas, history: paintHistory, cardHTML: paintCardHTML, brandOptions: paintBrandOptions, sync: syncPaintInputs };

  /* ============================================================
   *  LISTA DE ORÇAMENTOS E OS
   * ============================================================ */
  function jobRowHTML(job) {
    const state = LP.store.state;
    const c = C.clientOf(state, job.clientId);
    const v = C.vehicleOf(state, job.vehicleId);
    const m = C.statusMeta(job.status);
    const t = C.jobTotals(job);
    const isQuote = ['orcamento', 'enviado'].includes(job.status);
    const iconName = isQuote ? 'file' : job.status === 'entregue' ? 'checkCircle' : job.status === 'recusado' ? 'x' : 'wrench';
    let third = '';
    if (job.status === 'entregue') third = `<span class="job-date">${ico('checkCircle', 12)} Entregue ${U.fmtDateShort(job.deliveredDate)}</span>`;
    else if (isQuote) third = `<span class="job-date">${ico('calendar', 12)} Criado ${U.fmtDateShort(job.createdDate)}</span>`;
    else if (job.promisedDate) third = LP.ui.promiseChip(job);
    const moneySub = t.balance > 0.009 && t.paid > 0.009 ? `Saldo ${U.BRL(t.balance)}` : t.balance > 0.009 && C.isApprovedStatus(job.status) ? 'Em aberto' : t.balance <= 0.009 && t.total > 0 ? 'Pago' : '';
    return `
      <button type="button" class="job-row" onclick="LP.app.go('#/orcamento/${e(job.id)}')">
        <span class="job-ic" style="background:${m.bg};color:${m.color}">${ico(iconName, 19)}</span>
        <span class="job-info">
          <span class="job-line1"><b>${isQuote ? 'Orçamento' : 'OS'} ${e(job.number)}</b><span class="job-veh">${v.type === 'motorcycle' ? 'Moto · ' : ''}${e((v.brand ? v.brand + ' ' : '') + (v.model || 'Veículo'))}</span>${LP.ui.priorityChip(job.priority)}</span>
          <span class="job-line2"><span class="job-client">${e(c.name)}</span>${v.plate ? LP.ui.plateChip(v.plate) : ''}${third}</span>
        </span>
        <span class="job-status">${LP.ui.statusPill(job.status)}</span>
        <span class="job-money"><b>${U.BRL(t.total)}</b>${moneySub ? `<small class="${t.balance > 0.009 && t.paid > 0.009 ? 'txt-due' : ''}">${moneySub}</small>` : ''}</span>
        <span class="job-chev">${ico('chevronRight', 17)}</span>
      </button>`;
  }

  LP.views.jobsListBody = function () {
    const state = LP.store.state;
    const ui = LP.app.ui;
    const q = ui.q.jobs || '';
    const f = JOB_FILTERS.find((x) => x.id === ui.jobsFilter) || JOB_FILTERS[0];
    if (!JOB_FILTERS.find((x) => x.id === ui.jobsFilter)) ui.jobsFilter = 'todos';
    let jobs = (state.jobs || []).filter((j) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      return U.matches([j.number, c.name, v.model, v.brand, U.fmtPlate(v.plate), v.plate, j.status, C.statusMeta(j.status).label, isNaN(Number(q)) ? '' : (q.trim().startsWith('os') || q.trim().startsWith('orç') ? '' : String(j.number))].join(' '), q);
    });
    jobs = jobs.filter(f.fn);
    const sort = ui.jobsSort || 'recent';
    jobs.sort((a, b) => {
      if (sort === 'value') return C.jobTotals(b).total - C.jobTotals(a).total;
      if (sort === 'client') return String(C.clientOf(state, a.clientId).name || '').localeCompare(String(C.clientOf(state, b.clientId).name || ''), 'pt-BR');
      if (sort === 'promised') {
        const pa = a.promisedDate || '9999-12-31', pb = b.promisedDate || '9999-12-31';
        return pa.localeCompare(pb) || String(b.number).localeCompare(String(a.number));
      }
      return String(b.number).localeCompare(String(a.number));
    });
    if (!jobs.length) {
      const isFiltered = q || (ui.jobsFilter && ui.jobsFilter !== 'todos');
      return LP.ui.empty({
        icon: 'file',
        title: isFiltered ? 'Nenhum resultado' : 'Nenhum orçamento ainda',
        text: isFiltered ? 'Tente outro termo ou toque em “Todos”.' : 'Monte o primeiro orçamento escolhendo os serviços direto no desenho do carro.',
        action: isFiltered
          ? `<button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.clearJobFilters()">${ico('refresh', 15)} Limpar filtros</button>`
          : `<button type="button" class="btn btn-primary btn-sm" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 15)} Novo orçamento</button>`
      });
    }
    return jobs.map(jobRowHTML).join('');
  };

  LP.views.jobs = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const jobs = state.jobs || [];
    const q = ui.q.jobs || '';
    const searchBase = jobs.filter((j) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      return U.matches([j.number, c.name, v.model, v.brand, U.fmtPlate(v.plate), v.plate].join(' '), q);
    });
    const validFilter = JOB_FILTERS.some((x) => x.id === ui.jobsFilter) ? ui.jobsFilter : 'todos';
    ui.jobsFilter = validFilter;
    const chips = JOB_FILTERS.map((f) => {
      const n = searchBase.filter(f.fn).length;
      return `<button type="button" class="chip ${ui.jobsFilter === f.id ? 'on' : ''}" onclick="LP.actions.setJobFilter('${f.id}')">${e(f.label)}<span class="chip-n">${n}</span></button>`;
    }).join('');
    const sorts = [['recent', 'Mais recentes'], ['promised', 'Prazo de entrega'], ['value', 'Maior valor'], ['client', 'Cliente A–Z']];
    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Orçamentos &amp; Ordens de serviço</h2>
            <p>${jobs.length} ${jobs.length === 1 ? 'registro' : 'registros'} · orçamentos, carros na oficina e histórico de entregas</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.app.go('#/patio')">${ico('kanban', 16)} Pátio</button>
            <button type="button" class="btn btn-primary" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 17)} Novo orçamento</button>
          </div>
        </div>
        <div class="card card-flush list-card">
          <div class="filter-chips" role="tablist" aria-label="Filtrar por situação">${chips}</div>
          <div class="list-tools">
            <div class="search-field">${ico('search', 17)}<input id="q-jobs" type="search" placeholder="Buscar por nº, cliente, placa ou veículo..." value="${e(q)}" autocomplete="off" oninput="LP.app.onFilterInput('jobs', this.value, 'q-jobs')"></div>
            <select class="select select-sm sort-select" aria-label="Ordenar" onchange="LP.actions.setJobSort(this.value)">
              ${sorts.map(([v, l]) => `<option value="${v}" ${(ui.jobsSort || 'recent') === v ? 'selected' : ''}>Ordenar: ${l}</option>`).join('')}
            </select>
          </div>
          <div id="jobs-list" class="job-list">${LP.views.jobsListBody()}</div>
        </div>
      </div>`;
  };

  /* ============================================================
   *  PÁTIO (KANBAN)
   * ============================================================ */
  LP.views.patio = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const today = U.todayISO();
    const jobs = state.jobs || [];
    const patioFilter = LP.app.ui.patioFilter || 'todos';
    const shop = jobs.filter((j) => C.isShopStatus(j.status));
    const visibleShop = patioFilter === 'peca' ? shop.filter((j) => j.status === 'peca') : patioFilter === 'todos' ? shop : [];
    const waitingApproval = patioFilter === 'aprovacao' ? jobs.filter((j) => j.status === 'enviado') : [];
    const totalShop = U.sum(visibleShop, (j) => C.jobTotals(j).total);

    const cols = C.SHOP_STAGES.map((st) => {
      const m = C.statusMeta(st);
      const list = visibleShop.filter((j) => j.status === st).sort((a, b) => String(a.promisedDate || '9999').localeCompare(String(b.promisedDate || '9999')));
      const cards = list.map((j) => {
        const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
        const t = C.jobTotals(j);
        const tech = C.techOf(state, j.technicianId);
        const steps = j.steps || [];
        const done = steps.filter((s) => s.done).length;
        const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
        const late = j.promisedDate && j.promisedDate < today;
        const next = C.NEXT[st];
        return `<article class="kcard ${late ? 'late' : ''} ${j.priority === 'urgente' || j.priority === 'alta' ? 'prio' : ''}" onclick="LP.app.go('#/orcamento/${e(j.id)}')" tabindex="0" role="button" onkeydown="if(event.key==='Enter')LP.app.go('#/orcamento/${e(j.id)}')">
          <div class="kcard-top">
            <span class="kcard-veh">${v.type === 'motorcycle' ? 'Moto · ' : ''}${e((v.brand ? v.brand + ' ' : '') + (v.model || 'Veículo'))}</span>
            ${LP.ui.plateChip(v.plate)}
          </div>
          <div class="kcard-client">${e(c.name)}</div>
          <div class="kcard-tags">
            ${j.priority !== 'normal' ? LP.ui.priorityChip(j.priority) : ''}
            ${j.promisedDate ? (late ? `<span class="pill late">${ico('clock', 11)} Atrasado ${Math.abs(U.daysUntil(j.promisedDate))}d</span>` : j.promisedDate === today ? `<span class="pill due-today">${ico('clock', 11)} Entrega hoje</span>` : `<span class="pill neutral">${ico('calendar', 11)} ${U.fmtDateShort(j.promisedDate)}</span>`) : ''}
          </div>
          ${steps.length ? `<div class="kcard-prog"><div class="prog"><i style="width:${pct}%"></i></div><small>${done}/${steps.length} etapas</small></div>` : ''}
          <div class="kcard-foot">
            <span class="kcard-money"><b>${U.BRL(t.total)}</b>${t.balance > 0.009 ? `<small>Saldo ${U.BRL(t.balance)}</small>` : `<small class="txt-ok">Pago</small>`}</span>
            <span class="kcard-right">
              ${tech ? `<span class="kcard-tech" title="${e(tech.name)}">${LP.ui.avatar(tech.name, 26)}</span>` : ''}
              ${next ? `<button type="button" class="k-adv" title="Avançar para ${e(C.statusMeta(next).label)}" onclick="event.stopPropagation();LP.actions.advanceStatus('${e(j.id)}')">${ico('chevronRight', 15)}</button>` : ''}
            </span>
          </div>
        </article>`;
      }).join('');
      return `<div class="kcol" data-stage="${st}">
        <div class="kcol-head" style="--kc:${m.color};--kbg:${m.bg}">
          <span class="kdot"></span>
          <b>${e(m.label)}</b>
          <span class="kcount">${list.length}</span>
        </div>
        <div class="kcol-body">${cards || `<div class="kcol-empty">Nenhum veículo</div>`}</div>
      </div>`;
    }).join('');

    view.innerHTML = `
      <div class="page patio-page">
        <div class="page-head">
          <div>
            <h2>Pátio da oficina</h2>
            <p>${visibleShop.length} ${visibleShop.length === 1 ? 'veículo em serviço' : 'veículos em serviço'} · ${U.BRL(totalShop)} em produção · toque em “›” para avançar a etapa</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.app.go('#/servicos?f=patio')">${ico('list', 16)} Ver em lista</button>
            <button type="button" class="btn btn-primary" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 17)} Novo orçamento</button>
          </div>
        </div>
        <div class="filter-chips patio-quick-filters">
          <button type="button" class="chip ${patioFilter === 'todos' ? 'on' : ''}" onclick="LP.app.ui.patioFilter='todos';LP.app.refresh()">Todos do pátio (${shop.length})</button>
          <button type="button" class="chip ${patioFilter === 'peca' ? 'on' : ''}" onclick="LP.app.ui.patioFilter='peca';LP.app.refresh()">Aguardando peça (${shop.filter(j=>j.status==='peca').length})</button>
          <button type="button" class="chip ${patioFilter === 'aprovacao' ? 'on' : ''}" onclick="LP.app.ui.patioFilter='aprovacao';LP.app.refresh()">Aguardando aprovação (${jobs.filter(j=>j.status==='enviado').length})</button>
        </div>
        ${patioFilter === 'aprovacao' ? `<div class="card patio-waiting-list"><h3>Orçamentos aguardando aprovação</h3>${waitingApproval.length ? waitingApproval.map(j => { const c=C.clientOf(state,j.clientId); const days=Math.max(0,U.diffDays(j.statusChangedAt || j.updatedAt || j.createdAt || j.createdDate,today)); return `<div class="pay-row"><span class="pay-main"><b>OS nº ${e(j.number)} · ${e(c.name || 'Cliente')}</b><small>${e(C.statusMeta(j.status).label)} · há ${days} dia(s) aguardando</small></span><button class="btn btn-soft btn-sm" onclick="LP.app.go('#/orcamento/${e(j.id)}')">Abrir</button></div>`; }).join('') : `<p class="mut">Nenhum orçamento aguardando aprovação.</p>`}</div>` : patioFilter === 'peca' ? `<div class="card patio-waiting-list"><h3>Veículos aguardando peça</h3>${visibleShop.filter(j=>j.status==='peca').length ? visibleShop.filter(j=>j.status==='peca').map(j => { const c=C.clientOf(state,j.clientId); const days=Math.max(0,U.diffDays(j.statusChangedAt || j.updatedAt || j.createdAt || j.createdDate,today)); return `<div class="pay-row"><span class="pay-main"><b>OS nº ${e(j.number)} · ${e(c.name || 'Cliente')}</b><small>Há ${days} dia(s) aguardando peça</small></span><button class="btn btn-soft btn-sm" onclick="LP.app.go('#/orcamento/${e(j.id)}')">Abrir</button></div>`; }).join('') : `<p class="mut">Nenhum veículo aguardando peça.</p>`}</div>` : `<div class="kanban-wrap"><div class="kanban">${cols}</div></div>`}
      </div>`;
  };

  /* ============================================================
   *  DETALHE DA OS / ORÇAMENTO
   * ============================================================ */
  LP.views.jobDetail = function (id) {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const job = C.jobOf(state, id);
    LP.app.ui.detailJobId = id;
    if (!job) {
      view.innerHTML = `<div class="page"><div class="card">${LP.ui.empty({ icon: 'alert', title: 'Registro não encontrado', text: 'Este orçamento ou OS não existe mais.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.app.go('#/servicos')">Ir para Orçamentos & OS</button>` })}</div></div>`;
      return;
    }
    const c = C.clientOf(state, job.clientId);
    const v = C.vehicleOf(state, job.vehicleId);
    const tech = C.techOf(state, job.technicianId);
    const t = C.jobTotals(job);
    const groups = C.itemGroups(job);
    const marks = C.panelMarks(job);
    const isQuote = ['orcamento', 'enviado'].includes(job.status);
    const docKind = C.jobDocTitle(job);
    const q = state.settings.quote || {};
    const validity = U.addDays(job.createdDate || U.todayISO(), U.num(job.validityDays || q.validityDays || 7));
    const paidPct = t.total > 0 ? Math.min(100, Math.round((t.paid / t.total) * 100)) : 0;
    const canPay = C.isApprovedStatus(job.status);
    const appr = job.approval || {};
    const approved = !!job.approvedAt;
    const next = C.NEXT[job.status];
    const baseWarn = LP.doc.baseUrlWarning();

    // --- peças do diagrama (lado) ---
    const panelSide = groups.panels.length ? groups.panels.map((pg) => `
      <div class="pd-panel">
        <button type="button" class="pd-panel-head" onclick="LP.actions.detailPanel('${e(pg.panel.id)}')">
          <span class="pd-dot"></span><b>${e(pg.panel.name)}</b><span class="pd-count">${pg.items.length}</span>${ico('chevronRight', 14)}
        </button>
        <div class="pd-panel-items">
          ${pg.items.map((it) => `<div class="pd-item"><span>${e(it.name)}</span><b>${U.BRL(C.itemTotal(it))}</b></div>`).join('')}
        </div>
      </div>`).join('') : `<div class="pd-empty">${ico('hand', 20)}<p>Nenhuma peça selecionada.</p><button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.editJob('${e(job.id)}')">${ico('edit', 14)} Editar no diagrama</button></div>`;

    // --- grupos de itens (fora do diagrama) ---
    function itemsGroup(title, iconName, list, showUnit) {
      if (!list || !list.length) return '';
      return `<div class="dt-group">
        <div class="dt-group-head">${ico(iconName, 14)} ${e(title)}</div>
        ${list.map((it) => `<div class="dt-row">
          <span class="dt-name">${e(it.name || 'Item')}${showUnit && it.unit ? ` <small>(${e(it.unit)})</small>` : ''}</span>
          <span class="dt-qty">${U.n1(it.qty || 1)} × ${U.BRL(it.price)}</span>
          <span class="dt-cost">custo ${U.BRL(C.itemCost(it))}</span>
          <b class="dt-total">${U.BRL(C.itemTotal(it))}</b>
        </div>`).join('')}
      </div>`;
    }
    const othersHTML = [
      itemsGroup('Outros serviços', 'wrench', groups.services),
      itemsGroup('Peças e materiais', 'box', groups.parts),
      itemsGroup('Insumos do estoque', 'package', groups.products, true),
      itemsGroup('Custos e terceiros', 'cart', groups.fees)
    ].join('');

    // --- etapas ---
    const steps = job.steps || [];
    const stepsDone = steps.filter((s) => s.done).length;
    const stepsHTML = steps.length ? `
      <section class="card detail-card">
        <div class="card-head">
          <div>
            <h3 class="section-title">${ico('checkCircle', 17)} Etapas do serviço</h3>
            <p class="section-sub">Toque para marcar ou desmarcar cada etapa concluída</p>
          </div>
          <span class="pill ${stepsDone === steps.length ? 'paid' : 'neutral'}">${stepsDone} de ${steps.length}</span>
        </div>
        <div class="prog prog-lg"><i style="width:${steps.length ? Math.round((stepsDone / steps.length) * 100) : 0}%"></i></div>
        <div class="step-list">
          ${steps.map((s) => `<button type="button" class="step-row ${s.done ? 'done' : ''}" onclick="LP.actions.toggleStep('${e(job.id)}','${e(s.id)}')">
            <span class="step-check">${s.done ? ico('check', 13) : ''}</span><span>${e(s.label)}</span>
          </button>`).join('')}
        </div>
      </section>` : '';

    // --- fotos ---
    const ph = job.photos || { before: [], after: [] };
    const photoBlock = (kind, title) => {
      const arr = ph[kind] || [];
      if (!arr.length) return '';
      return `<div class="dt-photos-block">
        <div class="dt-photos-title"><b>${title}</b><span class="pill neutral">${arr.length}</span></div>
        <div class="photo-grid">
          ${arr.map((src, i) => `<button type="button" class="photo-thumb" onclick="LP.actions.lightboxJob('${e(job.id)}','${kind}',${i})"><img src="${src}" alt="Foto ${title} ${i + 1}" loading="lazy"></button>`).join('')}
        </div>
      </div>`;
    };
    const hasPhotos = (ph.before && ph.before.length) || (ph.after && ph.after.length);
    const photosHTML = `
      <section class="card detail-card">
        <div class="card-head">
          <div>
            <h3 class="section-title">${ico('camera', 17)} Fotos antes e depois</h3>
            <p class="section-sub">Registro visual do serviço</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.editJob('${e(job.id)}')">${ico('camera', 14)} ${hasPhotos ? 'Gerenciar' : 'Adicionar fotos'}</button>
        </div>
        ${hasPhotos ? `<div class="dt-photos">${photoBlock('before', 'Antes')}${photoBlock('after', 'Depois')}</div>` : `<div class="mini-ok dim">${ico('image', 16)} Nenhuma foto registrada ainda. Adicione fotos de antes e depois em Editar.</div>`}
      </section>`;

    // --- financeiro ---
    const paymentsHTML = (job.payments || []).length ? `
      <div class="pay-list">
        ${[...(job.payments || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((p) => `<div class="pay-row">
          <span class="pay-ic">${ico('check', 13)}</span>
          <span class="pay-main"><b>${U.BRL(p.amount)}</b><small>${U.fmtDate(p.date)} · ${e(p.method || 'Pix')}${p.note ? ' · ' + e(p.note) : ''}</small></span>
          <button type="button" class="icon-mini" title="Emitir recibo" aria-label="Emitir recibo" onclick="LP.actions.printPaymentReceipt('${e(job.id)}','${e(p.id)}')">${ico('printer', 14)}</button>
          <button type="button" class="icon-mini danger" title="Remover pagamento" onclick="LP.actions.removePayment('${e(job.id)}','${e(p.id)}')">${ico('trash', 14)}</button>
        </div>`).join('')}
      </div>` : `<div class="mini-ok dim">${ico('wallet', 15)} Nenhum pagamento registrado.</div>`;

    const finHTML = `
      <section class="card detail-card side-card">
        <div class="fin-hero">
          <small>Total ${isQuote ? 'do orçamento' : 'da OS'}</small>
          <b>${U.BRL(t.total)}</b>
          <span class="pill ${t.balance <= 0.009 ? 'paid' : t.paid > 0 ? 'partial' : 'unpaid'}">${t.balance <= 0.009 ? `${ico('checkCircle', 12)} Quitado` : t.paid > 0 ? `Falta ${U.BRL(t.balance)}` : `${U.BRL(t.balance)} em aberto`}</span>
        </div>
        <div class="fin-bar">
          <div class="fin-bar-lbl"><span>Pago ${U.BRL(t.paid)}</span><span>${paidPct}%</span></div>
          <div class="prog"><i style="width:${paidPct}%"></i></div>
        </div>
        <div class="fin-rows">
          <div><span>Subtotal</span><b>${U.BRL(t.subtotal)}</b></div>
          ${t.discount > 0 ? `<div><span>Desconto</span><b class="neg">− ${U.BRL(t.discount)}</b></div>` : ''}
          <div class="sep"><span>Custo real estimado (interno)</span><b>${U.BRL(t.cost)}</b></div>
          <div><span>Margem líquida estimada (interna)</span><b class="${t.profit >= 0 ? 'pos' : 'neg'}">${U.BRL(t.profit)} <small>(${U.n1(t.margin)}%)</small></b></div>
        </div>
        <div class="fin-terms">
          ${job.payTerms ? `<div>${ico('file', 13)} ${e(job.payTerms)}</div>` : ''}
          <div>${ico('shield', 13)} Garantia de ${U.n0(job.warrantyDays != null ? job.warrantyDays : q.warrantyDays)} dias${isQuote ? ` · Válido até ${U.fmtDate(validity)}` : ''}</div>
        </div>
        ${paymentsHTML}
        ${canPay
          ? `<button type="button" class="btn ${t.balance > 0.009 ? 'btn-primary' : 'btn-soft'} btn-block" onclick="LP.actions.paymentForm('${e(job.id)}')">${ico('plus', 16)} ${t.balance > 0.009 ? 'Registrar pagamento' : 'Registrar pagamento extra'}</button>`
          : `<div class="hint-line">${ico('info', 14)} Pagamentos ficam disponíveis após a aprovação do orçamento.</div>`}
      </section>`;

    // --- aprovação ---
    let approvalHTML = '';
    if (approved) {
      approvalHTML = `
        <div class="appr-ok">
          <span class="appr-ok-ic">${ico('checkCircle', 22)}</span>
          <div>
            <b>Aprovado por ${e(appr.approverName || c.name || 'cliente')}</b>
            <small>${U.fmtStamp(job.approvedAt)}</small>
            ${appr.code ? `<small class="appr-code" title="${e(appr.code)}">Código: ${e(appr.code.startsWith('LP1-') ? appr.code.slice(0, 22) + '…' : appr.code)}</small>` : ''}
          </div>
        </div>
        ${appr.code ? `<button type="button" class="btn btn-soft btn-sm btn-block" onclick="LP.actions.copyApprovalCode('${e(job.id)}')">${ico('copy', 14)} Copiar código de aprovação</button>` : ''}
        <div class="appr-actions">
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.copyApprovalLink('${e(job.id)}')">${ico('copy', 14)} Copiar link</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.showApprovalQR('${e(job.id)}')">${ico('qr', 14)} QR Code</button>
        </div>`;
    } else {
      approvalHTML = `
        <div class="appr-status">${LP.ui.statusPill(job.status)} ${job.approval && job.approval.sentAt ? `<small>Enviado em ${U.fmtStamp(job.approval.sentAt)}</small>` : `<small>${job.status === 'orcamento' ? 'Ainda não enviado ao cliente' : job.status === 'recusado' ? 'Orçamento recusado pelo cliente' : ''}</small>`}</div>
        <p class="appr-help">Envie o link ou o PDF pelo WhatsApp. O cliente vê o orçamento no celular e aprova na hora — depois você registra a aprovação aqui ou cola o código recebido.</p>
        ${job.status !== 'recusado' ? `
        <div class="appr-actions">
          <button type="button" class="btn btn-wa btn-sm" onclick="LP.actions.sendApprovalWhatsApp('${e(job.id)}')">${ico('whatsapp', 15)} Enviar link</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.copyApprovalLink('${e(job.id)}')">${ico('copy', 14)} Copiar</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.showApprovalQR('${e(job.id)}')">${ico('qr', 14)} QR Code</button>
        </div>
        ${baseWarn ? `<div class="hint-line warn">${ico('info', 14)} Para o cliente abrir o link em outro celular, publique o app online (localhost e arquivo local não funcionam fora deste aparelho). O PDF e o código de aprovação funcionam sempre.</div>` : ''}
        <button type="button" class="btn btn-primary btn-block" onclick="LP.actions.approvalForm('${e(job.id)}')">${ico('checkCircle', 16)} Registrar aprovação do cliente</button>
        ` : `<button type="button" class="btn btn-soft btn-block btn-sm" onclick="LP.actions.setStatus('${e(job.id)}','orcamento')">${ico('refresh', 14)} Reabrir como rascunho</button>`}`;
    }

    // --- andamento ---
    const flowSteps = [
      { label: 'Orçamento', done: job.status !== 'orcamento', cur: job.status === 'orcamento' },
      { label: 'Aprovação', done: C.isApprovedStatus(job.status), cur: job.status === 'enviado' },
      { label: 'Produção', done: ['pronto', 'entregue'].includes(job.status), cur: ['aprovado', 'peca', 'funilaria', 'pintura', 'montagem'].includes(job.status) }
    ];
    // simplifica em 4 marcos visuais
    const milestones = [
      { label: 'Orçamento', state: job.status === 'orcamento' ? 'cur' : (job.status === 'recusado' ? 'todo' : 'done') },
      { label: 'Aprovado', state: C.isApprovedStatus(job.status) ? (job.status === 'aprovado' ? 'cur' : 'done') : (job.status === 'enviado' ? 'cur' : 'todo') },
      { label: 'Pronto', state: ['pronto', 'entregue'].includes(job.status) ? (job.status === 'pronto' ? 'cur' : 'done') : (C.isProductionStatus(job.status) ? 'cur' : 'todo') },
      { label: 'Entregue', state: job.status === 'entregue' ? 'cur' : 'todo' }
    ];
    let nextBtn = '';
    if (job.status === 'enviado') nextBtn = `<button type="button" class="btn btn-primary btn-block" onclick="LP.actions.approvalForm('${e(job.id)}')">${ico('checkCircle', 16)} Registrar aprovação</button>`;
    else if (next) nextBtn = `<button type="button" class="btn btn-primary btn-block" onclick="LP.actions.advanceStatus('${e(job.id)}')">${ico('arrowRight', 16)} Avançar para ${e(C.statusMeta(next).label)}</button>`;
    else if (job.status === 'entregue' && !job.followUp) nextBtn = `<button type="button" class="btn btn-wa btn-block" onclick="LP.actions.sendFollowUp('${e(job.id)}')">${ico('whatsapp', 16)} Enviar pós-venda</button>`;
    else if (job.status === 'entregue' && job.followUp) nextBtn = `<div class="mini-ok">${ico('checkCircle', 15)} Pós-venda feito em ${U.fmtDate(job.followUp.doneAt)}</div>`;
    else if (job.status === 'recusado') nextBtn = `<button type="button" class="btn btn-soft btn-block" onclick="LP.actions.setStatus('${e(job.id)}','orcamento')">${ico('refresh', 15)} Reabrir orçamento</button>`;
    if (['orcamento', 'enviado'].includes(job.status)) nextBtn += `<button type="button" class="btn btn-soft btn-block" style="margin-top:8px" onclick="LP.actions.approvalForm('${e(job.id)}')">${ico('checkCircle', 16)} Cliente assina na tela</button>`;

    const hist = [...(job.history || [])].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 12);
    const histHTML = hist.length ? hist.map((h) => `<div class="hist-item"><span class="hist-dot"></span><div><p>${e(h.text)}</p><small>${U.fmtStamp(h.at)}</small></div></div>`).join('') : `<div class="mini-ok dim">Sem registros.</div>`;

    const belong = (job.inspection && job.inspection.belongings) || [];
    const sizeLbl = sizeLabel(v.size);
    const vehicleTitle = `${v.type === 'motorcycle' ? 'Moto · ' : ''}${v.brand ? v.brand + ' ' : ''}${v.model || 'Veículo'}`;
    const kmIn = job.kmIn !== '' && job.kmIn != null ? `${U.n0(job.kmIn)} km` : '—';

    view.innerHTML = `
      <div class="page detail-page">
        <div class="detail-top">
          <button type="button" class="icon-btn" aria-label="Voltar" onclick="LP.app.go('#/servicos')">${ico('chevronLeft', 20)}</button>
          <div class="detail-title">
            <div class="eyebrow">${e(docKind)} · nº ${e(job.number)}</div>
            <h2>${e(vehicleTitle)}</h2>
            <div class="detail-chips">
              ${LP.ui.statusPill(job.status)}
              ${LP.ui.priorityChip(job.priority)}
              ${v.plate ? LP.ui.plateChip(v.plate) : ''}
              ${LP.ui.promiseChip(job)}
            </div>
          </div>
          <div class="detail-actions">
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.editJob('${e(job.id)}')">${ico('edit', 15)} Editar</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.jobPDF('${e(job.id)}','download')">${ico('download', 15)} PDF</button>
            <button type="button" class="btn btn-wa btn-sm" onclick="LP.actions.jobWhatsApp('${e(job.id)}')">${ico('whatsapp', 15)} WhatsApp</button>
            <button type="button" class="icon-btn" aria-label="Mais ações" onclick="LP.actions.jobMoreSheet('${e(job.id)}')">${ico('more', 20)}</button>
          </div>
        </div>

        <div class="detail-grid">
          <div class="detail-main">
            <section class="card detail-card">
              <div class="info-cols">
                <div class="info-col">
                  <div class="info-label">Cliente</div>
                  <div class="person-line">
                    ${LP.ui.avatar(c.name, 42)}
                    <div class="person-main">
                      <b>${e(c.name || 'Sem cliente')}</b>
                      <small>${e(c.phone || 'Sem telefone')}${c.doc ? ' · ' + e(c.doc) : ''}</small>
                      ${c.email ? `<small>${e(c.email)}</small>` : ''}
                    </div>
                    <div class="person-btns">
                      ${c.phone ? `<a class="icon-btn sm" href="${U.waLink(c.phone)}" target="_blank" rel="noopener" title="WhatsApp do cliente">${ico('whatsapp', 16)}</a>` : ''}
                      ${c.phone ? `<a class="icon-btn sm" href="${U.telLink(c.phone)}" title="Ligar">${ico('phone', 16)}</a>` : ''}
                      ${job.clientId ? `<button type="button" class="icon-btn sm" title="Ficha do cliente" onclick="LP.actions.clientDetail('${e(job.clientId)}')">${ico('user', 16)}</button>` : ''}
                    </div>
                  </div>
                </div>
                <div class="info-col">
                  <div class="info-label">Veículo</div>
                  <div class="veh-line">
                    ${LP.ui.plateChip(v.plate)}
                    <div class="person-main">
                      <b>${e(vehicleTitle)}</b>
                      <small>${e(v.year || '—')} · ${e(v.color || '—')}${v.type === 'motorcycle' ? '' : ` · ${e(v.fuel || '—')} · ${e(sizeLbl)}`}</small>
                    </div>
                  </div>
                </div>
              </div>
              <div class="spec-grid">
                <div><small>Entrada</small><b>${U.fmtDate(job.createdDate)}</b></div>
                <div><small>Previsão de entrega</small><b>${job.promisedDate ? U.fmtDate(job.promisedDate) : '—'}</b></div>
                <div><small>KM na entrada</small><b>${kmIn}</b></div>
                ${v.type === 'motorcycle' ? '' : `<div><small>Combustível</small><b>${e(job.fuelIn || '—')}</b></div>`}
                <div><small>Responsável</small><b>${tech ? e(tech.name) : 'Não definido'}</b></div>
                <div><small>Entregue em</small><b>${job.deliveredDate ? U.fmtDate(job.deliveredDate) : '—'}</b></div>
              </div>
              ${(job.complaint || job.diagnosis) ? `<div class="info-cols text-cols">
                ${job.complaint ? `<div class="info-col"><div class="info-label">Reclamação do cliente</div><p class="info-text">${e(job.complaint)}</p></div>` : ''}
                ${job.diagnosis ? `<div class="info-col"><div class="info-label">Diagnóstico técnico</div><p class="info-text">${e(job.diagnosis)}</p></div>` : ''}
              </div>` : ''}
              ${belong.length || (job.inspection && job.inspection.notes) ? `<div class="vistoria-box">
                <div class="info-label">${ico('clipboard', 13)} Vistoria de entrada</div>
                ${belong.length ? `<div class="tag-row">${belong.map((b) => `<span class="tag check">${ico('check', 11)} ${e(b)}</span>`).join('')}</div>` : ''}
                ${job.inspection && job.inspection.notes ? `<p class="info-text">${e(job.inspection.notes)}</p>` : ''}
              </div>` : ''}
              ${job.notes ? `<div class="notes-box"><div class="info-label">Observações ao cliente</div><p class="info-text">${e(job.notes)}</p></div>` : ''}
              ${job.internalNotes ? `<div class="notes-box internal"><div class="info-label">${ico('lock', 12)} Notas internas (não saem no PDF)</div><p class="info-text">${e(job.internalNotes)}</p></div>` : ''}
              ${paintHas(job) ? `<div class="notes-box internal"><div class="info-label">${ico('droplet', 12)} Ficha técnica da tinta (uso interno, não sai no PDF)</div><p class="info-text">${paintLine(job) || '—'}</p>${job.paintNotes ? `<p class="info-text">${e(job.paintNotes)}</p>` : ''}</div>` : ''}
            </section>

            ${v.type === 'motorcycle' ? `<section class="card detail-card">
              <div class="card-head"><div><h3 class="section-title">${ico('wrench', 18)} Serviços da motocicleta</h3><p class="section-sub">Serviços registrados nesta ordem de serviço</p></div><button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.editJob('${e(job.id)}')">${ico('edit', 14)} Editar serviços</button></div>
              <div class="mini-ok dim">${ico('info', 15)} Esta OS utiliza a seleção simples de serviços, sem o diagrama de carros.</div>
            </section>` : `<section class="card detail-card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('car', 18)} Peças e serviços no diagrama</h3>
                  <p class="section-sub">Toque em uma peça para ver os serviços aplicados</p>
                </div>
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.editJob('${e(job.id)}')">${ico('edit', 14)} Editar peças</button>
              </div>
              <div class="diag-detail">
                <div class="diag-box">${LP.diagram.svg({ marks, dark: U.isDark(), onclick: 'LP.actions.detailPanel', showLabels: true })}</div>
                <div class="diag-list">${panelSide}</div>
              </div>
            </section>`}

            <section class="card detail-card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('list', 18)} Itens e valores</h3>
                  <p class="section-sub">Valores internos com custo e margem</p>
                </div>
              </div>
              ${othersHTML || (groups.panels.length ? '' : `<div class="mini-ok dim">${ico('info', 15)} Nenhum item adicionado. Edite o orçamento para incluir serviços, peças ou insumos.</div>`)}
              ${groups.panels.length && !othersHTML ? `<div class="mini-ok dim">${ico('checkCircle', 15)} Todos os itens deste trabalho estão no diagrama acima.</div>` : ''}
              <div class="dt-totals">
                <div><span>Subtotal</span><b>${U.BRL(t.subtotal)}</b></div>
                ${t.discount > 0 ? `<div><span>Desconto</span><b>− ${U.BRL(t.discount)}</b></div>` : ''}
                <div class="grand"><span>Total</span><b>${U.BRL(t.total)}</b></div>
              </div>
            </section>

            ${stepsHTML}
            ${photosHTML}
          </div>

          <aside class="detail-side">
            ${['pronto','entregue'].includes(job.status) ? `<section class="card detail-card"><div class="card-head"><div><h3 class="section-title">Checklist de entrega</h3><p class="section-sub">Conferência final antes de liberar o veículo; aparece no recibo impresso.</p></div></div><div class="checklist-grid">${['Luzes verificadas','Vidros e travas verificados','Níveis de água e óleo conferidos','Painel sem luzes de alerta','Pertences do cliente conferidos'].map((item,i)=>`<label class="check-row"><input type="checkbox" ${((job.deliveryChecklist||[])[i] ? 'checked' : '')} onchange="LP.actions.setDeliveryCheck('${e(job.id)}',${i},this.checked)"><span>${e(item)}</span></label>`).join('')}</div></section>` : ''}
            ${finHTML}
            <section class="card detail-card side-card">
              <div class="card-head compact">
                <h3 class="section-title">${ico('shield', 17)} Aprovação do cliente</h3>
              </div>
              ${approvalHTML}
            </section>
            <section class="card detail-card side-card">
              <div class="card-head compact">
                <h3 class="section-title">${ico('flag', 17)} Andamento</h3>
              </div>
              <div class="milestones">
                ${milestones.map((m) => `<div class="ms ${m.state}"><span class="ms-dot">${m.state === 'done' ? ico('check', 11) : ''}</span><small>${m.label}</small></div>`).join('')}
              </div>
              <div class="status-long">${e(C.statusMeta(job.status).long)}</div>
              ${nextBtn}
              <div class="side-btns">
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.statusSheet('${e(job.id)}')">${ico('layers', 14)} Alterar status</button>
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.duplicateJob('${e(job.id)}')">${ico('copy', 14)} Duplicar</button>
              </div>
            </section>
            <section class="card detail-card side-card">
              <div class="card-head compact">
                <h3 class="section-title">${ico('history', 17)} Histórico</h3>
              </div>
              <div class="hist-list">${histHTML}</div>
            </section>
          </aside>
        </div>
      </div>`;
  };

  /* ============================================================
   *  EDITOR DE ORÇAMENTO / OS
   * ============================================================ */
  LP.views.sizeLabel = sizeLabel;
  LP.views.FUEL_LEVELS = FUEL_LEVELS;

  function ed() { return LP.editor; }
  function state() { return LP.store.state; }

  function factorOfJob(job) {
    const s = state();
    const v = C.vehicleOf(s, job.vehicleId);
    if (v && v.type === 'motorcycle') return 1;
    const factors = (s.settings.pricing && s.settings.pricing.sizeFactors) || {};
    const f = factors[v.size || 'hatch'];
    return f == null ? 1 : U.num(f);
  }

  function basicsHTML() {
    const s = state();
    const job = ed().job;
    const clients = U.sortBy(s.clients || [], (c) => c.name || '');
    const client = (s.clients || []).find((c) => c.id === job.clientId) || null;
    const vehicles = (s.vehicles || []).filter((v) => v.clientId === job.clientId);
    const v = vehicles.find((x) => x.id === job.vehicleId) || null;
    const techs = (s.technicians || []).filter((t) => t.active !== false);
    const factor = v ? factorOfJob(job) : 1;
    const fuelOpts = FUEL_LEVELS.includes(job.fuelIn) ? FUEL_LEVELS : [job.fuelIn || '1/2'].concat(FUEL_LEVELS);
    const belong = (job.inspection && job.inspection.belongings) || [];
    const allBelong = LP.defaults.BELONGINGS.slice();
    belong.forEach((b) => { if (!allBelong.includes(b)) allBelong.push(b); });
    return `
      <div class="ed-lookup">
        <div class="field grow">
          <label>Localizar pela placa</label>
          <div class="input-group">
            <input class="input" id="ed-plate" placeholder="Digite a placa e toque em Localizar (ex.: ABC1D23)" maxlength="12" autocomplete="off" onkeydown="if(event.key==='Enter'){event.preventDefault();LP.actions.edLookupPlate();}">
            <button type="button" class="btn btn-soft" onclick="LP.actions.edLookupPlate()">${ico('search', 16)} Localizar</button>
          </div>
        </div>
        <div class="ed-lookup-hint">${ico('zap', 15)} Agilidade: ache o veículo pela placa e o cliente é preenchido automaticamente.</div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Cliente *</label>
          <div class="input-group">
            <select class="select" id="ed-client" onchange="LP.actions.edSetClient(this.value)">
              <option value="">Selecione o cliente...</option>
              ${clients.map((c) => `<option value="${e(c.id)}" ${c.id === job.clientId ? 'selected' : ''}>${e(c.name)}${c.phone ? ' — ' + e(c.phone) : ''}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-soft btn-icon" title="Cadastrar novo cliente" aria-label="Novo cliente" onclick="LP.actions.clientForm(null,'editor')">${ico('userPlus', 17)}</button>
          </div>
        </div>
        <div class="field">
          <label>Veículo *</label>
          <div class="input-group">
            <select class="select" id="ed-vehicle" ${job.clientId ? '' : 'disabled'} onchange="LP.actions.edSetVehicle(this.value)">
              <option value="">${!job.clientId ? 'Escolha o cliente primeiro' : vehicles.length ? 'Selecione o veículo...' : 'Cliente sem veículo cadastrado'}</option>
              ${vehicles.map((x) => `<option value="${e(x.id)}" ${x.id === job.vehicleId ? 'selected' : ''}>${x.type === 'motorcycle' ? 'Moto · ' : ''}${e((x.brand ? x.brand + ' ' : '') + x.model)} · ${e(U.fmtPlate(x.plate))}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-soft btn-icon" title="Cadastrar novo veículo" aria-label="Novo veículo" ${job.clientId ? '' : 'disabled'} onclick="LP.actions.vehicleForm(null,'editor')">${ico('car', 17)}</button>
          </div>
        </div>
      </div>
      ${v ? `
        <div class="ed-veh-strip">
          ${LP.ui.plateChip(v.plate)}
          <div class="ed-veh-main">
            <b>${v.type === 'motorcycle' ? 'Moto · ' : ''}${e((v.brand ? v.brand + ' ' : '') + v.model)}</b>
            <span>${e(v.year || '—')} · ${e(v.color || '—')}${v.type === 'motorcycle' ? '' : ` · ${e(v.fuel || '—')} · ${U.n0(v.km || 0)} km`}</span>
          </div>
          ${v.type === 'motorcycle' ? '<span class="pill neutral">Motocicleta</span>' : `<span class="pill neutral" title="Fator de porte aplicado aos novos serviços deste veículo">${e(sizeLabel(v.size))} × ${U.n1(factor)}</span>`}
          ${client && client.phone ? `<a class="btn btn-ghost btn-xs" href="${U.waLink(client.phone)}" target="_blank" rel="noopener">${ico('whatsapp', 13)} ${e(client.name.split(/\s+/)[0])}</a>` : ''}
        </div>` : `
        <div class="ed-veh-empty">${ico('car', 19)} ${job.clientId ? 'Selecione ou cadastre o veículo do cliente para liberar o diagrama.' : 'Selecione um cliente acima (ou busque pela placa) para começar.'}</div>`}
      ${v ? paintCardHTML(s, v, job, ed().isNew) : ''}
      <div class="form-grid cols-4">
        <div class="field"><label>Data do orçamento</label><input type="date" class="input" value="${e(job.createdDate || U.todayISO())}" onchange="LP.actions.edField('createdDate', this.value)"></div>
        <div class="field"><label>Previsão de entrega</label><input type="date" class="input" value="${e(job.promisedDate || '')}" onchange="LP.actions.edField('promisedDate', this.value)"></div>
        <div class="field"><label>Prioridade</label><select class="select" onchange="LP.actions.edField('priority', this.value)">${Object.keys(LP.defaults.PRIORITIES).map((k) => `<option value="${k}" ${(job.priority || 'normal') === k ? 'selected' : ''}>${e(LP.defaults.PRIORITIES[k].label)}</option>`).join('')}</select></div>
        <div class="field"><label>Responsável pela OS</label><select class="select" onchange="LP.actions.edField('technicianId', this.value)"><option value="">Sem responsável</option>${techs.map((t) => `<option value="${e(t.id)}" ${job.technicianId === t.id ? 'selected' : ''}>${e(t.name)}</option>`).join('')}</select></div>
      </div>
      <div class="ed-vistoria">
        <div class="ed-subhead">${ico('clipboard', 15)} Vistoria de entrada <small>· confira o veículo junto com o cliente</small></div>
        <div class="form-grid vistoria-grid">
          <div class="field"><label>KM na entrada</label><input type="number" inputmode="numeric" min="0" class="input" value="${e(job.kmIn != null ? job.kmIn : '')}" placeholder="Ex.: 68400" oninput="LP.actions.edField('kmIn', this.value)"></div>
          ${v && v.type === 'motorcycle' ? '' : `<div class="field"><label>Combustível</label><select class="select" onchange="LP.actions.edField('fuelIn', this.value)">${fuelOpts.map((f) => `<option value="${e(f)}" ${job.fuelIn === f ? 'selected' : ''}>${e(f)}</option>`).join('')}</select></div>`}
          <div class="field span-2"><label>Pertences deixados no veículo</label><div class="chip-toggles">${allBelong.map((b) => `<button type="button" class="chip-toggle ${belong.includes(b) ? 'on' : ''}" onclick="LP.actions.edToggleBelonging(${JSON.stringify(b).replace(/"/g, '&quot;')}, this)">${ico(belong.includes(b) ? 'check' : 'plus', 12)} ${e(b)}</button>`).join('')}</div></div>
        </div>
        <div class="field"><label>Observações da vistoria</label><input class="input" type="text" placeholder="Riscos, avarias pré-existentes, detalhes..." value="${e((job.inspection && job.inspection.notes) || '')}" oninput="LP.actions.edInspectionNotes(this.value)"></div>
      </div>
      <div class="form-grid">
        <div class="field"><label>Reclamação / relato do cliente</label><textarea class="textarea" rows="2" placeholder="O que o cliente relatou?" oninput="LP.actions.edField('complaint', this.value)">${e(job.complaint || '')}</textarea></div>
        <div class="field"><label>Diagnóstico técnico</label><textarea class="textarea" rows="2" placeholder="O que será feito no veículo?" oninput="LP.actions.edField('diagnosis', this.value)">${e(job.diagnosis || '')}</textarea></div>
      </div>`;
  }

  function selectedPanelsHTML() {
    const job = ed().job;
    const groups = C.itemGroups(job);
    if (!groups.panels.length) return `<div class="mini-ok dim">${ico('car', 15)} Nenhuma peça selecionada ainda.</div>`;
    return `<div class="panel-chip-list">
      ${groups.panels.map((pg) => `<button type="button" class="panel-chip-btn" onclick="LP.actions.panelTap('${e(pg.panel.id)}')">
        <span class="pc-name">${e(pg.panel.name)}</span>
        <span class="pc-count">${pg.items.length}</span>
        <span class="pc-total">${U.BRL(U.sum(pg.items, C.itemTotal))}</span>
      </button>`).join('')}
    </div>
    <div class="diag-tip">${ico('edit', 12)} Toque em uma peça acima ou no carro para editar os serviços.</div>`;
  }

  function diagramHTML() {
    const job = ed().job;
    const vehicle = C.vehicleOf(state(), job.vehicleId);
    if (vehicle && vehicle.type === 'motorcycle') {
      return `<div class="ed-moto-services">
        <div class="ed-veh-empty">${ico('wrench', 22)} <div><b>Ordem de serviço para motocicleta</b><br><small>Adicione os serviços pela lista, sem usar o diagrama de peças de carro.</small></div></div>
        <button type="button" class="btn btn-primary" onclick="LP.actions.extraService()">${ico('plus', 15)} Adicionar serviço</button>
      </div>`;
    }
    const marks = C.panelMarks(job);
    const apply = ed().applyMode;
    const count = apply ? apply.length : 0;
    const banner = apply && count ? `
      <div class="apply-banner">
        <span class="ab-ic">${ico('layers', 17)}</span>
        <div class="ab-txt"><b>Aplicando ${count} ${count === 1 ? 'serviço' : 'serviços'} em várias peças</b><small>Toque nas peças que devem receber ${count === 1 ? 'este serviço' : 'estes serviços'}. Toque de novo para remover.</small></div>
        <button type="button" class="btn btn-primary btn-xs" onclick="LP.actions.endApply()">Concluir</button>
      </div>` : '';
    return `
      ${banner}
      <div class="diagram-wrap editor-diagram ${apply && count ? 'applying' : ''}">
        <div class="diagram-stage">${LP.diagram.svg({ marks, interactive: true, dark: U.isDark(), onclick: 'LP.actions.panelTap', showLabels: true })}</div>
        <div class="diagram-side">
          <div class="diag-legend"><span class="dl-dot"></span> Peça com serviço <span class="dl-dot empty"></span> Toque para adicionar</div>
          ${selectedPanelsHTML()}
          <button type="button" class="btn btn-soft btn-sm btn-block" onclick="LP.actions.extraService()">${ico('plus', 15)} Adicionar serviço sem peça</button>
        </div>
      </div>`;
  }

  function itemFields(it, opts = {}) {
    return `
      <div class="it-fields">
        <label class="it-fld"><span>Qtd</span><input class="input input-sm" type="number" inputmode="decimal" min="0" step="0.5" value="${U.num(it.qty || 1)}" oninput="LP.actions.edItemField('${e(it.id)}','qty', this.value)"></label>
        <label class="it-fld"><span>Preço R$</span><input class="input input-sm" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(it.price).toFixed(2)}" oninput="LP.actions.edItemField('${e(it.id)}','price', this.value)"></label>
        <label class="it-fld cost"><span>Custo R$</span><input class="input input-sm" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(it.cost).toFixed(2)}" oninput="LP.actions.edItemField('${e(it.id)}','cost', this.value)"></label>
      </div>`;
  }

  function itemsHTML() {
    const s = state();
    const job = ed().job;
    const groups = C.itemGroups(job);
    let html = '';

    if (groups.panels.length) {
      html += `<div class="it-block">
        <div class="it-block-head">${ico('car', 15)} Serviços por peça do veículo <span class="it-block-sum">${U.BRL(U.sum(groups.panels, (pg) => U.sum(pg.items, C.itemTotal)))}</span></div>
        ${groups.panels.map((pg) => `
          <div class="it-group">
            <div class="it-group-head">
              <button type="button" class="it-group-title" onclick="LP.actions.panelTap('${e(pg.panel.id)}')">${e(pg.panel.name)} ${ico('edit', 12)}</button>
              <small>${pg.items.length} ${pg.items.length === 1 ? 'serviço' : 'serviços'}</small>
            </div>
            ${pg.items.map((it) => `
              <div class="it-row">
                <div class="it-name"><span class="it-title">${e(it.name)}</span><small>Peça: ${e(pg.panel.name)}</small></div>
                ${itemFields(it)}
                <button type="button" class="it-del" title="Remover serviço" aria-label="Remover" onclick="LP.actions.edRemoveItem('${e(it.id)}')">${ico('trash', 15)}</button>
              </div>`).join('')}
          </div>`).join('')}
      </div>`;
    }

    if (groups.services.length) {
      html += `<div class="it-block">
        <div class="it-block-head">${ico('wrench', 15)} Outros serviços <span class="it-block-sum">${U.BRL(U.sum(groups.services, C.itemTotal))}</span></div>
        ${groups.services.map((it) => `
          <div class="it-row">
            <div class="it-name"><span class="it-title">${e(it.name)}</span><small>Serviço sem peça específica</small></div>
            ${itemFields(it)}
            <button type="button" class="it-del" title="Remover serviço" aria-label="Remover" onclick="LP.actions.edRemoveItem('${e(it.id)}')">${ico('trash', 15)}</button>
          </div>`).join('')}
      </div>`;
    }

    if (groups.parts.length) {
      html += `<div class="it-block">
        <div class="it-block-head">${ico('box', 15)} Peças e materiais <span class="it-block-sum">${U.BRL(U.sum(groups.parts, C.itemTotal))}</span></div>
        ${groups.parts.map((it) => `
          <div class="it-row">
            <div class="it-name"><input class="input input-sm it-name-input" type="text" placeholder="Descrição da peça" value="${e(it.name || '')}" oninput="LP.actions.edItemField('${e(it.id)}','name', this.value)"></div>
            ${itemFields(it)}
            <button type="button" class="it-del" title="Remover peça" aria-label="Remover" onclick="LP.actions.edRemoveItem('${e(it.id)}')">${ico('trash', 15)}</button>
          </div>`).join('')}
      </div>`;
    }

    if (groups.products.length) {
      html += `<div class="it-block">
        <div class="it-block-head">${ico('package', 15)} Insumos do estoque <span class="it-block-sum">${U.BRL(U.sum(groups.products, C.itemTotal))}</span></div>
        ${groups.products.map((it) => {
          const pr = C.productOf(s, it.productId);
          const warn = pr && U.num(it.qty) > U.num(pr.qty);
          return `<div class="it-row">
            <div class="it-name"><span class="it-title">${e(it.name)}</span><small>Insumo${it.unit ? ' · ' + e(it.unit) : ''}${pr ? ` · estoque: ${U.n1(pr.qty)}` : ' · removido do catálogo'}${warn ? ' · ⚠ acima do estoque atual' : ''}</small></div>
            ${itemFields(it)}
            <button type="button" class="it-del" title="Remover insumo" aria-label="Remover" onclick="LP.actions.edRemoveItem('${e(it.id)}')">${ico('trash', 15)}</button>
          </div>`;
        }).join('')}
      </div>`;
    }

    if (groups.fees.length) {
      html += `<div class="it-block">
        <div class="it-block-head">${ico('cart', 15)} Custos e terceiros <span class="it-block-sum">${U.BRL(U.sum(groups.fees, C.itemTotal))}</span></div>
        ${groups.fees.map((it) => `
          <div class="it-row">
            <div class="it-name"><span class="it-title">${e(it.name)}</span><small>Serviço de terceiros / repasse</small></div>
            ${itemFields(it)}
            <button type="button" class="it-del" title="Remover custo" aria-label="Remover" onclick="LP.actions.edRemoveItem('${e(it.id)}')">${ico('trash', 15)}</button>
          </div>`).join('')}
      </div>`;
    }

    if (!groups.panels.length && !groups.services.length && !groups.parts.length && !groups.products.length && !groups.fees.length) {
      html += `<div class="it-empty">${ico('sparkles', 22)}<p>Nenhum item ainda. Toque nas peças do carro acima ou adicione serviços, peças, insumos e custos pelos botões abaixo.</p></div>`;
    }

    const products = U.sortBy((s.products || []).filter((p) => p.active !== false), (p) => p.name || '');
    html += `
      <div class="it-add-row">
        <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.extraService()">${ico('plus', 15)} Serviço sem peça</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.edAddPart()">${ico('plus', 15)} Peça / material</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.feeForm()">${ico('plus', 15)} Custo / terceiro</button>
      </div>
      <div class="it-add-prod">
        ${products.length ? `
          <select class="select select-sm" id="ed-prod-select" aria-label="Escolher insumo do estoque">
            <option value="">Adicionar insumo do estoque...</option>
            ${products.map((p) => `<option value="${e(p.id)}">${e(p.name)} — ${U.n1(p.qty)} ${e(p.unit || 'un')} em estoque · ${U.BRL(p.price)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.edAddProduct()">${ico('plus', 15)} Insumo</button>
        ` : `<span class="mut small">Nenhum insumo cadastrado no Estoque ainda. Cadastre insumos para dar baixa automática ao aprovar a OS.</span>`}
      </div>`;
    return html;
  }

  function photoColHTML(kind, title) {
    const arr = (ed().job.photos && ed().job.photos[kind]) || [];
    return `<div class="ph-col ${kind}">
      <div class="ph-head">
        <div><b>${e(title)}</b><small>${arr.length} ${arr.length === 1 ? 'foto' : 'fotos'}</small></div>
        <div class="ph-btns">
          <label class="btn btn-soft btn-xs">${ico('camera', 14)} Câmera<input type="file" accept="image/*" capture="environment" hidden onchange="LP.actions.edPhotos(this,'${kind}')"></label>
          <label class="btn btn-soft btn-xs">${ico('image', 14)} Galeria<input type="file" accept="image/*" multiple hidden onchange="LP.actions.edPhotos(this,'${kind}')"></label>
        </div>
      </div>
      ${arr.length ? `<div class="ph-grid">${arr.map((src, i) => `<div class="ph-thumb"><img src="${src}" alt="Foto ${e(title)} ${i + 1}" loading="lazy" onclick="LP.actions.lightboxEditor('${kind}',${i})"><button type="button" class="ph-del" title="Remover foto" aria-label="Remover foto" onclick="LP.actions.edPhotoRemove('${kind}',${i})">${ico('x', 12)}</button></div>`).join('')}</div>` : `<div class="ph-empty">${ico(kind === 'before' ? 'camera' : 'image', 19)} Nenhuma foto de ${e(title.toLowerCase())} ainda</div>`}
    </div>`;
  }

  function photosHTML() {
    return `<div class="ph-cols">${photoColHTML('before', 'Antes')}${photoColHTML('after', 'Depois')}</div>
      <div class="hint-line">${ico('info', 14)} As fotos ficam salvas neste aparelho e são reduzidas automaticamente para economizar espaço. Elas entram no PDF/impressão quando adicionadas.</div>`;
  }

  function totalsBoxHTML() {
    const t = C.jobTotals(ed().job);
    return `<div class="tot-main"><small>Total do orçamento</small><b>${U.BRL(t.total)}</b></div>
      <div class="tot-meta">
        <span>${t.items} ${t.items === 1 ? 'item' : 'itens'}</span>
        <span>Custo ${U.BRL(t.cost)}</span>
        <span class="${t.profit >= 0 ? 'pos' : 'neg'}">Lucro ${U.BRL(t.profit)} (${U.n1(t.margin)}%)</span>
        ${t.discount > 0 ? `<span>Desconto ${U.BRL(t.discount)}</span>` : ''}
      </div>`;
  }

  LP.views.refreshEditorParts = function (parts) {
    const job = ed() && ed().job;
    if (!job) return;
    const list = parts || ['diagram', 'items', 'totals'];
    if (list.includes('basics')) {
      const el = document.getElementById('ed-basics');
      if (el) el.innerHTML = basicsHTML();
      syncPaintInputs();
    }
    if (list.includes('diagram')) {
      const el = document.getElementById('ed-diagram');
      if (el) el.innerHTML = diagramHTML();
    }
    if (list.includes('items')) {
      const el = document.getElementById('ed-items');
      if (el) el.innerHTML = itemsHTML();
    }
    if (list.includes('photos')) {
      const el = document.getElementById('ed-photos');
      if (el) el.innerHTML = photosHTML();
    }
    if (list.includes('totals')) {
      const el = document.getElementById('ed-total-box');
      if (el) el.innerHTML = totalsBoxHTML();
    }
  };

  LP.views.jobEditor = function (id) {
    const s = state();
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const isNew = id === 'novo';
    const job = ed() ? ed().job : null;
    if (!job) {
      view.innerHTML = `<div class="page"><div class="card">${LP.ui.empty({ icon: 'alert', title: 'Editor indisponível', text: 'Volte para a lista e tente novamente.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.app.go('#/servicos')">Voltar</button>` })}</div></div>`;
      return;
    }
    const isQuoteStatus = ['orcamento', 'enviado'].includes(job.status);
    const canSend = isNew || isQuoteStatus;
    const title = isNew ? 'Montar novo orçamento' : (isQuoteStatus ? `Editar orçamento nº ${job.number}` : `Editar ordem de serviço nº ${job.number}`);
    const eyebrow = isNew ? 'Novo orçamento' : `${C.jobDocTitle(job)} · nº ${job.number}`;
    const saveLabel = canSend ? (job.status === 'enviado' ? 'Apenas salvar' : 'Salvar rascunho') : 'Salvar alterações';
    const primaryBtn = canSend
      ? `<button type="button" class="btn btn-primary" onclick="LP.actions.saveJob('send')">${ico('checkCircle', 16)} Salvar e enviar</button>`
      : `<button type="button" class="btn btn-primary" onclick="LP.actions.saveJob('save')">${ico('save', 16)} Salvar alterações</button>`;
    const cond = job;
    const q = s.settings.quote || {};

    view.innerHTML = `
      <div class="page editor-page">
        <div class="ed-top">
          <button type="button" class="icon-btn" aria-label="Voltar" onclick="LP.actions.edCancel()">${ico('chevronLeft', 20)}</button>
          <div class="detail-title">
            <div class="eyebrow">${e(eyebrow)}</div>
            <h2>${e(title)}</h2>
          </div>
          <div class="ed-top-tags">${!isNew ? LP.ui.statusPill(job.status) : `<span class="pill neutral">${ico('file', 12)} Rascunho</span>`}</div>
        </div>

        <section class="card ed-section">
          <div class="card-head">
            <div>
              <h3 class="section-title"><span class="step-n">1</span> Cliente e veículo</h3>
              <p class="section-sub">Quem é o cliente, qual o carro e como ele chegou</p>
            </div>
          </div>
          <div id="ed-basics">${basicsHTML()}</div>
        </section>

        <section class="card ed-section">
          <div class="card-head">
            <div>
              <h3 class="section-title"><span class="step-n">2</span> Peças e serviços</h3>
              <p class="section-sub">Carros usam o diagrama; motos recebem serviços diretamente pela lista.</p>
            </div>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.extraService()">${ico('plus', 15)} Adicionar serviço</button>
          </div>
          <div id="ed-diagram">${diagramHTML()}</div>
        </section>

        <section class="card ed-section">
          <div class="card-head">
            <div>
              <h3 class="section-title"><span class="step-n">3</span> Itens e valores</h3>
              <p class="section-sub">Ajuste quantidades, preços de venda e custos. O cliente vê apenas os preços.</p>
            </div>
          </div>
          <div id="ed-items">${itemsHTML()}</div>
        </section>

        <section class="card ed-section">
          <div class="card-head">
            <div>
              <h3 class="section-title"><span class="step-n">4</span> Fotos antes e depois</h3>
              <p class="section-sub">Tire na hora ou escolha da galeria. Ficam salvas no aparelho.</p>
            </div>
          </div>
          <div id="ed-photos">${photosHTML()}</div>
        </section>

        <section class="card ed-section">
          <div class="card-head">
            <div>
              <h3 class="section-title"><span class="step-n">5</span> Condições e observações</h3>
              <p class="section-sub">Desconto, validade, garantia e textos que saem no orçamento</p>
            </div>
          </div>
          <div class="form-grid cols-4">
            <div class="field"><label>Desconto (R$)</label><input type="number" inputmode="decimal" min="0" step="10" class="input" value="${U.num(cond.discount || 0)}" oninput="LP.actions.edSetDiscount(this.value)"></div>
            <div class="field"><label>Validade (dias)</label><input type="number" inputmode="numeric" min="1" class="input" value="${e(cond.validityDays != null ? cond.validityDays : q.validityDays)}" oninput="LP.actions.edField('validityDays', this.value)"></div>
            <div class="field"><label>Garantia (dias)</label><input type="number" inputmode="numeric" min="0" class="input" value="${e(cond.warrantyDays != null ? cond.warrantyDays : q.warrantyDays)}" oninput="LP.actions.edField('warrantyDays', this.value)"></div>
            <div class="field"><label>Forma de pagamento prevista</label><select class="select" onchange="LP.actions.edField('paymentMethod', this.value)">${LP.defaults.PAY_METHODS.map((m) => `<option value="${e(m)}" ${(cond.paymentMethod || 'Pix') === m ? 'selected' : ''}>${e(m)}</option>`).join('')}</select></div>
          </div>
          <div class="form-grid">
            <div class="field"><label>Condições de pagamento</label><textarea class="textarea" rows="2" placeholder="Ex.: 50% de sinal e 50% na entrega" oninput="LP.actions.edField('payTerms', this.value)">${e(cond.payTerms != null ? cond.payTerms : (q.defaultTerms || ''))}</textarea></div>
            <div class="field"><label>Observações ao cliente</label><textarea class="textarea" rows="2" placeholder="Alguma observação que aparece no orçamento/PDF?" oninput="LP.actions.edField('notes', this.value)">${e(cond.notes || '')}</textarea></div>
          </div>
          <div class="field">
            <label>${ico('lock', 12)} Custos adicionais internos (R$)</label>
            <input class="input" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Ex.: mão de obra terceirizada, despesas extras" value="${U.num(cond.extraCost || 0).toFixed(2)}" oninput="LP.actions.edField('extraCost', this.value)">
            <small class="field-hint">Somado ao custo dos materiais para calcular o lucro e a margem desta OS. Nunca aparece no PDF do cliente.</small>
          </div>
          <div class="field">
            <label>${ico('lock', 12)} Notas internas (não aparecem no PDF nem no link do cliente)</label>
            <textarea class="textarea" rows="2" placeholder="Anotações só da equipe: fornecedor, combinados, etc." oninput="LP.actions.edField('internalNotes', this.value)">${e(cond.internalNotes || '')}</textarea>
          </div>
        </section>

        <section class="card ed-section">
          <div class="card-head"><div><h3 class="section-title"><span class="step-n">6</span> Ficha técnica da tinta</h3><p class="section-sub">Registre a cor, o fabricante e o acerto de tonalidade desta OS. Informação interna: ao salvar, a ficha do veículo também é atualizada.</p></div></div>
          <div class="form-grid cols-3">
            <div class="field"><label>Código da cor original / fórmula</label><input class="input" id="ed-paint-code" maxlength="80" placeholder="Ex.: código da cor ou da fórmula" value="${e(cond.paintCode || '')}" oninput="LP.actions.edField('paintCode', this.value)"></div>
            <div class="field"><label>Fabricante</label><select class="select" id="ed-paint-brand" onchange="LP.actions.edField('paintManufacturer', this.value)">${paintBrandOptions(cond.paintManufacturer)}</select></div>
            <div class="field"><label>Observações de acerto de tonalidade</label><textarea class="textarea" id="ed-paint-notes" rows="2" maxlength="400" placeholder="Ex.: clarear 2 gotas de alumínio" oninput="LP.actions.edField('paintNotes', this.value)">${e(cond.paintNotes || '')}</textarea></div>
          </div>
          ${(() => { const plate = String((C.vehicleOf(s, job.vehicleId) || {}).plate || '').replace(/[^a-z0-9]/gi, '').toUpperCase(); const prior = plate && (s.jobs || []).find((x) => x.id !== job.id && String((C.vehicleOf(s, x.vehicleId) || {}).plate || '').replace(/[^a-z0-9]/gi, '').toUpperCase() === plate && x.paintCode); return prior ? `<div class="hint-line">${ico('alert', 14)} Este veículo já possui ficha técnica registrada na OS nº ${e(prior.number)}: ${e(prior.paintManufacturer || 'fabricante não informado')} · código ${e(prior.paintCode)}.</div>` : ''; })()}
        </section>

        <div class="ed-foot" id="ed-foot">
          <div class="ed-foot-tot" id="ed-total-box">${totalsBoxHTML()}</div>
          <div class="ed-foot-actions">
            <button type="button" class="btn btn-ghost" onclick="LP.actions.edCancel()">Cancelar</button>
            ${canSend ? `<button type="button" class="btn btn-soft" onclick="LP.actions.saveJob('save')">${ico('save', 15)} <span>${e(saveLabel)}</span></button>` : ''}
            ${primaryBtn}
          </div>
        </div>
      </div>`;
  };
})();
