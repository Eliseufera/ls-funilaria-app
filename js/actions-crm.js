/* LS — ações de clientes e veículos */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const C = LP.calc;
  const e = U.esc;
  const ico = LP.icon;
  const A = LP.actions = LP.actions || {};

  const state = () => LP.store.state;
  const toast = (m, t, ms) => LP.ui.toast(m, t || 'info', ms);
  const closeSheet = () => LP.ui.closeSheet();
  const byId = (id) => document.getElementById(id);
  const val = (id) => { const el = byId(id); return el ? el.value : ''; };
  const refresh = (opts) => LP.app.refresh(opts && typeof opts === 'object' ? opts : { keepScroll: true });
  const nowISO = () => new Date().toISOString();

  /* ============================================================
   *  CLIENTES
   * ============================================================ */
  A.clientForm = function (id, where) {
    const s = state();
    const c = id ? C.clientOf(s, id) : null;
    if (id && !(s.clients || []).some((x) => x.id === id)) { toast('Cliente não encontrado.', 'error'); return; }
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="cf-name">Nome completo / Razão social *</label><input class="input" id="cf-name" maxlength="90" autocomplete="off" placeholder="Ex.: João da Silva" value="${e(c ? c.name : '')}"></div>
        <div class="field"><label for="cf-phone">Telefone / WhatsApp</label><input class="input" id="cf-phone" type="tel" inputmode="tel" placeholder="(11) 99999-0000" value="${e(c ? c.phone : '')}"></div>
        <div class="field"><label for="cf-doc">CPF / CNPJ</label><input class="input" id="cf-doc" inputmode="numeric" placeholder="000.000.000-00" value="${e(c ? c.doc : '')}"></div>
        <div class="field"><label for="cf-email">E-mail</label><input class="input" id="cf-email" type="email" placeholder="cliente@email.com" value="${e(c ? c.email : '')}"></div>
        <div class="field"><label for="cf-city">Cidade / UF</label><input class="input" id="cf-city" placeholder="Ex.: São Paulo - SP" value="${e(c ? c.city : '')}"></div>
        <div class="field full"><label for="cf-address">Endereço</label><input class="input" id="cf-address" placeholder="Rua, número, bairro" value="${e(c ? c.address : '')}"></div>
        <div class="field full"><label for="cf-notes">Observações</label><textarea class="textarea" id="cf-notes" rows="2" placeholder="Preferências de contato, histórico, indicação...">${e(c ? c.notes : '')}</textarea></div>
      </div>`;
    const footer = `
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveClient('${c ? e(c.id) : ''}','${e(where || '')}')">${ico('save', 16)} ${c ? 'Salvar cliente' : 'Cadastrar cliente'}</button>`;
    LP.ui.sheet({
      title: c ? 'Editar cliente' : 'Novo cliente',
      subtitle: c ? c.name : 'Cadastre para vincular veículos e orçamentos',
      body, footer,
      onOpen() { const el = byId('cf-name'); if (el) el.focus(); }
    });
  };

  A.saveClient = function (id, where) {
    const s = state();
    const name = String(val('cf-name') || '').trim();
    if (name.length < 2) { toast('Informe o nome do cliente.', 'error'); const el = byId('cf-name'); if (el) el.focus(); return; }
    const data = {
      name,
      phone: String(val('cf-phone') || '').trim(),
      doc: String(val('cf-doc') || '').trim(),
      email: String(val('cf-email') || '').trim(),
      city: String(val('cf-city') || '').trim(),
      address: String(val('cf-address') || '').trim(),
      notes: String(val('cf-notes') || '').trim(),
      updatedAt: nowISO()
    };
    let client;
    if (id) {
      client = (s.clients || []).find((x) => x.id === id);
      if (!client) { toast('Cliente não encontrado.', 'error'); return; }
      Object.assign(client, data);
    } else {
      client = Object.assign({ id: U.uid('c-'), createdAt: nowISO() }, data);
      s.clients.push(client);
    }
    LP.store.save();
    closeSheet();
    if (where === 'editor' && LP.editor) {
      if (!id) {
        LP.editor.job.clientId = client.id;
        LP.editor.job.vehicleId = '';
      }
      LP.views.refreshEditorParts(['basics', 'diagram']);
      toast(id ? 'Cliente atualizado.' : 'Cliente cadastrado e selecionado no orçamento.', 'ok');
      return;
    }
    if (where === 'detail') {
      toast('Cliente atualizado.', 'ok');
      A.clientDetail(client.id);
      return;
    }
    if (where === 'vehicleForm') {
      // veio do botão "Novo cliente" dentro do formulário de veículo: reabre o veículo já com o cliente criado
      toast('Cliente cadastrado e selecionado.', 'ok');
      A.vehicleForm(null, 'vehicleForm', client.id);
      return;
    }
    refresh(true);
    toast(id ? 'Cliente atualizado.' : 'Cliente cadastrado.', 'ok');
  };

  A.clientDetail = function (id) {
    const s = state();
    const c = (s.clients || []).find((x) => x.id === id);
    if (!c) { toast('Cliente não encontrado.', 'error'); return; }
    const st = C.clientStats(s, id);
    const vehs = st.vehicles;
    const jobs = st.jobs.slice().sort((a, b) => Number(b.number) - Number(a.number));
    const vRows = vehs.length ? vehs.map((v) => `<div class="mini-item">
        ${LP.ui.plateChip(v.plate)}
        <div class="mini-main">
          <div class="mini-title">${e((v.brand ? v.brand + ' ' : '') + v.model)}</div>
          <div class="mini-sub">${e(v.year || '—')} · ${e(v.color || '—')} · ${U.n0(v.km || 0)} km · ${e((LP.defaults.SIZES.find((x) => x.id === v.size) || {}).label || 'Hatch')}</div>
        </div>
        <div class="mini-end row-btns">
          <button type="button" class="btn btn-soft btn-xs" title="Novo orçamento para este veículo" onclick="LP.actions.startQuoteFor('${e(c.id)}','${e(v.id)}')">${ico('plus', 13)} Orçamento</button>
          <button type="button" class="icon-btn sm" title="Ver veículo" aria-label="Ver veículo" onclick="LP.actions.vehicleDetail('${e(v.id)}')">${ico('chevronRight', 16)}</button>
        </div>
      </div>`).join('') : `<div class="mini-ok dim">${ico('car', 15)} Nenhum veículo cadastrado para este cliente.</div>`;
    const jRows = jobs.length ? jobs.slice(0, 12).map((j) => {
      const v = C.vehicleOf(s, j.vehicleId);
      const t = C.jobTotals(j);
      return `<button type="button" class="mini-item as-btn" onclick="LP.ui.closeSheet();LP.app.go('#/orcamento/${e(j.id)}')">
        <span class="doc-ic-box">${ico(['orcamento', 'enviado'].includes(j.status) ? 'file' : C.isShopStatus(j.status) ? 'wrench' : j.status === 'entregue' ? 'checkCircle' : 'x', 16)}</span>
        <span class="mini-main">
          <span class="mini-title">${e(C.jobDocShort(j))} nº ${e(j.number)} <span class="mut">· ${e((v.brand ? v.brand + ' ' : '') + v.model)}</span></span>
          <span class="mini-sub">${U.fmtDate(j.createdDate)} · ${e(C.statusMeta(j.status).label)}</span>
        </span>
        <span class="mini-end"><b>${U.BRL(t.total)}</b></span>
      </button>`;
    }).join('') : `<div class="mini-ok dim">${ico('file', 15)} Nenhum orçamento ou OS para este cliente.</div>`;

    const body = `
      <div class="cd-top">
        ${LP.ui.avatar(c.name, 56)}
        <div class="cd-id">
          <h4>${e(c.name)}</h4>
          <p>${c.phone ? `<a href="${e(U.waLink(c.phone))}" target="_blank" rel="noopener">${ico('whatsapp', 13)} ${e(c.phone)}</a>` : 'Sem telefone'}${c.doc ? ' · ' + e(c.doc) : ''}</p>
          ${c.email ? `<p>${ico('message', 13)} ${e(c.email)}</p>` : ''}
          ${(c.address || c.city) ? `<p>${ico('mapPin', 13)} ${e([c.address, c.city].filter(Boolean).join(' — '))}</p>` : ''}
        </div>
        <div class="cd-top-btns">
          ${c.phone ? `<a class="btn btn-wa btn-sm" href="${e(U.waLink(c.phone))}" target="_blank" rel="noopener">${ico('whatsapp', 15)} WhatsApp</a>` : ''}
          ${c.phone ? `<a class="btn btn-soft btn-sm" href="${e(U.telLink(c.phone))}">${ico('phone', 15)} Ligar</a>` : ''}
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.clientForm('${e(c.id)}','detail')">${ico('edit', 15)} Editar</button>
        </div>
      </div>
      ${c.notes ? `<div class="notes-box"><div class="info-label">Observações</div><p class="info-text">${e(c.notes)}</p></div>` : ''}
      <div class="cd-stats">
        <div><small>Orçamentos / OS</small><b>${st.jobs.length}</b></div>
        <div><small>Aprovados</small><b>${st.approvedCount}</b></div>
        <div><small>Total em serviços entregues</small><b>${U.BRL(st.totalSpent)}</b></div>
        <div><small>Recebido (todos os registros)</small><b>${U.BRL(st.received)}</b></div>
      </div>
      <div class="cd-sec-head"><h4>${ico('car', 16)} Veículos (${vehs.length})</h4><button type="button" class="btn btn-soft btn-xs" onclick="LP.actions.vehicleForm(null,'clientDetail','${e(c.id)}')">${ico('plus', 13)} Novo veículo</button></div>
      <div class="mini-list">${vRows}</div>
      <div class="cd-sec-head"><h4>${ico('file', 16)} Histórico de orçamentos e OS</h4></div>
      <div class="mini-list">${jRows}</div>`;

    const footer = `
      <button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteClient('${e(c.id)}')">${ico('trash', 15)} Excluir</button>
      <span class="spacer"></span>
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Fechar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.startQuoteFor('${e(c.id)}','')">${ico('plus', 16)} Novo orçamento</button>`;
    LP.ui.sheet({ title: 'Ficha do cliente', subtitle: st.lastVisit ? `Última entrega em ${U.fmtDate(st.lastVisit)}` : 'Cliente desde ' + U.fmtDate(c.createdAt || ''), body, footer, wide: true, className: 'sheet-client' });
  };

  A.deleteClient = async function (id) {
    const s = state();
    const c = (s.clients || []).find((x) => x.id === id);
    if (!c) return;
    const jobsCount = (s.jobs || []).filter((j) => j.clientId === id).length;
    if (jobsCount > 0) { toast(`Não é possível excluir: existem ${jobsCount} orçamento(s)/OS deste cliente. Exclua os registros antes.`, 'error', 4500); return; }
    const vehCount = (s.vehicles || []).filter((v) => v.clientId === id).length;
    const ok = await LP.ui.confirm({
      title: 'Excluir cliente?', danger: true, icon: 'trash', confirmText: 'Excluir cliente',
      message: `Cliente: <b>${e(c.name)}</b>${vehCount ? `<br>${vehCount} veículo(s) cadastrado(s) também serão removidos.` : ''}<br>Esta ação não pode ser desfeita.`
    });
    if (!ok) return;
    closeSheet();
    s.clients = s.clients.filter((x) => x.id !== id);
    s.vehicles = (s.vehicles || []).filter((v) => v.clientId !== id);
    if (LP.editor && LP.editor.job.clientId === id) {
      LP.editor.job.clientId = '';
      LP.editor.job.vehicleId = '';
      LP.pendingEditor = null;
      LP.views.refreshEditorParts(['basics', 'diagram']);
    }
    LP.store.save();
    refresh(true);
    toast('Cliente excluído.', 'ok');
  };

  /* ============================================================
   *  VEÍCULOS
   * ============================================================ */
  function prefillNewVehicle(vehicleId) {
    const s = state();
    return { id: '', clientId: vehicleId || '', type: 'car', plate: '', brand: '', model: '', year: '', color: '', fuel: 'Flex', size: 'hatch', km: '', vin: '', notes: '', paintCode: '', paintManufacturer: '', paintNotes: '' };
  }

  A.vehicleForm = function (id, where, presetClientId) {
    const s = state();
    const existing = id ? (s.vehicles || []).find((v) => v.id === id) : null;
    if (id && !existing) { toast('Veículo não encontrado.', 'error'); return; }
    const fromEditor = where === 'editor';
    if (fromEditor && (!LP.editor || !LP.editor.job.clientId)) { toast('Selecione o cliente no orçamento antes de cadastrar o veículo.', 'info', 3600); return; }
    const fixedClientId = fromEditor ? LP.editor.job.clientId : '';
    const v = existing || prefillNewVehicle(presetClientId || '');
    const clientId = fixedClientId || v.clientId || '';
    const clients = U.sortBy(s.clients || [], (c) => c.name || '');
    const sizes = LP.defaults.SIZES, fuels = LP.defaults.FUELS;
    const isMoto = (v.type || 'car') === 'motorcycle';
    const body = `
      <div class="form-grid">
        <div class="field full">
          <label for="vf-client">Proprietário / cliente *</label>
          ${fromEditor
            ? `<input class="input" value="${e(C.clientOf(s, fixedClientId).name)}" disabled><input type="hidden" id="vf-client" value="${e(fixedClientId)}">`
            : `<div class="input-group">
                 <select class="select" id="vf-client">
                   <option value="">Selecione o cliente...</option>
                   ${clients.map((c) => `<option value="${e(c.id)}" ${c.id === clientId ? 'selected' : ''}>${e(c.name)}${c.phone ? ' — ' + e(c.phone) : ''}</option>`).join('')}
                 </select>
                 <button type="button" class="btn btn-soft btn-icon" title="Cadastrar novo cliente" aria-label="Novo cliente" onclick="LP.actions.clientForm(null,'vehicleForm')">${ico('userPlus', 16)}</button>
               </div>`}
        </div>
        <div class="field"><label for="vf-type">Tipo de veículo *</label><select class="select" id="vf-type" onchange="LP.actions.vehicleTypeChanged(this.value)"><option value="car" ${!isMoto ? 'selected' : ''}>Carro</option><option value="motorcycle" ${isMoto ? 'selected' : ''}>Moto</option></select></div>
        <div class="field"><label for="vf-plate">Placa *</label><input class="input plate-input" id="vf-plate" maxlength="10" placeholder="ABC1D23 ou ABC1234" autocomplete="off" value="${e(U.fmtPlate(v.plate))}"></div>
        <div class="field vf-car-only" id="vf-size-wrap" ${isMoto ? 'style="display:none"' : ''}><label for="vf-size">Porte do veículo</label><select class="select" id="vf-size">${sizes.map((sz) => `<option value="${sz.id}" ${(v.size || 'hatch') === sz.id ? 'selected' : ''}>${e(sz.label)}</option>`).join('')}</select></div>
        <div class="field"><label for="vf-brand">Marca</label><input class="input" id="vf-brand" maxlength="30" placeholder="Ex.: Volkswagen" value="${e(v.brand || '')}"></div>
        <div class="field"><label for="vf-model">Modelo *</label><input class="input" id="vf-model" maxlength="40" placeholder="Ex.: Polo Highline" value="${e(v.model || '')}"></div>
        <div class="field"><label for="vf-year">Ano</label><input class="input" id="vf-year" type="number" inputmode="numeric" min="1950" max="2100" placeholder="Ex.: 2022" value="${e(v.year || '')}"></div>
        <div class="field"><label for="vf-color">Cor</label><input class="input" id="vf-color" maxlength="30" placeholder="Ex.: Prata" value="${e(v.color || '')}"></div>
        <div class="field vf-car-only" id="vf-km-wrap" ${isMoto ? 'style="display:none"' : ''}><label for="vf-km">KM atual</label><input class="input" id="vf-km" type="number" inputmode="numeric" min="0" placeholder="Ex.: 68400" value="${e(v.km != null ? v.km : '')}"></div>
        <div class="field vf-car-only" id="vf-fuel-wrap" ${isMoto ? 'style="display:none"' : ''}><label for="vf-fuel">Combustível</label><select class="select" id="vf-fuel">${fuels.map((f) => `<option value="${e(f)}" ${(v.fuel || 'Flex') === f ? 'selected' : ''}>${e(f)}</option>`).join('')}</select></div>
        <div class="field vf-car-only" id="vf-vin-wrap" ${isMoto ? 'style="display:none"' : ''}><label for="vf-vin">Chassi / VIN (opcional)</label><input class="input" id="vf-vin" maxlength="30" autocomplete="off" value="${e(v.vin || '')}"></div>
        <div class="field full"><label for="vf-notes">Observações</label><input class="input" id="vf-notes" maxlength="160" placeholder="Detalhes do veículo, acessórios, particularidades..." value="${e(v.notes || '')}"></div>
        <div class="field full"><div class="ed-subhead">${ico('droplet', 15)} Ficha técnica de tinta <small>· opcional, uso interno</small></div></div>
        <div class="field"><label for="vf-paint-code">Código da cor original</label><input class="input" id="vf-paint-code" maxlength="80" placeholder="Ex.: código de fábrica da cor" value="${e(v.paintCode || '')}"></div>
        <div class="field"><label for="vf-paint-brand">Fabricante da tinta</label><select class="select" id="vf-paint-brand">${LP.views.paint.brandOptions(v.paintManufacturer)}</select></div>
        <div class="field full"><label for="vf-paint-notes">Observações de acerto de tonalidade</label><textarea class="textarea" id="vf-paint-notes" rows="2" maxlength="400" placeholder="Ex.: clarear 2 gotas de alumínio">${e(v.paintNotes || '')}</textarea></div>
      </div>
      <div class="hint-line vf-car-only" id="vf-size-hint" ${isMoto ? 'style="display:none"' : ''}>${ico('info', 14)} O porte define o fator aplicado aos preços dos serviços adicionados pelo diagrama (configurável em Configurações).</div>`;
    const footer = `
      ${existing ? `<button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteVehicle('${e(existing.id)}')">${ico('trash', 15)} Excluir</button><span class="spacer"></span>` : ''}
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveVehicle('${existing ? e(existing.id) : ''}','${e(where || '')}')">${ico('save', 16)} ${existing ? 'Salvar veículo' : 'Cadastrar veículo'}</button>`;
    LP.ui.sheet({
      title: existing ? 'Editar veículo' : 'Novo veículo',
      subtitle: existing ? `${v.brand ? v.brand + ' ' : ''}${v.model} · ${U.fmtPlate(v.plate)}` : 'Vincule o carro ao cliente e informe placa e porte',
      body, footer,
      onOpen() { const el = byId(existing ? 'vf-model' : 'vf-plate'); if (el) el.focus(); }
    });
  };

  A.vehicleTypeChanged = function (type) {
    const showCar = type !== 'motorcycle';
    document.querySelectorAll('#sheet-root .vf-car-only').forEach((el) => { el.style.display = showCar ? '' : 'none'; });
  };

  A.saveVehicle = function (id, where) {
    const s = state();
    const clientId = fromStr(val('vf-client'));
    const client = (s.clients || []).find((c) => c.id === clientId);
    if (!client) { toast('Selecione o proprietário do veículo.', 'error'); return; }
    const plate = U.plate(val('vf-plate'));
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) { toast('Placa inválida. Use 7 caracteres, ex.: ABC1D23 (Mercosul) ou ABC1234.', 'error', 4000); const el = byId('vf-plate'); if (el) el.focus(); return; }
    const model = String(val('vf-model') || '').trim();
    if (!model) { toast('Informe a marca/modelo do veículo.', 'error'); const el = byId('vf-model'); if (el) el.focus(); return; }
    const dup = (s.vehicles || []).find((x) => x.id !== id && U.plate(x.plate) === plate);
    if (dup) { toast(`Já existe um veículo com a placa ${U.fmtPlate(plate)} (${(C.clientOf(s, dup.clientId) || {}).name || 'outro cliente'}).`, 'error', 4500); return; }
    const sizes = LP.defaults.SIZES.map((x) => x.id);
    const type = val('vf-type') === 'motorcycle' ? 'motorcycle' : 'car';
    const data = {
      type,
      clientId,
      plate,
      brand: String(val('vf-brand') || '').trim(),
      model,
      year: val('vf-year') ? Math.round(U.num(val('vf-year'))) : '',
      color: String(val('vf-color') || '').trim(),
      km: type === 'motorcycle' ? '' : (val('vf-km') !== '' ? Math.max(0, U.num(val('vf-km'))) : ''),
      fuel: type === 'motorcycle' ? '' : (val('vf-fuel') || 'Flex'),
      size: type === 'motorcycle' ? '' : (sizes.includes(val('vf-size')) ? val('vf-size') : 'hatch'),
      vin: type === 'motorcycle' ? '' : String(val('vf-vin') || '').trim().toUpperCase(),
      notes: String(val('vf-notes') || '').trim(),
      updatedAt: nowISO()
    };
    if (byId('vf-paint-code')) { // Módulo 2 (opcional: só grava se o formulário tem os campos)
      data.paintCode = String(val('vf-paint-code') || '').trim();
      data.paintManufacturer = String(val('vf-paint-brand') || '').trim();
      data.paintNotes = String(val('vf-paint-notes') || '').trim();
    }
    let v;
    if (id) {
      v = (s.vehicles || []).find((x) => x.id === id);
      if (!v) { toast('Veículo não encontrado.', 'error'); return; }
      Object.assign(v, data);
    } else {
      v = Object.assign({ id: U.uid('v-'), createdAt: nowISO() }, data);
      s.vehicles.push(v);
    }
    LP.store.save();
    closeSheet();
    if (where === 'editor' && LP.editor) {
      LP.editor.job.clientId = v.clientId;
      LP.editor.job.vehicleId = v.id;
      if (v.km !== '' && v.km != null) LP.editor.job.kmIn = v.km;
      if (A.edPaintPrefill) A.edPaintPrefill(v);
      LP.views.refreshEditorParts(['basics', 'diagram']);
      toast('Veículo cadastrado e selecionado no orçamento.', 'ok');
      return;
    }
    if (where === 'clientDetail') {
      toast(id ? 'Veículo atualizado.' : 'Veículo cadastrado.', 'ok');
      A.clientDetail(v.clientId);
      return;
    }
    if (where === 'vehicleForm' || where === 'vehicleDetail') {
      toast(id ? 'Veículo atualizado.' : 'Veículo cadastrado.', 'ok');
      A.vehicleDetail(v.id);
      return;
    }
    refresh(true);
    toast(id ? 'Veículo atualizado.' : 'Veículo cadastrado.', 'ok');
  };

  function fromStr(s) { return String(s == null ? '' : s).trim(); }

  A.vehicleDetail = function (id) {
    const s = state();
    const v = (s.vehicles || []).find((x) => x.id === id);
    if (!v) { toast('Veículo não encontrado.', 'error'); return; }
    const c = C.clientOf(s, v.clientId);
    const jobs = (s.jobs || []).filter((j) => j.vehicleId === v.id).sort((a, b) => Number(b.number) - Number(a.number));
    const isMoto = v.type === 'motorcycle';
    const sizeLbl = (LP.defaults.SIZES.find((x) => x.id === v.size) || {}).label || 'Hatch';
    const jRows = jobs.length ? jobs.slice(0, 12).map((j) => `<button type="button" class="mini-item as-btn" onclick="LP.ui.closeSheet();LP.app.go('#/orcamento/${e(j.id)}')">
        <span class="doc-ic-box">${ico(['orcamento', 'enviado'].includes(j.status) ? 'file' : C.isShopStatus(j.status) ? 'wrench' : j.status === 'entregue' ? 'checkCircle' : 'x', 16)}</span>
        <span class="mini-main">
          <span class="mini-title">${e(C.jobDocShort(j))} nº ${e(j.number)}</span>
          <span class="mini-sub">${U.fmtDate(j.createdDate)} · ${e(C.statusMeta(j.status).label)}</span>
        </span>
        <span class="mini-end"><b>${U.BRL(C.jobTotals(j).total)}</b></span>
      </button>`).join('') : `<div class="mini-ok dim">${ico('file', 15)} Nenhum orçamento para este veículo ainda.</div>`;
    const body = `
      <div class="vd-hero">
        ${LP.ui.plateChip(v.plate)}
        <div class="vd-id">
          <h4>${e((v.brand ? v.brand + ' ' : '') + v.model)}</h4>
          <p>${e(C.clientOf(s, v.clientId).name)}${c.phone ? ' · ' + e(c.phone) : ''}</p>
        </div>
      </div>
      <div class="cd-stats vd-stats">
        <div><small>Ano</small><b>${e(v.year || '—')}</b></div>
        <div><small>Cor</small><b>${e(v.color || '—')}</b></div>
        <div><small>Tipo</small><b>${isMoto ? 'Moto' : 'Carro'}</b></div>
        ${!isMoto ? `<div><small>Combustível</small><b>${e(v.fuel || '—')}</b></div><div><small>Porte</small><b>${e(sizeLbl)}</b></div><div><small>KM</small><b>${v.km !== '' && v.km != null ? U.n0(v.km) + ' km' : '—'}</b></div><div><small>Chassi</small><b>${e(v.vin || '—')}</b></div>` : ''}
      </div>
      ${v.notes ? `<div class="notes-box"><div class="info-label">Observações</div><p class="info-text">${e(v.notes)}</p></div>` : ''}
      ${LP.views.paint ? LP.views.paint.cardHTML(s, v, null, false) : ''}
      <div class="cd-sec-head"><h4>${ico('file', 16)} Orçamentos e OS deste veículo</h4></div>
      <div class="mini-list">${jRows}</div>`;
    const footer = `
      <button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteVehicle('${e(v.id)}')">${ico('trash', 15)} Excluir</button>
      <span class="spacer"></span>
      <button type="button" class="btn btn-soft" onclick="LP.actions.vehicleForm('${e(v.id)}','vehicleDetail')">${ico('edit', 15)} Editar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.startQuoteFor('${e(v.clientId)}','${e(v.id)}')">${ico('plus', 16)} Novo orçamento</button>`;
    LP.ui.sheet({ title: 'Ficha do veículo', subtitle: `Cliente: ${c.name}`, body, footer, wide: true });
  };

  A.deleteVehicle = async function (id) {
    const s = state();
    const v = (s.vehicles || []).find((x) => x.id === id);
    if (!v) return;
    const count = (s.jobs || []).filter((j) => j.vehicleId === id).length;
    if (count > 0) { toast(`Não é possível excluir: existem ${count} orçamento(s)/OS vinculados a este veículo.`, 'error', 4500); return; }
    const ok = await LP.ui.confirm({
      title: 'Excluir veículo?', danger: true, icon: 'trash', confirmText: 'Excluir veículo',
      message: `Veículo: <b>${e((v.brand ? v.brand + ' ' : '') + v.model)} · ${e(U.fmtPlate(v.plate))}</b><br>Esta ação não pode ser desfeita.`
    });
    if (!ok) return;
    closeSheet();
    s.vehicles = s.vehicles.filter((x) => x.id !== id);
    if (LP.editor && LP.editor.job.vehicleId === id) {
      LP.editor.job.vehicleId = '';
      LP.views.refreshEditorParts(['basics', 'diagram']);
    }
    LP.store.save();
    refresh(true);
    toast('Veículo excluído.', 'ok');
  };

  A.startQuoteFor = function (clientId, vehicleId) {
    if (LP.store.isCreationBlocked()) {
      closeSheet();
      toast('Licença expirada: criar novos orçamentos e OS está bloqueado. Ative uma licença para continuar.', 'warn', 4600);
      if (LP.app && LP.app.showLicenseBlock) LP.app.showLicenseBlock();
      return;
    }
    closeSheet();
    LP.pendingEditor = { clientId: clientId || '', vehicleId: vehicleId || '' };
    LP.editor = null;
    LP.editorKey = null;
    LP.app.ui.detailJobId = '';
    LP.app.go('#/orcamento/novo');
  };
})();
