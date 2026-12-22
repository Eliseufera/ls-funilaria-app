/* LS — editor de orçamento/OS: diagrama, itens, fotos e salvamento */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const C = LP.calc;
  const e = U.esc;
  const ico = LP.icon;
  const A = LP.actions = LP.actions || {};

  const state = () => LP.store.state;
  const ed = () => LP.editor || null;
  const toast = (m, t, ms) => LP.ui.toast(m, t || 'info', ms);
  const closeSheet = () => LP.ui.closeSheet();
  const byId = (id) => document.getElementById(id);
  const val = (id) => { const el = byId(id); return el ? el.value : ''; };
  const nowISO = () => new Date().toISOString();
  const partsRefresh = (parts) => LP.views.refreshEditorParts(parts);

  function factorOfJob(job) {
    const s = state();
    const v = C.vehicleOf(s, job.vehicleId);
    if (v && v.type === 'motorcycle') return 1;
    const f = ((s.settings.pricing && s.settings.pricing.sizeFactors) || {})[v.size || 'hatch'];
    return f == null ? 1 : U.num(f);
  }

  function orderedActiveServices(s) {
    const active = (s.catalog || []).filter((x) => x.active !== false);
    const cats = LP.defaults.SERVICE_CATS || [];
    const idxOf = (x) => {
      const i = cats.indexOf(x.category || 'Outros');
      return i < 0 ? cats.length + 1 : i;
    };
    return active.map((x, i) => ({ x, i })).sort((a, b) => idxOf(a.x) - idxOf(b.x) || a.i - b.i).map((o) => o.x);
  }

  /* ============================================================
   *  INICIALIZAÇÃO DO EDITOR
   * ============================================================ */
  A.initEditor = function (id) {
    const s = state();
    const isNew = !id || id === 'novo';
    if (isNew && LP.store.isCreationBlocked()) {
      // Bloqueio suave: não abre o editor de um novo orçamento/OS com licença expirada.
      LP.editor = null;
      LP.editorKey = null;
      if (LP.pendingEditor) LP.pendingEditor = null;
      return false;
    }
    if (isNew) {
      const pend = LP.pendingEditor || {};
      LP.pendingEditor = null;
      let clientId = pend.clientId || '', vehicleId = pend.vehicleId || '';
      if (vehicleId) {
        const v = (s.vehicles || []).find((x) => x.id === vehicleId);
        if (v) { clientId = v.clientId; } else { vehicleId = ''; }
      }
      if (clientId && !(s.clients || []).some((c) => c.id === clientId)) { clientId = ''; vehicleId = ''; }
      if (!vehicleId && clientId) {
        const cars = (s.vehicles || []).filter((v) => v.clientId === clientId);
        if (cars.length === 1) vehicleId = cars[0].id;
      }
      const q = s.settings.quote || {};
      const job = {
        id: '', number: 0, clientId, vehicleId, status: 'orcamento', priority: 'normal',
        createdDate: U.todayISO(), promisedDate: '', deliveredDate: '', approvedAt: '',
        technicianId: '', kmIn: '', fuelIn: '1/2', complaint: '', diagnosis: '', notes: '', internalNotes: '', paintCode: '', paintManufacturer: '', paintNotes: '',
        inspection: { belongings: ['Documento do veículo'], notes: '' },
        items: [], photos: { before: [], after: [] }, steps: [], discount: 0, payments: [],
        stockDeducted: false, paymentMethod: 'Pix', payTerms: q.defaultTerms || '',
        warrantyDays: q.warrantyDays != null ? q.warrantyDays : 90, validityDays: q.validityDays != null ? q.validityDays : 7,
        approval: { sentAt: '', approvedAt: '', approverName: '', code: '' }, followUp: null,
        createdAt: '', updatedAt: '', history: []
      };
      if (vehicleId) {
        const v = C.vehicleOf(s, vehicleId);
        if (v && v.id) { job.kmIn = v.km != null && v.km !== '' ? v.km : ''; A.edPaintPrefill(v, job, true); }
      }
      LP.editor = { job, isNew: true, panelEdit: null, applyMode: null };
    } else {
      const src = C.jobOf(s, id);
      if (!src) { LP.editor = null; LP.editorKey = null; return false; }
      LP.pendingEditor = null;
      const job = U.clone(src);
      job.inspection = Object.assign({ belongings: [], notes: '' }, job.inspection || {});
      job.inspection.belongings = Array.isArray(job.inspection.belongings) ? job.inspection.belongings : [];
      job.photos = { before: (job.photos && job.photos.before) || [], after: (job.photos && job.photos.after) || [] };
      job.payments = job.payments || [];
      job.approval = Object.assign({ sentAt: '', approvedAt: '', approverName: '', code: '' }, job.approval || {});
      job.history = job.history || [];
      LP.editor = { job, isNew: false, panelEdit: null, applyMode: null };
    }
    LP.editorKey = isNew ? 'novo' : id;
    return true;
  };

  function selectVehicle(job, vid) {
    const s = state();
    job.vehicleId = vid || '';
    if (vid) {
      const v = (s.vehicles || []).find((x) => x.id === vid);
      if (v && v.km != null && v.km !== '') job.kmIn = v.km;
      if (v) A.edPaintPrefill(v, job);
    } else {
      A.edPaintPrefill(null, job);
    }
  }

  /* ============================================================
   *  CAMPOS DO CABEÇALHO / VISTORIA / CONDIÇÕES
   * ============================================================ */
  A.edField = function (key, value) {
    if (!ed()) return;
    ed().job[key] = value;
    if (/^paint/.test(key)) ed()._paintTouched = true; // o usuário mexeu na ficha: não sobrescrever com a do veículo
  };
  // Módulo 2: preenche a ficha de tinta da OS com a ficha do veículo (só se o usuário ainda não mexeu)
  A.edPaintPrefill = function (v, job, force) {
    const E = ed(); job = job || (E && E.job); if (!job) return;
    if (!force && E && E._paintTouched) return;
    job.paintCode = (v && v.paintCode) || '';
    job.paintManufacturer = (v && v.paintManufacturer) || '';
    job.paintNotes = (v && v.paintNotes) || '';
  };
  A.edInspectionNotes = function (value) {
    if (!ed()) return;
    ed().job.inspection = ed().job.inspection || { belongings: [], notes: '' };
    ed().job.inspection.notes = value;
  };
  A.edToggleBelonging = function (label, el) {
    if (!ed()) return;
    const job = ed().job;
    job.inspection = job.inspection || { belongings: [], notes: '' };
    const arr = job.inspection.belongings = job.inspection.belongings || [];
    const i = arr.indexOf(label);
    const on = i < 0;
    if (on) arr.push(label); else arr.splice(i, 1);
    if (el) {
      el.classList.toggle('on', on);
      el.innerHTML = `${ico(on ? 'check' : 'plus', 12)} ${e(label)}`;
    }
  };
  A.edSetClient = function (cid) {
    if (!ed()) return;
    const s = state();
    const job = ed().job;
    clientFormFix(job, cid);
    const vehicles = (s.vehicles || []).filter((v) => v.clientId === cid);
    if (vehicles.length === 1) selectVehicle(job, vehicles[0].id);
    partsRefresh(['basics', 'diagram']);
  };
  function clientFormFix(job, cid) {
    if (!cid) { job.clientId = ''; selectVehicle(job, ''); return; }
    job.clientId = cid;
    selectVehicle(job, '');
    // se o veículo atual não pertence ao novo cliente, limpa
    if (job.vehicleId) {
      const v = C.vehicleOf(state(), job.vehicleId);
      if (!v || v.clientId !== cid) selectVehicle(job, '');
    }
  }
  A.edSetVehicle = function (vid) {
    if (!ed()) return;
    selectVehicle(ed().job, vid);
    partsRefresh(['basics', 'diagram']);
  };
  A.edLookupPlate = function () {
    if (!ed()) return;
    const s = state();
    const raw = String(val('ed-plate') || '').trim();
    if (!raw) { toast('Digite a placa do veículo para localizar.', 'info'); const el = byId('ed-plate'); if (el) el.focus(); return; }
    const norm = U.plate(raw);
    if (norm.length < 7) { toast('Digite a placa completa, com 7 caracteres (ex.: ABC1D23).', 'error'); const el = byId('ed-plate'); if (el) el.focus(); return; }
    const v = (s.vehicles || []).find((x) => U.plate(x.plate) === norm);
    if (!v) { toast(`Nenhum veículo com a placa ${U.fmtPlate(norm)}. Cadastre-o pelo botão ao lado de Veículo.`, 'warn', 4500); return; }
    const c = (s.clients || []).find((x) => x.id === v.clientId);
    if (!c) { toast('O veículo encontrado está sem cliente válido. Cadastre o cliente e edite o veículo.', 'error', 4500); return; }
    const job = ed().job;
    job.clientId = c.id;
    selectVehicle(job, v.id);
    partsRefresh(['basics', 'diagram']);
    toast(`Localizado: ${(v.brand ? v.brand + ' ' : '') + v.model} · ${c.name}`, 'ok', 2800);
  };

  /* ============================================================
   *  DIAGRAMA: PEÇAS E SERVIÇOS
   * ============================================================ */
  function missingPanelItems(panelId) {
    const s = state();
    return (ed().job.items || []).filter((it) => {
      if (!(it.kind === 'panel' && it.panelId === panelId && it.serviceId)) return false;
      const svc = C.serviceOf(s, it.serviceId);
      return !svc || !svc.name || svc.active === false; // preserva itens de serviços removidos ou inativados
    });
  }

  function applyPanelSelection(panelId, serviceIds, factor) {
    const s = state();
    const job = ed().job;
    const keep = missingPanelItems(panelId);
    job.items = (job.items || []).filter((it) => !(it.kind === 'panel' && it.panelId === panelId));
    const wanted = new Set(serviceIds || []);
    (s.catalog || []).forEach((svc) => {
      if (!wanted.has(svc.id)) return;
      job.items.push({
        id: U.uid('it'), kind: 'panel', panelId, serviceId: svc.id, name: svc.name, qty: 1,
        price: Math.round(U.num(svc.price) * factor), cost: U.num(svc.cost)
      });
    });
    keep.forEach((it) => job.items.push(it));
  }

  function panelSheetSummary() {
    const E = ed();
    if (!E || !E.panelEdit) return;
    const pe = E.panelEdit;
    const s = state();
    let total = 0;
    (s.catalog || []).forEach((svc) => { if (pe.sel.has(svc.id)) total += Math.round(U.num(svc.price) * pe.factor); });
    const el = byId('ps-count');
    if (el) el.innerHTML = `<b>${pe.sel.size}</b> ${pe.sel.size === 1 ? 'serviço selecionado' : 'serviços selecionados'}${pe.sel.size ? ` · <b>${U.BRL(total)}</b>` : ''}`;
  }

  function openPanelSheet(panelId) {
    const s = state();
    const E = ed();
    if (!E) return;
    const panel = (LP.diagram && LP.diagram.byId && LP.diagram.byId[panelId]) || null;
    if (!panel) return;
    const job = E.job;
    const factor = factorOfJob(job);
    const sel = new Set((job.items || []).filter((it) => it.kind === 'panel' && it.panelId === panelId).map((it) => it.serviceId));
    E.panelEdit = { panelId, sel, factor };
    const services = orderedActiveServices(s);
    if (!services.length) {
      LP.ui.sheet({ title: panel.name, subtitle: 'Nenhum serviço ativo no catálogo', body: LP.ui.empty({ icon: 'sparkles', title: 'Catálogo vazio', text: 'Cadastre serviços no Catálogo para aplicá-los nas peças do carro.' }) });
      E.panelEdit = null;
      return;
    }
    const groups = {};
    services.forEach((svc) => { const k = svc.category || 'Outros'; (groups[k] = groups[k] || []).push(svc); });
    const cats = Object.keys(groups).sort((a, b) => {
      const ca = LP.defaults.SERVICE_CATS.indexOf(a), cb = LP.defaults.SERVICE_CATS.indexOf(b);
      return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
    });
    const body = `
      <div class="ps-top">
        <div class="ps-count" id="ps-count"></div>
        <button type="button" class="link-btn danger" onclick="LP.actions.panelClear()">Limpar peça</button>
      </div>
      ${cats.map((cat) => `<div class="ps-group">
        <div class="ps-cat">${e(cat)}</div>
        <div class="svc-opt-list">
          ${groups[cat].map((svc) => {
            const on = sel.has(svc.id);
            const price = Math.round(U.num(svc.price) * factor);
            return `<button type="button" class="svc-opt ${on ? 'on' : ''}" data-sid="${e(svc.id)}" onclick="LP.actions.panelToggle('${e(svc.id)}', this)">
              <span class="so-check">${ico('check', 13)}</span>
              <span class="so-main"><b>${e(svc.name)}</b><small>${U.n1(svc.hours || 0)}h · ${e(svc.category || '')}</small></span>
              <span class="so-price">${U.BRL(price)}${factor !== 1 ? `<small>base ${U.BRL(svc.price)}</small>` : ''}</span>
            </button>`;
          }).join('')}
        </div>
      </div>`).join('')}`;
    const footer = `
      <button type="button" class="btn btn-soft" onclick="LP.actions.panelApplyOther()">${ico('layers', 15)} Aplicar em outras peças</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.panelSave()">${ico('check', 16)} Salvar peça</button>`;
    LP.ui.sheet({ title: panel.name, subtitle: 'Escolha os serviços para esta peça do veículo', body, footer, wide: true, className: 'sheet-panel',
      onOpen() { panelSheetSummary(); } });
  }

  A.panelTap = function (panelId) {
    const E = ed();
    if (!E) return;
    if (E.applyMode && E.applyMode.length) {
      const s = state();
      const job = E.job;
      const factor = factorOfJob(job);
      E.applyMode.forEach((sid) => {
        const idx = job.items.findIndex((it) => it.kind === 'panel' && it.panelId === panelId && it.serviceId === sid);
        if (idx >= 0) { job.items.splice(idx, 1); return; }
        const svc = (s.catalog || []).find((x) => x.id === sid);
        if (!svc) return;
        job.items.push({ id: U.uid('it'), kind: 'panel', panelId, serviceId: sid, name: svc.name, qty: 1, price: Math.round(U.num(svc.price) * factor), cost: U.num(svc.cost) });
      });
      partsRefresh(['diagram', 'items', 'totals']);
      return;
    }
    openPanelSheet(panelId);
  };

  A.panelToggle = function (sid, el) {
    const pe = ed() && ed().panelEdit;
    if (!pe) return;
    if (pe.sel.has(sid)) pe.sel.delete(sid); else pe.sel.add(sid);
    const on = pe.sel.has(sid);
    if (el) el.classList.toggle('on', on);
    panelSheetSummary();
  };
  A.panelClear = function () {
    const pe = ed() && ed().panelEdit;
    if (!pe) return;
    pe.sel.clear();
    document.querySelectorAll('#sheet-root .svc-opt.on').forEach((el) => el.classList.remove('on'));
    panelSheetSummary();
  };
  A.panelSave = function () {
    const E = ed();
    if (!E || !E.panelEdit) return;
    const pe = E.panelEdit;
    applyPanelSelection(pe.panelId, Array.from(pe.sel), pe.factor);
    E.panelEdit = null;
    closeSheet();
    partsRefresh(['diagram', 'items', 'totals']);
    toast('Peça atualizada.', 'ok', 1700);
  };
  A.panelApplyOther = function () {
    const E = ed();
    if (!E || !E.panelEdit) return;
    const pe = E.panelEdit;
    if (!pe.sel.size) { toast('Selecione ao menos um serviço para aplicar nas outras peças.', 'warn'); return; }
    applyPanelSelection(pe.panelId, Array.from(pe.sel), pe.factor);
    E.applyMode = Array.from(pe.sel);
    E.panelEdit = null;
    closeSheet();
    partsRefresh(['diagram', 'items', 'totals']);
    const n = E.applyMode.length;
    toast(`Agora toque nas peças do carro para aplicar ${n === 1 ? 'este serviço' : `estes ${n} serviços`}. Toque de novo para remover.`, 'info', 4500);
  };
  A.endApply = function () {
    if (!ed()) return;
    ed().applyMode = null;
    partsRefresh(['diagram']);
  };

  /* ============================================================
   *  SERVIÇO SEM PEÇA
   * ============================================================ */
  A.extraService = function () {
    const s = state();
    const E = ed();
    if (!E) return;
    const factor = factorOfJob(E.job);
    const services = orderedActiveServices(s);
    if (!services.length) { toast('Cadastre serviços no Catálogo primeiro.', 'info'); return; }
    const groups = {};
    services.forEach((svc) => { const k = svc.category || 'Outros'; (groups[k] = groups[k] || []).push(svc); });
    const cats = Object.keys(groups).sort((a, b) => {
      const ca = LP.defaults.SERVICE_CATS.indexOf(a), cb = LP.defaults.SERVICE_CATS.indexOf(b);
      return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
    });
    const body = cats.map((cat) => `<div class="ps-group">
      <div class="ps-cat">${e(cat)}</div>
      <div class="svc-opt-list">
        ${groups[cat].map((svc) => `<button type="button" class="svc-opt" onclick="LP.actions.addExtraService('${e(svc.id)}')">
          <span class="so-check plus">${ico('plus', 13)}</span>
          <span class="so-main"><b>${e(svc.name)}</b><small>${U.n1(svc.hours || 0)}h${svc.description ? ' · ' + e(svc.description) : ''}</small></span>
          <span class="so-price">${U.BRL(Math.round(U.num(svc.price) * factor))}${factor !== 1 ? `<small>base ${U.BRL(svc.price)}</small>` : ''}</span>
        </button>`).join('')}
      </div></div>`).join('');
    LP.ui.sheet({ title: 'Serviço sem peça', subtitle: 'Para serviços que não ficam em uma peça específica do diagrama', body, wide: true });
  };
  A.addExtraService = function (sid) {
    const s = state();
    const E = ed();
    if (!E) return;
    const svc = (s.catalog || []).find((x) => x.id === sid);
    if (!svc) return;
    const factor = factorOfJob(E.job);
    E.job.items.push({ id: U.uid('it'), kind: 'service', serviceId: svc.id, name: svc.name, qty: 1, price: Math.round(U.num(svc.price) * factor), cost: U.num(svc.cost) });
    closeSheet();
    partsRefresh(['items', 'totals']);
    toast(`${svc.name} adicionado.`, 'ok', 1800);
  };

  /* ============================================================
   *  ITENS: PEÇAS, INSUMOS, CUSTOS/TERCEIROS
   * ============================================================ */
  A.edAddPart = function () {
    const E = ed();
    if (!E) return;
    const it = { id: U.uid('it'), kind: 'part', name: '', qty: 1, price: 0, cost: 0 };
    E.job.items.push(it);
    partsRefresh(['items', 'totals']);
    setTimeout(() => {
      const inputs = document.querySelectorAll('.it-name-input');
      const last = inputs[inputs.length - 1];
      if (last) { last.focus(); last.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }, 40);
  };

  A.feeForm = function () {
    const E = ed();
    if (!E) return;
    const margin = U.num((state().settings.quote || {}).defaultMargin);
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="fee-name">Descrição *</label><input class="input" id="fee-name" maxlength="90" placeholder="Ex.: Guincho, recuperação de roda, serviço de terceiro..." value=""></div>
        <div class="field"><label for="fee-cost">Custo (R$)</label><input class="input" id="fee-cost" type="number" inputmode="decimal" min="0" step="0.01" value="0" oninput="LP.actions.feePreview()"></div>
        <div class="field"><label for="fee-margin">Margem (%)</label><input class="input" id="fee-margin" type="number" inputmode="decimal" min="0" step="1" value="${margin}" oninput="LP.actions.feePreview()"></div>
        <div class="field full"><label for="fee-price">Preço cobrado do cliente (R$) *</label><input class="input" id="fee-price" type="number" inputmode="decimal" min="0" step="0.01" value="0"></div>
      </div>
      <div class="hint-line">${ico('info', 14)} O preço é calculado pelo custo + margem, mas você pode digitar outro valor. O custo entra no lucro da OS e não aparece para o cliente.</div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveFee()">${ico('plus', 16)} Adicionar custo</button>`;
    LP.ui.sheet({ title: 'Custo / serviço de terceiros', subtitle: 'Guincho, peça sob encomenda, repasse a parceiro...', body, footer,
      onOpen() { const el = byId('fee-name'); if (el) el.focus(); } });
  };
  A.feePreview = function () {
    const cost = U.num(val('fee-cost'));
    const margin = Math.max(0, U.num(val('fee-margin')));
    const el = byId('fee-price');
    if (el) el.value = (Math.round(cost * (1 + margin / 100) * 100) / 100).toFixed(2);
  };
  A.saveFee = function () {
    const E = ed();
    if (!E) return;
    const name = String(val('fee-name') || '').trim();
    const cost = Math.max(0, U.num(val('fee-cost')));
    const price = Math.max(0, U.num(val('fee-price')));
    if (!name) { toast('Informe a descrição do custo/terceiro.', 'error'); const el = byId('fee-name'); if (el) el.focus(); return; }
    if (price <= 0 && cost <= 0) { toast('Informe o custo e/ou o preço cobrado do cliente.', 'error'); return; }
    E.job.items.push({ id: U.uid('it'), kind: 'fee', name, qty: 1, price, cost });
    closeSheet();
    partsRefresh(['items', 'totals']);
    toast('Custo adicionado ao orçamento.', 'ok', 1800);
  };

  A.edAddProduct = function () {
    const s = state();
    const E = ed();
    if (!E) return;
    const pid = val('ed-prod-select');
    if (!pid) { toast('Escolha um insumo na lista para adicionar.', 'info'); const el = byId('ed-prod-select'); if (el) el.focus(); return; }
    const p = C.productOf(s, pid);
    if (!p) { toast('Insumo não encontrado no estoque.', 'error'); return; }
    E.job.items.push({
      id: U.uid('it'), kind: 'product', productId: p.id, name: p.name, qty: 1, price: U.num(p.price), cost: U.num(p.cost), unit: p.unit || 'un'
    });
    partsRefresh(['items', 'totals']);
    const el = byId('ed-prod-select');
    if (el) el.value = '';
    toast(`${p.name} adicionado. Ajuste a quantidade usada.`, 'ok', 2200);
  };

  A.edItemField = function (id, field, value) {
    const E = ed();
    if (!E) return;
    const it = (E.job.items || []).find((x) => x.id === id);
    if (!it) return;
    if (field === 'name') { it.name = value; return; }
    it[field] = value === '' ? 0 : U.num(value);
    partsRefresh(['totals']);
  };
  A.edRemoveItem = function (id) {
    const E = ed();
    if (!E) return;
    E.job.items = (E.job.items || []).filter((x) => x.id !== id);
    partsRefresh(['diagram', 'items', 'totals']);
  };
  A.edSetDiscount = function (value) {
    const E = ed();
    if (!E) return;
    E.job.discount = value === '' ? 0 : Math.max(0, U.num(value));
    partsRefresh(['totals']);
  };

  /* ============================================================
   *  FOTOS ANTES / DEPOIS
   * ============================================================ */
  A.edPhotos = async function (input, kind) {
    const E = ed();
    if (!E || !input) return;
    const files = Array.from(input.files || []);
    input.value = '';
    if (!files.length) return;
    const job = E.job;
    job.photos = job.photos || { before: [], after: [] };
    const arr = job.photos[kind] = job.photos[kind] || [];
    let added = 0, skipped = 0;
    for (const f of files) {
      if (arr.length >= 12) { skipped++; continue; }
      try {
        const data = await LP.ui.compressImage(f, { maxSide: 1000, quality: 0.7, bg: '#ffffff' });
        if (data) { arr.push(data); added++; } else skipped++;
      } catch (err) { console.warn('Falha ao processar foto', err); skipped++; }
    }
    if (added) {
      partsRefresh(['photos']);
      toast(`${added} foto${added === 1 ? '' : 's'} adicionada${added === 1 ? '' : 's'} em ${kind === 'before' ? 'Antes' : 'Depois'}.`, 'ok', 2200);
    }
    if (skipped) toast(`${skipped} arquivo${skipped === 1 ? '' : 's'} ignorado${skipped === 1 ? '' : 's'} (limite de 12 fotos por lado ou imagem inválida).`, 'warn', 4200);
  };
  A.edPhotoRemove = function (kind, idx) {
    const E = ed();
    if (!E) return;
    const arr = (E.job.photos && E.job.photos[kind]) || [];
    if (idx < 0 || idx >= arr.length) return;
    arr.splice(idx, 1);
    partsRefresh(['photos']);
  };
  A.lightboxEditor = function (kind, idx) {
    const E = ed();
    if (!E) return;
    const arr = (E.job.photos && E.job.photos[kind]) || [];
    if (arr[idx]) LP.ui.lightbox(arr[idx], `${kind === 'before' ? 'Antes' : 'Depois'} ${idx + 1} de ${arr.length}`);
  };
  A.lightboxJob = function (jobId, kind, idx) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const arr = (job.photos && job.photos[kind]) || [];
    if (arr[idx]) LP.ui.lightbox(arr[idx], `${C.jobDocShort(job)} nº ${job.number} · ${kind === 'before' ? 'Antes' : 'Depois'} ${idx + 1} de ${arr.length}`);
  };

  /* ============================================================
   *  SALVAR / CANCELAR
   * ============================================================ */
  A.edCancel = async function () {
    const E = ed();
    if (!E) { LP.app.go('#/servicos'); return; }
    const job = E.job;
    const blankNew = E.isNew && !job.clientId && !(job.items || []).length && !(job.photos.before.length || job.photos.after.length) && !job.complaint && !job.diagnosis && !job.notes;
    if (!blankNew) {
      const ok = await LP.ui.confirm({
        title: 'Descartar alterações?', danger: true, icon: 'alert', confirmText: 'Descartar e sair', cancelText: 'Continuar editando',
        message: E.isNew ? 'O orçamento que você está montando ainda não foi salvo e será perdido.' : 'As alterações feitas neste orçamento/OS que ainda não foram salvas serão perdidas.'
      });
      if (!ok) return;
    }
    LP.editor = null;
    LP.editorKey = null;
    LP.pendingEditor = null;
    LP.app.go(E.isNew ? '#/servicos' : '#/orcamento/' + job.id);
  };

  A.saveJob = async function (mode) {
    const s = state();
    const E = ed();
    if (!E) return;
    const job = E.job;
    const isNew = E.isNew;
    if (isNew && LP.store.isCreationBlocked()) {
      toast('Licença expirada: salvar um novo orçamento/OS está bloqueado. Ative uma licença para continuar.', 'warn', 4800);
      if (LP.app && LP.app.showLicenseBlock) LP.app.showLicenseBlock();
      return;
    }
    const oldJob = isNew ? null : C.jobOf(s, job.id);
    const sendMode = mode === 'send' && ['orcamento', 'enviado'].includes(job.status);

    // validações
    if (!job.clientId || !(s.clients || []).some((c) => c.id === job.clientId)) {
      toast('Selecione o cliente do orçamento antes de salvar.', 'error', 3600);
      partsRefresh(['basics', 'diagram']);
      const el = byId('ed-client'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
      return;
    }
    if (!job.vehicleId || !(s.vehicles || []).some((v) => v.id === job.vehicleId)) {
      toast('Selecione o veículo do cliente antes de salvar.', 'error', 3600);
      partsRefresh(['basics', 'diagram']);
      const el = byId('ed-vehicle'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
      return;
    }
    const veh = C.vehicleOf(s, job.vehicleId);
    if (veh.clientId !== job.clientId) {
      toast('O veículo selecionado não pertence a este cliente. Escolha outro veículo.', 'error', 4200);
      partsRefresh(['basics', 'diagram']);
      return;
    }

    // normalizações
    job.items = (job.items || []).filter((it) => !(it.kind === 'part' && !String(it.name || '').trim() && U.num(it.qty || 0) <= 1 && U.num(it.price) <= 0 && U.num(it.cost) <= 0));
    job.items.forEach((it) => {
      it.qty = it.qty === '' || it.qty == null ? 1 : Math.max(0, U.num(it.qty));
      if (it.kind === 'part') it.name = String(it.name || '').trim();
      if (it.kind === 'product') {
        const p = C.productOf(s, it.productId);
        if (p) { it.name = p.name; it.unit = p.unit || it.unit || 'un'; }
      }
      it.price = Math.max(0, U.num(it.price));
      it.cost = Math.max(0, U.num(it.cost));
    });
    job.items = job.items.filter((it) => !(it.kind === 'part' && !it.name));
    if (!job.items.length) {
      toast('Adicione ao menos um serviço, peça, insumo ou custo ao orçamento antes de salvar.', 'error', 4200);
      const el = byId('ed-diagram'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    job.discount = Math.max(0, U.num(job.discount));
    job.validityDays = Math.max(1, Math.round(U.num(job.validityDays) || 7));
    job.warrantyDays = Math.max(0, Math.round(U.num(job.warrantyDays) || 0));
    job.kmIn = job.kmIn === '' || job.kmIn == null ? '' : Math.max(0, U.num(job.kmIn));
    ['complaint', 'diagnosis', 'notes', 'internalNotes', 'payTerms'].forEach((k) => { job[k] = String(job[k] == null ? '' : job[k]).trim(); });
    ['paintCode', 'paintManufacturer', 'paintNotes'].forEach((k) => { job[k] = String(job[k] == null ? '' : job[k]).trim(); });
    job.inspection = job.inspection || { belongings: [], notes: '' };
    job.inspection.notes = String(job.inspection.notes || '').trim();
    job.createdDate = job.createdDate || U.todayISO();
    if (!job.paymentMethod) job.paymentMethod = 'Pix';
    if (!Array.isArray(job.photos.before)) job.photos.before = [];
    if (!Array.isArray(job.photos.after)) job.photos.after = [];

    const now = nowISO();
    const wasStatus = oldJob ? oldJob.status : 'orcamento';
    let oldSnapshot = null;
    if (isNew) {
      job.id = U.uid('j-');
      job.number = ++s.settings.seq.job;
      job.approval = Object.assign({ sentAt: '', approvedAt: '', approverName: '', code: '' }, job.approval || {});
      job.payments = [];
      job.stockDeducted = false;
      job.followUp = null;
      job.history = [];
      job.createdAt = now;
      job.updatedAt = now;
      s.jobs.push(job);
      job.history.push({ id: U.uid('h'), at: now, text: `Orçamento nº ${job.number} criado` });
    } else {
      // aplica alterações no objeto real do estado (preserva referências e dados não editados)
      const target = oldJob;
      // snapshot antes de sobrescrever: necessário para estornar o estoque dos itens antigos
      oldSnapshot = {
        id: target.id, number: target.number, status: target.status,
        items: U.clone(target.items || []), stockDeducted: !!target.stockDeducted
      };
      const preserve = {
        id: target.id, number: target.number, createdAt: target.createdAt, payments: target.payments || [],
        approval: Object.assign({}, target.approval || {}), deliveredDate: target.deliveredDate || '',
        followUp: target.followUp || null, stockDeducted: !!target.stockDeducted,
        history: target.history || [], approvedAt: target.approvedAt || ''
      };
      if (target.clientId !== job.clientId || target.vehicleId !== job.vehicleId) {
        // veículo/cliente alterados: nada extra
      }
      Object.keys(job).forEach((k) => { target[k] = job[k]; });
      Object.assign(target, preserve);
      target.updatedAt = now;
    }

    const real = oldJob || job; // registro persistido no estado

    // Módulo 2: a ficha de tinta preenchida na OS passa a ser a ficha atual do veículo (o histórico fica nas OS)
    if (real.paintCode || real.paintManufacturer || real.paintNotes) {
      const pv = C.vehicleOf(s, real.vehicleId);
      if (pv && pv.id) { pv.paintCode = real.paintCode || ''; pv.paintManufacturer = real.paintManufacturer || ''; pv.paintNotes = real.paintNotes || ''; pv.updatedAt = now; }
    }

    // transição de status por "Salvar e enviar"
    if (sendMode && real.status === 'orcamento') {
      real.status = 'enviado';
      real.approval = real.approval || {};
      real.approval.sentAt = now;
      real.history.push({ id: U.uid('h'), at: now, text: `Orçamento enviado ao cliente — aguardando aprovação` });
    } else if (sendMode && real.status === 'enviado') {
      real.history.push({ id: U.uid('h'), at: now, text: 'Orçamento atualizado' });
    } else if (!isNew) {
      real.history.push({ id: U.uid('h'), at: now, text: (wasStatus === 'aprovado' || C.isProductionStatus(wasStatus)) ? 'Dados da ordem de serviço atualizados' : 'Orçamento atualizado' });
    }
    real.updatedAt = now;

    // etapas sincronizadas com os serviços
    C.syncSteps(real, s);

    // estoque: se a OS já baixou insumos, estorna com o snapshot antigo quando os produtos mudaram
    // ou quando a OS saiu de produção; em seguida re-sincroniza com os itens/status atuais.
    if (oldSnapshot) {
      const prodSig = (items) => (items || [])
        .filter((it) => it.kind === 'product')
        .map((it) => `${it.productId}:${U.num(it.qty)}`)
        .sort().join('|');
      const oldSig = prodSig(oldSnapshot.items);
      const newSig = prodSig(real.items);
      const stillProd = C.isProductionStatus(real.status);
      if (oldSnapshot.stockDeducted && (oldSig !== newSig || !stillProd)) {
        C.restoreStock(s, {
          id: oldSnapshot.id, number: oldSnapshot.number,
          items: oldSnapshot.items, stockDeducted: true
        });
        real.stockDeducted = false;
      }
    }
    C.syncStockForStatus(s, real);

    try {
      await LP.store.save();
    } catch (err) { /* store.save nunca rejeita */ }
    if (LP.store.lastError) {
      toast('Atenção: armazenamento cheio ou indisponível. Exporte um backup e remova fotos antigas. (' + LP.store.lastError + ')', 'error', 6500);
    }
    LP.editor = null;
    LP.editorKey = null;
    LP.pendingEditor = null;
    LP.app.ui.detailJobId = real.id;
    toast(isNew ? `Orçamento nº ${real.number} salvo.` : 'Alterações salvas.', 'ok', 2600);
    LP.app.go('#/orcamento/' + real.id);
  };
})();
