/* LS — ações de estoque, catálogo, agenda, financeiro e exportações */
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
  const checked = (id) => { const el = byId(id); return !!(el && el.checked); };
  const refresh = (opts) => LP.app.refresh(opts && typeof opts === 'object' ? opts : { keepScroll: true });
  const nowISO = () => new Date().toISOString();

  /* ============================================================
   *  ESTOQUE
   * ============================================================ */
  A.setStockFilter = function (kind, value) {
    if (kind === 'cat') LP.app.ui.stockCat = value || 'todos';
    if (kind === 'low') LP.app.ui.stockLow = value === true || value === 'true';
    refresh({ keepScroll: true });
  };
  A.clearStockFilters = function () {
    LP.app.ui.q.stock = '';
    LP.app.ui.stockCat = 'todos';
    LP.app.ui.stockLow = false;
    refresh({ keepScroll: true });
  };

  const UNITS = ['un', 'L', 'kg', 'galão', 'kit', 'rolo', 'par', 'm', 'cx', 'ml'];

  A.productForm = function (id) {
    const s = state();
    const p = id ? C.productOf(s, id) : null;
    if (id && !p) { toast('Insumo não encontrado.', 'error'); return; }
    const d = p || { name: '', category: 'Tintas', unit: 'un', qty: 0, min: 1, cost: 0, price: 0, supplier: '', location: '', active: true };
    const units = UNITS.includes(d.unit) || !d.unit ? UNITS : [d.unit].concat(UNITS);
    const cats = LP.defaults.PRODUCT_CATS.includes(d.category) ? LP.defaults.PRODUCT_CATS : [d.category].concat(LP.defaults.PRODUCT_CATS);
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="prf-name">Nome do insumo *</label><input class="input" id="prf-name" maxlength="90" placeholder="Ex.: Verniz PU HS 900ml" value="${e(d.name)}"></div>
        <div class="field"><label for="prf-cat">Categoria</label><select class="select" id="prf-cat">${cats.map((c) => `<option value="${e(c)}" ${(d.category || '') === c ? 'selected' : ''}>${e(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="prf-unit">Unidade</label><select class="select" id="prf-unit">${units.map((u) => `<option value="${e(u)}" ${(d.unit || 'un') === u ? 'selected' : ''}>${e(u)}</option>`).join('')}</select></div>
        <div class="field"><label for="prf-qty">Quantidade em estoque</label><input class="input" id="prf-qty" type="number" inputmode="decimal" min="0" step="0.1" value="${U.num(d.qty)}"></div>
        <div class="field"><label for="prf-min">Estoque mínimo (alerta)</label><input class="input" id="prf-min" type="number" inputmode="decimal" min="0" step="0.1" value="${U.num(d.min)}"></div>
        <div class="field"><label for="prf-cost">Custo unitário (R$)</label><input class="input" id="prf-cost" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(d.cost)}"></div>
        <div class="field"><label for="prf-price">Preço de venda sugerido (R$)</label><input class="input" id="prf-price" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(d.price)}"></div>
        <div class="field"><label for="prf-supplier">Fornecedor</label><input class="input" id="prf-supplier" maxlength="60" placeholder="Ex.: Casa das Tintas" value="${e(d.supplier || '')}"></div>
        <div class="field"><label for="prf-location">Localização / prateleira</label><input class="input" id="prf-location" maxlength="30" placeholder="Ex.: A1" value="${e(d.location || '')}"></div>
        <div class="field full"><label class="check-line"><input type="checkbox" id="prf-active" ${d.active !== false ? 'checked' : ''}> <span>Insumo ativo (aparece para adicionar em orçamentos e na lista de compras)</span></label></div>
      </div>
      <div class="hint-line">${ico('info', 14)} Quando uma OS com este insumo entra em produção, o app desconta a quantidade usada automaticamente e registra a movimentação.</div>`;
    const footer = `
      ${p ? `<button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteProduct('${e(p.id)}')">${ico('trash', 15)} Excluir</button><span class="spacer"></span>` : ''}
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveProduct('${p ? e(p.id) : ''}')">${ico('save', 16)} ${p ? 'Salvar insumo' : 'Cadastrar insumo'}</button>`;
    LP.ui.sheet({ title: p ? 'Editar insumo' : 'Novo insumo de estoque', subtitle: p ? p.name : 'Tintas, químicos, peças, EPI e materiais', body, footer, wide: true,
      onOpen() { const el = byId('prf-name'); if (el) el.focus(); } });
  };

  A.saveProduct = function (id) {
    const s = state();
    const name = String(val('prf-name') || '').trim();
    if (name.length < 2) { toast('Informe o nome do insumo.', 'error'); const el = byId('prf-name'); if (el) el.focus(); return; }
    const data = {
      name, category: val('prf-cat') || 'Outros', unit: val('prf-unit') || 'un',
      qty: Math.max(0, U.num(val('prf-qty'))), min: Math.max(0, U.num(val('prf-min'))),
      cost: Math.max(0, U.num(val('prf-cost'))), price: Math.max(0, U.num(val('prf-price'))),
      supplier: String(val('prf-supplier') || '').trim(), location: String(val('prf-location') || '').trim(),
      active: checked('prf-active'), updatedAt: nowISO()
    };
    if (id) {
      const p = (s.products || []).find((x) => x.id === id);
      if (!p) { toast('Insumo não encontrado.', 'error'); return; }
      const oldQty = U.num(p.qty);
      Object.assign(p, data);
      // registra ajuste manual se a quantidade mudou direto no cadastro
      if (Math.abs(U.num(p.qty) - oldQty) > 0.0001) {
        const delta = U.num(p.qty) - oldQty;
        s.stockMoves = s.stockMoves || [];
        s.stockMoves.push({ id: U.uid('mv'), date: U.todayISO(), productId: p.id, productName: p.name, qty: delta, type: 'adjust', reason: 'Ajuste no cadastro do insumo', jobId: '', cost: U.num(p.cost) });
      }
    } else {
      s.products.push(Object.assign({ id: U.uid('p-'), createdAt: nowISO(), supplier: '', location: '' }, data));
    }
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(id ? 'Insumo atualizado.' : 'Insumo cadastrado no estoque.', 'ok');
  };

  A.deleteProduct = async function (id) {
    const s = state();
    const p = C.productOf(s, id);
    if (!p) return;
    const ok = await LP.ui.confirm({
      title: 'Excluir insumo do estoque?', danger: true, icon: 'trash', confirmText: 'Excluir insumo',
      message: `Insumo: <b>${e(p.name)}</b> · ${U.n1(p.qty)} ${e(p.unit || 'un')} em estoque.<br>Orçamentos e OS já salvos mantêm o item e o custo como estavam. O histórico de movimentações é preservado.`
    });
    if (!ok) return;
    closeSheet();
    s.products = s.products.filter((x) => x.id !== id);
    LP.store.save();
    refresh(true);
    toast('Insumo excluído do estoque.', 'ok');
  };

  const MOVE_LABELS = { job: 'Consumo em OS', restore: 'Estorno de OS', purchase: 'Compra / fornecedor', adjust: 'Ajuste de inventário', loss: 'Perda / avaria', return: 'Devolução' };
  const ADJ_TYPES = {
    in: [['purchase', 'Compra / entrada de fornecedor'], ['return', 'Devolução de obra / estorno'], ['adjust', 'Ajuste de inventário (contagem)']],
    out: [['adjust', 'Uso interno / ajuste de inventário'], ['loss', 'Perda, vencimento ou avaria'], ['job', 'Consumo em serviço (sem OS)']]
  };

  A.stockAdjustForm = function (id, dir) {
    const s = state();
    const p = C.productOf(s, id);
    if (!p) { toast('Insumo não encontrado.', 'error'); return; }
    dir = dir === 'out' ? 'out' : 'in';
    const types = ADJ_TYPES[dir];
    const body = `
      <div class="pay-summary">
        <div><small>Insumo</small><b class="sm">${e(p.name)}</b></div>
        <div><small>Estoque atual</small><b class="${U.num(p.qty) <= U.num(p.min) ? 'neg' : ''}">${U.n1(p.qty)} ${e(p.unit || 'un')}</b></div>
        <div><small>Mínimo</small><b>${U.n1(p.min)} ${e(p.unit || 'un')}</b></div>
      </div>
      <div class="form-grid">
        <div class="field full"><label for="adj-type">Motivo da movimentação</label><select class="select" id="adj-type">${types.map(([k, l]) => `<option value="${k}">${e(l)}</option>`).join('')}</select></div>
        <div class="field"><label for="adj-qty">Quantidade (${dir === 'in' ? 'entrada' : 'saída'}) *</label><input class="input" id="adj-qty" type="number" inputmode="decimal" min="0.01" step="0.1" value="1"></div>
        <div class="field"><label for="adj-date">Data</label><input class="input" id="adj-date" type="date" value="${U.todayISO()}"></div>
        <div class="field full"><label for="adj-reason">Descrição (opcional)</label><input class="input" id="adj-reason" maxlength="100" placeholder="Ex.: Compra NF 1234 · Fornecedor, uso no polimento..."></div>
      </div>
      ${dir === 'in' ? `<div class="hint-line">${ico('info', 14)} Para atualizar também o custo unitário, edite o insumo depois da entrada.</div>` : `<div class="hint-line warn">${ico('info', 14)} A saída nunca deixa o estoque negativo: se a quantidade pedida for maior que o saldo, o estoque fica zerado.</div>`}`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn ${dir === 'in' ? 'btn-primary' : 'btn-dark'}" onclick="LP.actions.saveStockAdjust('${e(p.id)}','${dir}')">${ico(dir === 'in' ? 'plus' : 'minus', 16)} Registrar ${dir === 'in' ? 'entrada' : 'saída'}</button>`;
    LP.ui.sheet({ title: dir === 'in' ? 'Entrada no estoque' : 'Saída do estoque', subtitle: p.name, body, footer,
      onOpen() { const el = byId('adj-qty'); if (el) { el.focus(); el.select && el.select(); } } });
  };

  A.saveStockAdjust = function (id, dir) {
    const s = state();
    const p = C.productOf(s, id);
    if (!p) return;
    dir = dir === 'out' ? 'out' : 'in';
    const qty = U.num(val('adj-qty'));
    if (!(qty > 0)) { toast('Informe uma quantidade maior que zero.', 'error'); const el = byId('adj-qty'); if (el) el.focus(); return; }
    const type = val('adj-type') || (dir === 'in' ? 'purchase' : 'adjust');
    const label = (ADJ_TYPES[dir].find(([k]) => k === type) || ['', 'Movimentação'])[1];
    const reason = String(val('adj-reason') || '').trim() || label;
    const real = C.adjustProductQty(s, id, dir === 'in' ? qty : -qty, { type, date: val('adj-date') || U.todayISO(), reason });
    if (real === 0) { toast('O estoque já está zerado e não há saída a registrar.', 'warn', 3600); return; }
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(`${dir === 'in' ? 'Entrada' : 'Saída'} registrada: ${p.name} (${U.n1(Math.abs(real))} ${p.unit || 'un'}).`, 'ok', 3400);
  };

  A.stockMovesSheet = function () {
    const s = state();
    const moves = (s.stockMoves || []).slice().reverse().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 120);
    const body = moves.length ? `<div class="mv-list">${moves.map((m) => {
      const q = U.num(m.qty);
      return `<div class="mv-row">
        <span class="mv-ic ${q > 0 ? 'in' : 'out'}">${ico(q > 0 ? 'arrowDown' : 'arrowUp', 15)}</span>
        <div class="mv-main">
          <b>${e(m.productName || (C.productOf(s, m.productId) || {}).name || 'Insumo')}</b>
          <small>${U.fmtDate(m.date)} · ${e(MOVE_LABELS[m.type] || 'Movimentação')}${m.reason ? ' · ' + e(m.reason) : ''}</small>
        </div>
        <div class="mv-qty ${q > 0 ? 'pos' : 'neg'}">${q > 0 ? '+' : ''}${U.n1(q)}</div>
      </div>`;
    }).join('')}</div>` : LP.ui.empty({ icon: 'history', title: 'Sem movimentações', text: 'Entradas, saídas e baixas automáticas das OS aparecem aqui.' });
    LP.ui.sheet({ title: 'Movimentações de estoque', subtitle: 'Últimas 120 movimentações · mais recentes primeiro', body, wide: true });
  };

  function buildShoppingText() {
    const s = state();
    const low = C.lowStock(s);
    const lines = low.map((p) => {
      const qty = U.num(p.qty), min = U.num(p.min), unit = p.unit || 'un';
      const sug = Math.max(1, Math.ceil((min * 2 - qty) * 10) / 10);
      return `• ${p.name} — atual ${U.n1(qty)} ${unit} · mínimo ${U.n1(min)} ${unit} · comprar ~${U.n1(sug)} ${unit}${p.supplier ? ' · ' + p.supplier : ''}`;
    });
    return `Lista de compras — ${C.companyName(s)}\n${U.fmtDate(U.todayISO())}\n\n${lines.join('\n')}\n\nGerado por ${C.companyName(s)}`;
  }

  A.shoppingListShare = function () {
    const s = state();
    const low = C.lowStock(s);
    if (!low.length) { toast('Nenhum insumo abaixo do mínimo. Estoque saudável!', 'ok', 3200); return; }
    const text = buildShoppingText();
    const body = `<div class="hint-line">${ico('cart', 14)} ${low.length} ${low.length === 1 ? 'insumo precisa' : 'insumos precisam'} de reposição. Sugestão de compra para voltar ao dobro do mínimo.</div>
      <pre class="shop-list-preview" id="shop-list-preview">${e(text)}</pre>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.actions.copyShoppingList()">${ico('copy', 15)} Copiar lista</button>
      <button type="button" class="btn btn-wa" onclick="LP.actions.shareShoppingList()">${ico('share', 15)} Compartilhar</button>`;
    LP.ui.sheet({ title: 'Lista de compras', subtitle: 'Envie para o fornecedor ou para a equipe', body, footer, wide: true });
  };
  A.copyShoppingList = async function () {
    const ok = await U.copy(buildShoppingText());
    toast(ok ? 'Lista de compras copiada!' : 'Não foi possível copiar a lista.', ok ? 'ok' : 'error');
  };
  A.shareShoppingList = async function () {
    const text = buildShoppingText();
    const r = await LP.doc.shareText(text, 'Lista de compras — ' + C.companyName(state()));
    if (r === 'shared') toast('Lista compartilhada.', 'ok');
    else if (r === 'copied') toast('Compartilhamento indisponível: lista copiada para a área de transferência.', 'ok', 3600);
    else if (r === 'failed') toast('Não foi possível compartilhar nem copiar a lista.', 'error');
  };

  /* ============================================================
   *  CATÁLOGO DE SERVIÇOS
   * ============================================================ */
  A.setCatalogCat = function (cat) {
    LP.app.ui.catalogCat = cat || 'todos';
    refresh({ keepScroll: true });
  };
  A.clearCatalogFilters = function () {
    LP.app.ui.q.catalog = '';
    LP.app.ui.catalogCat = 'todos';
    refresh({ keepScroll: true });
  };

  A.serviceForm = function (id) {
    const s = state();
    const svc = id ? C.serviceOf(s, id) : null;
    if (id && !svc) { toast('Serviço não encontrado.', 'error'); return; }
    const d = svc || { name: '', category: 'Funilaria', price: 0, cost: 0, hours: 1, description: '', steps: [], active: true };
    const cats = LP.defaults.SERVICE_CATS.includes(d.category) ? LP.defaults.SERVICE_CATS : [d.category].concat(LP.defaults.SERVICE_CATS);
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="sf-name">Nome do serviço *</label><input class="input" id="sf-name" maxlength="80" placeholder="Ex.: Amassado médio na porta" value="${e(d.name)}"></div>
        <div class="field"><label for="sf-cat">Categoria</label><select class="select" id="sf-cat">${cats.map((c) => `<option value="${e(c)}" ${d.category === c ? 'selected' : ''}>${e(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="sf-hours">Tempo estimado (horas)</label><input class="input" id="sf-hours" type="number" inputmode="decimal" min="0" step="0.5" value="${U.num(d.hours || 0)}"></div>
        <div class="field"><label for="sf-price">Preço de venda (R$) *</label><input class="input" id="sf-price" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(d.price)}"></div>
        <div class="field"><label for="sf-cost">Custo de materiais (R$)</label><input class="input" id="sf-cost" type="number" inputmode="decimal" min="0" step="0.01" value="${U.num(d.cost)}"></div>
        <div class="field full"><label for="sf-desc">Descrição (opcional)</label><input class="input" id="sf-desc" maxlength="140" placeholder="Detalhe o que está incluso no serviço" value="${e(d.description || '')}"></div>
        <div class="field full"><label for="sf-steps">Etapas padrão do serviço (uma por linha)</label><textarea class="textarea" id="sf-steps" rows="4" placeholder="Ex.: Desmontagem dos acessórios&#10;Funilaria&#10;Preparação&#10;Pintura&#10;Polimento final">${e((d.steps || []).join('\n'))}</textarea></div>
        <div class="field full"><label class="check-line"><input type="checkbox" id="sf-active" ${d.active !== false ? 'checked' : ''}> <span>Serviço ativo (disponível no diagrama e nos novos orçamentos)</span></label></div>
      </div>
      <div class="hint-line">${ico('info', 14)} O preço pode ser multiplicado pelo fator de porte do veículo (Hatch ×1, SUV ×1,15...). As etapas viram o checklist da OS quando o serviço é incluído.</div>`;
    const footer = `
      ${svc ? `<button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteService('${e(svc.id)}')">${ico('trash', 15)} Excluir</button><span class="spacer"></span>` : ''}
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveService('${svc ? e(svc.id) : ''}')">${ico('save', 16)} ${svc ? 'Salvar serviço' : 'Cadastrar serviço'}</button>`;
    LP.ui.sheet({ title: svc ? 'Editar serviço' : 'Novo serviço', subtitle: svc ? svc.name : 'Serviços do catálogo usado no diagrama', body, footer, wide: true,
      onOpen() { const el = byId('sf-name'); if (el) el.focus(); } });
  };

  A.saveService = function (id) {
    const s = state();
    const name = String(val('sf-name') || '').trim();
    if (name.length < 2) { toast('Informe o nome do serviço.', 'error'); const el = byId('sf-name'); if (el) el.focus(); return; }
    const price = Math.max(0, U.num(val('sf-price')));
    const cost = Math.max(0, U.num(val('sf-cost')));
    if (price <= 0) { toast('Informe um preço de venda maior que zero.', 'error'); const el = byId('sf-price'); if (el) el.focus(); return; }
    const steps = String(val('sf-steps') || '').split(/\r?\n/).map((x) => x.trim()).filter((x, i, arr) => x && arr.indexOf(x) === i);
    const data = {
      name, category: val('sf-cat') || 'Outros', price, cost,
      hours: Math.max(0, U.num(val('sf-hours'))),
      description: String(val('sf-desc') || '').trim(), steps, active: checked('sf-active')
    };
    if (id) {
      const svc = (s.catalog || []).find((x) => x.id === id);
      if (!svc) { toast('Serviço não encontrado.', 'error'); return; }
      Object.assign(svc, data);
    } else {
      if (s.catalog.some((x) => x.name.toLowerCase() === name.toLowerCase())) { toast('Já existe um serviço com este nome.', 'error'); return; }
      s.catalog.push(Object.assign({ id: U.uid('s-') }, data));
    }
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(id ? 'Serviço atualizado.' : 'Serviço cadastrado no catálogo.', 'ok');
  };

  A.deleteService = async function (id) {
    const s = state();
    const svc = C.serviceOf(s, id);
    if (!svc) return;
    const ok = await LP.ui.confirm({
      title: 'Excluir serviço do catálogo?', danger: true, icon: 'trash', confirmText: 'Excluir serviço',
      message: `Serviço: <b>${e(svc.name)}</b> (${U.BRL(svc.price)}).<br>Ele deixa de aparecer no diagrama e nos novos orçamentos. Itens já lançados em orçamentos e OS existentes continuam com seus valores.`
    });
    if (!ok) return;
    closeSheet();
    s.catalog = s.catalog.filter((x) => x.id !== id);
    LP.store.save();
    refresh(true);
    toast('Serviço excluído do catálogo.', 'ok');
  };

  A.duplicateService = function (id) {
    const s = state();
    const svc = C.serviceOf(s, id);
    if (!svc) return;
    const copy = U.clone(svc);
    copy.id = U.uid('s-');
    copy.name = (svc.name + ' (cópia)').slice(0, 80);
    copy.active = true;
    s.catalog.push(copy);
    LP.store.save();
    refresh({ keepScroll: true });
    toast(`Serviço duplicado: ${copy.name}`, 'ok');
  };

  A.bulkAdjustForm = function () {
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="bulk-pct">Percentual de reajuste (%)</label><input class="input" id="bulk-pct" type="number" inputmode="decimal" step="0.1" value="0" placeholder="Ex.: 8 para aumentar, -5 para reduzir"></div>
        <div class="field full"><label class="check-line"><input type="checkbox" id="bulk-svc" checked> <span>Serviços do catálogo (preço de venda e custo)</span></label></div>
        <div class="field full"><label class="check-line"><input type="checkbox" id="bulk-prod"> <span>Insumos do estoque (preço de venda e custo)</span></label></div>
      </div>
      <div class="hint-line">${ico('info', 14)} O reajuste vale para novos orçamentos. Registros já salvos mantêm os preços atuais. Valores negativos reduzem os preços.</div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.applyBulkAdjust()">${ico('refresh', 16)} Aplicar reajuste</button>`;
    LP.ui.sheet({ title: 'Reajustar preços em massa', subtitle: 'Aplique um percentual a todo o catálogo', body, footer,
      onOpen() { const el = byId('bulk-pct'); if (el) { el.focus(); el.select && el.select(); } } });
  };

  A.applyBulkAdjust = function () {
    const s = state();
    const pct = U.num(val('bulk-pct'));
    if (!pct) { toast('Informe um percentual diferente de zero.', 'error'); return; }
    const doSvc = checked('bulk-svc'), doProd = checked('bulk-prod');
    if (!doSvc && !doProd) { toast('Marque ao menos uma opção: serviços ou insumos.', 'error'); return; }
    const f = 1 + pct / 100;
    let n = 0;
    if (doSvc) s.catalog.forEach((x) => { x.price = Math.max(0, Math.round(U.num(x.price) * f * 100) / 100); x.cost = Math.max(0, Math.round(U.num(x.cost) * f * 100) / 100); n++; });
    if (doProd) s.products.forEach((x) => { x.price = Math.max(0, Math.round(U.num(x.price) * f * 100) / 100); x.cost = Math.max(0, Math.round(U.num(x.cost) * f * 100) / 100); n++; });
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(`${n} itens reajustados em ${pct > 0 ? '+' : ''}${U.n1(pct)}%.`, 'ok', 3200);
  };

  /* ============================================================
   *  AGENDA
   * ============================================================ */
  A.agendaMonth = function (delta) {
    const ui = LP.app.ui;
    const cur = ui.agendaYM || U.currentYM();
    const ym = U.addMonths(cur, delta || 0);
    ui.agendaYM = ym;
    ui.agendaDay = ym === U.currentYM() ? U.todayISO() : ym + '-01';
    refresh({ keepScroll: true });
  };
  A.agendaToday = function () {
    const ui = LP.app.ui;
    ui.agendaYM = U.currentYM();
    ui.agendaDay = U.todayISO();
    refresh({ keepScroll: true });
  };
  A.agendaSelectDay = function (iso) {
    if (!U.dateFromISO(iso)) return;
    const ui = LP.app.ui;
    ui.agendaDay = iso;
    ui.agendaYM = iso.slice(0, 7);
    refresh({ keepScroll: true });
  };
  A.agendaGoDay = function (iso) {
    if (!U.dateFromISO(iso)) return;
    const ui = LP.app.ui;
    ui.agendaYM = iso.slice(0, 7);
    ui.agendaDay = iso;
    LP.app.go('#/agenda');
  };

  A.apptForm = function (id, dateISO) {
    const s = state();
    const ui = LP.app.ui;
    const a = id ? (s.appointments || []).find((x) => x.id === id) : null;
    if (id && !a) { toast('Compromisso não encontrado.', 'error'); return; }
    const d = a || { id: '', title: '', date: dateISO || ui.agendaDay || U.todayISO(), time: '09:00', durationMin: 60, type: 'Orçamento', clientId: '', jobId: '', notes: '', status: 'agendado' };
    const clients = U.sortBy(s.clients || [], (c) => c.name || '');
    const jobs = (s.jobs || []).slice().sort((x, y) => Number(y.number) - Number(x.number));
    const types = LP.defaults.APPLIANCE_TYPES.includes(d.type) ? LP.defaults.APPLIANCE_TYPES : [d.type].concat(LP.defaults.APPLIANCE_TYPES);
    const statuses = [['agendado', 'Agendado'], ['concluido', 'Concluído'], ['cancelado', 'Cancelado']];
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="af-title">Título *</label><input class="input" id="af-title" maxlength="90" placeholder="Ex.: Orçamento — Civic preto" value="${e(d.title)}"></div>
        <div class="field"><label for="af-date">Data</label><input class="input" id="af-date" type="date" value="${e(d.date)}"></div>
        <div class="field"><label for="af-time">Horário</label><input class="input" id="af-time" type="time" value="${e(d.time || '09:00')}"></div>
        <div class="field"><label for="af-dur">Duração (min)</label><input class="input" id="af-dur" type="number" inputmode="numeric" min="10" step="5" value="${U.n0(d.durationMin || 60)}"></div>
        <div class="field"><label for="af-type">Tipo</label><select class="select" id="af-type">${types.map((t) => `<option value="${e(t)}" ${d.type === t ? 'selected' : ''}>${e(t)}</option>`).join('')}</select></div>
        <div class="field"><label for="af-client">Cliente (opcional)</label><select class="select" id="af-client"><option value="">Sem cliente vinculado</option>${clients.map((c) => `<option value="${e(c.id)}" ${d.clientId === c.id ? 'selected' : ''}>${e(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="af-job">Orçamento / OS (opcional)</label><select class="select" id="af-job"><option value="">Sem registro vinculado</option>${jobs.map((j) => { const v = C.vehicleOf(s, j.vehicleId), c = C.clientOf(s, j.clientId); return `<option value="${e(j.id)}" ${d.jobId === j.id ? 'selected' : ''}>${e(C.jobDocShort(j))} nº ${e(j.number)} — ${e(v.model || '')} · ${e(c.name)}</option>`; }).join('')}</select></div>
        <div class="field"><label for="af-status">Situação</label><select class="select" id="af-status">${statuses.map(([k, l]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field full"><label for="af-notes">Anotações</label><textarea class="textarea" id="af-notes" rows="2" placeholder="Detalhes do compromisso...">${e(d.notes || '')}</textarea></div>
      </div>`;
    const footer = `
      ${a ? `<button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteAppt('${e(a.id)}')">${ico('trash', 15)} Excluir</button><span class="spacer"></span>` : ''}
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveAppt('${a ? e(a.id) : ''}')">${ico('save', 16)} ${a ? 'Salvar compromisso' : 'Agendar'}</button>`;
    LP.ui.sheet({ title: a ? 'Editar compromisso' : 'Novo compromisso', subtitle: a ? a.title : 'Organize orçamentos, inícios, entregas e retornos', body, footer, wide: true,
      onOpen() { const el = byId('af-title'); if (el) el.focus(); } });
  };

  A.saveAppt = function (id) {
    const s = state();
    const title = String(val('af-title') || '').trim();
    if (title.length < 2) { toast('Informe um título para o compromisso.', 'error'); const el = byId('af-title'); if (el) el.focus(); return; }
    const date = val('af-date');
    if (!U.dateFromISO(date)) { toast('Informe uma data válida.', 'error'); return; }
    const time = val('af-time') || '09:00';
    const data = {
      title, date, time,
      durationMin: Math.max(10, Math.round(U.num(val('af-dur')) || 60)),
      type: val('af-type') || 'Outro',
      clientId: val('af-client') || '', jobId: val('af-job') || '',
      notes: String(val('af-notes') || '').trim(),
      status: ['agendado', 'concluido', 'cancelado'].includes(val('af-status')) ? val('af-status') : 'agendado'
    };
    if (id) {
      const a = (s.appointments || []).find((x) => x.id === id);
      if (!a) { toast('Compromisso não encontrado.', 'error'); return; }
      Object.assign(a, data);
    } else {
      s.appointments.push(Object.assign({ id: U.uid('ap'), vehicleId: '', createdAt: nowISO() }, data));
    }
    const ui = LP.app.ui;
    ui.agendaYM = date.slice(0, 7);
    ui.agendaDay = date;
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(id ? 'Compromisso atualizado.' : 'Compromisso agendado.', 'ok');
  };

  A.deleteAppt = async function (id) {
    const s = state();
    const a = (s.appointments || []).find((x) => x.id === id);
    if (!a) return;
    const ok = await LP.ui.confirm({
      title: 'Excluir compromisso?', danger: true, icon: 'trash', confirmText: 'Excluir',
      message: `<b>${e(a.title)}</b><br>${U.fmtDate(a.date)} às ${e(a.time || '')}.`
    });
    if (!ok) return;
    closeSheet();
    s.appointments = s.appointments.filter((x) => x.id !== id);
    LP.store.save();
    refresh(true);
    toast('Compromisso excluído.', 'ok');
  };

  A.apptDone = function (id) {
    const s = state();
    const a = (s.appointments || []).find((x) => x.id === id);
    if (!a) return;
    a.status = a.status === 'concluido' ? 'agendado' : 'concluido';
    LP.store.save();
    refresh({ keepScroll: true });
    toast(a.status === 'concluido' ? 'Compromisso concluído.' : 'Compromisso reaberto.', 'ok');
  };

  /* ============================================================
   *  FINANCEIRO
   * ============================================================ */
  A.financeMonth = function (delta) {
    const ui = LP.app.ui;
    const cur = ui.financeYM || U.currentYM();
    let ym = U.addMonths(cur, delta || 0);
    if (ym > U.currentYM()) ym = U.currentYM();
    ui.financeYM = ym;
    refresh({ keepScroll: true });
  };
  A.financeSetMonth = function (ym) {
    if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return;
    if (ym > U.currentYM()) { toast('Não é possível navegar para meses futuros.', 'info'); refresh({ keepScroll: true }); return; }
    LP.app.ui.financeYM = ym;
    refresh({ keepScroll: true });
  };

  A.txForm = function (type) {
    type = type === 'in' ? 'in' : 'out';
    const cats = type === 'in' ? LP.defaults.INCOME_CATS : LP.defaults.EXPENSE_CATS;
    const defCat = type === 'in' ? 'Receita avulsa' : 'Insumos';
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="tx-desc">Descrição *</label><input class="input" id="tx-desc" maxlength="100" placeholder="${type === 'in' ? 'Ex.: Serviço particular, venda de peça...' : 'Ex.: Compra de tintas, aluguel, energia...'}" value=""></div>
        <div class="field"><label for="tx-amount">Valor (R$) *</label><input class="input" id="tx-amount" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0,00"></div>
        <div class="field"><label for="tx-date">Data</label><input class="input" id="tx-date" type="date" value="${U.todayISO()}"></div>
        <div class="field"><label for="tx-cat">Categoria</label><select class="select" id="tx-cat">${cats.map((c) => `<option value="${e(c)}" ${c === defCat ? 'selected' : ''}>${e(c)}</option>`).join('')}</select></div>
        <div class="field"><label for="tx-method">Forma</label><select class="select" id="tx-method">${LP.defaults.PAY_METHODS.filter((m) => m !== 'A combinar').map((m) => `<option value="${e(m)}">${e(m)}</option>`).join('')}</select></div>
      </div>
      <div class="hint-line">${ico('info', 14)} ${type === 'in' ? 'Receitas de OS entram automaticamente ao registrar pagamentos. Use aqui apenas receitas que não são de OS.' : 'Despesas da oficina reduzem o resultado do mês e não entram no custo individual das OS.'}</div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveTx('${type}')">${ico('save', 16)} ${type === 'in' ? 'Lançar receita' : 'Lançar despesa'}</button>`;
    LP.ui.sheet({ title: type === 'in' ? 'Nova receita avulsa' : 'Nova despesa', subtitle: type === 'in' ? 'Entrada no caixa' : 'Saída do caixa', body, footer,
      onOpen() { const el = byId('tx-desc'); if (el) el.focus(); } });
  };

  A.saveTx = function (type) {
    const s = state();
    const desc = String(val('tx-desc') || '').trim();
    if (desc.length < 2) { toast('Informe uma descrição para o lançamento.', 'error'); const el = byId('tx-desc'); if (el) el.focus(); return; }
    const amount = Math.max(0, Math.round(U.num(val('tx-amount')) * 100) / 100);
    if (!(amount > 0)) { toast('Informe um valor maior que zero.', 'error'); const el = byId('tx-amount'); if (el) el.focus(); return; }
    const data = { description: desc, amount, date: val('tx-date') || U.todayISO(), category: val('tx-cat') || 'Outros', method: val('tx-method') || 'Pix' };
    const t = type === 'in' ? C.addManualIncome(s, data) : C.addExpense(s, data);
    LP.app.ui.financeYM = U.ym(t.date);
    LP.store.save();
    closeSheet();
    refresh(true);
    toast(`${type === 'in' ? 'Receita' : 'Despesa'} de ${U.BRL(amount)} lançada.`, 'ok');
  };

  A.deleteTx = async function (id) {
    const s = state();
    const t = (s.transactions || []).find((x) => x.id === id);
    if (!t) return;
    if (!t.manual) { toast('Recebimentos de OS só podem ser removidos pelo próprio orçamento/OS.', 'warn', 3600); return; }
    const ok = await LP.ui.confirm({
      title: 'Excluir lançamento?', danger: true, icon: 'trash', confirmText: 'Excluir lançamento',
      message: `<b>${e(t.description)}</b><br>${U.fmtDate(t.date)} · ${U.BRL(t.amount)} · ${e(t.category || '')}.`
    });
    if (!ok) return;
    s.transactions = s.transactions.filter((x) => x.id !== id);
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Lançamento excluído.', 'ok');
  };

  /* ============================================================
   *  RELATÓRIOS / CSV
   * ============================================================ */
  A.setReportMonths = function (n) {
    LP.app.ui.reportMonths = [3, 6, 12].includes(Number(n)) ? Number(n) : 6;
    refresh({ keepScroll: true });
  };

  const mny = (n) => U.num(n).toFixed(2).replace('.', ',');
  const itemsSummary = (job) => (job.items || []).map((it) => `${it.name}${U.num(it.qty || 1) !== 1 ? ' x' + U.n1(it.qty) : ''}`).join(' | ');

  A.exportCSV = function (kind) {
    const s = state();
    const today = U.todayISO();
    let rows = [], fname = '';
    if (kind === 'os') {
      rows.push(['Numero', 'Tipo', 'Situacao', 'Cliente', 'Telefone', 'Veiculo', 'Placa', 'Entrada', 'Previsao', 'Entrega', 'Tecnico', 'Itens', 'Subtotal', 'Desconto', 'Total', 'Pago', 'Saldo', 'Custo', 'Lucro']);
      (s.jobs || []).slice().sort((a, b) => Number(a.number) - Number(b.number)).forEach((j) => {
        const c = C.clientOf(s, j.clientId), v = C.vehicleOf(s, j.vehicleId), t = C.jobTotals(j), tech = C.techOf(s, j.technicianId);
        rows.push([j.number, C.jobDocTitle(j), C.statusMeta(j.status).label, c.name || '', c.phone || '', `${v.brand || ''} ${v.model || ''}`.trim(), U.fmtPlate(v.plate || ''), U.fmtDate(j.createdDate), j.promisedDate ? U.fmtDate(j.promisedDate) : '', j.deliveredDate ? U.fmtDate(j.deliveredDate) : '', tech ? tech.name : '', itemsSummary(j), mny(t.subtotal), mny(t.discount), mny(t.total), mny(t.paid), mny(t.balance), mny(t.cost), mny(t.profit)]);
      });
      fname = `lataria-prime-orcamentos-os-${today}.csv`;
    } else if (kind === 'clientes') {
      rows.push(['Nome', 'Telefone', 'CPF/CNPJ', 'Email', 'Endereco', 'Cidade', 'Veiculos', 'Orcamentos_OS', 'Total_servicos_entregues', 'Recebido', 'Observacoes']);
      U.sortBy(s.clients || [], (c) => c.name || '').forEach((c) => {
        const st = C.clientStats(s, c.id);
        rows.push([c.name, c.phone || '', c.doc || '', c.email || '', c.address || '', c.city || '', st.vehicles.length, st.jobs.length, mny(st.totalSpent), mny(st.received), c.notes || '']);
      });
      fname = `lataria-prime-clientes-${today}.csv`;
    } else if (kind === 'veiculos') {
      rows.push(['Placa', 'Marca', 'Modelo', 'Ano', 'Cor', 'Combustivel', 'Porte', 'KM', 'Proprietario', 'Telefone', 'Chassi', 'Observacoes']);
      (s.vehicles || []).forEach((v) => {
        const c = C.clientOf(s, v.clientId);
        const size = (LP.defaults.SIZES.find((x) => x.id === v.size) || {}).label || v.size || '';
        rows.push([U.fmtPlate(v.plate || ''), v.brand || '', v.model || '', v.year || '', v.color || '', v.fuel || '', size, v.km !== '' && v.km != null ? v.km : '', c.name || '', c.phone || '', v.vin || '', v.notes || '']);
      });
      fname = `lataria-prime-veiculos-${today}.csv`;
    } else if (kind === 'estoque') {
      rows.push(['Nome', 'Categoria', 'Unidade', 'Quantidade', 'Minimo', 'Custo', 'Preco_venda', 'Fornecedor', 'Localizacao', 'Ativo']);
      (s.products || []).forEach((p) => rows.push([p.name, p.category || '', p.unit || '', U.num(p.qty), U.num(p.min), mny(p.cost), mny(p.price), p.supplier || '', p.location || '', p.active === false ? 'Nao' : 'Sim']));
      fname = `lataria-prime-estoque-${today}.csv`;
    } else if (kind === 'financeiro') {
      rows.push(['Data', 'Tipo', 'Categoria', 'Descricao', 'Forma', 'Valor', 'Origem', 'OS']);
      (s.transactions || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach((t) => {
        const j = t.jobId ? C.jobOf(s, t.jobId) : null;
        rows.push([U.fmtDate(t.date), t.type === 'in' ? 'Entrada' : 'Saida', t.category || '', t.description || '', t.method || '', mny(t.amount), t.manual ? 'Manual' : 'OS', j ? `${C.jobDocShort(j)} ${j.number}` : '']);
      });
      fname = `lataria-prime-financeiro-${today}.csv`;
    } else if (kind === 'servicos') {
      rows.push(['OS', 'Situacao', 'Cliente', 'Veiculo', 'Placa', 'Tipo', 'Servico', 'Peca', 'Quantidade', 'Preco_unitario', 'Total', 'Custo', 'Lucro']);
      (s.jobs || []).slice().sort((a, b) => Number(a.number) - Number(b.number)).forEach((j) => {
        if (['orcamento', 'enviado', 'recusado'].includes(j.status)) return;
        const c = C.clientOf(s, j.clientId), v = C.vehicleOf(s, j.vehicleId);
        (j.items || []).forEach((it) => {
          if (!['panel', 'service'].includes(it.kind)) return;
          const panel = it.kind === 'panel' ? ((LP.diagram && LP.diagram.byId && LP.diagram.byId[it.panelId]) || {}).name || it.panelId : '';
          const qty = U.num(it.qty || 1);
          rows.push([j.number, C.statusMeta(j.status).label, c.name || '', `${v.brand || ''} ${v.model || ''}`.trim(), U.fmtPlate(v.plate || ''), it.kind === 'panel' ? 'Peça' : 'Sem peça', it.name || '', panel, qty, mny(it.price), mny(qty * U.num(it.price)), mny(qty * U.num(it.cost)), mny(qty * (U.num(it.price) - U.num(it.cost)))]);
        });
      });
      fname = `lataria-prime-servicos-realizados-${today}.csv`;
    } else { return; }
    const ok = U.download(fname, '\ufeff' + U.csv(rows), 'text/csv;charset=utf-8');
    if (ok) toast(`Arquivo gerado: ${fname}`, 'ok', 3600);
    else toast('Não foi possível gerar o arquivo neste navegador.', 'error');
  };
})();
