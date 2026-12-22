/* LS — estoque, catálogo de serviços e agenda */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const C = LP.calc;
  LP.views = LP.views || {};

  /* ============================================================
   *  ESTOQUE
   * ============================================================ */
  LP.views.stock = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const q = ui.q.stock || '';
    const cat = ui.stockCat || 'todos';
    const lowOnly = !!ui.stockLow;
    const products = U.sortBy(state.products || [], (p) => p.name || '');
    const lowIds = new Set(C.lowStock(state).map((p) => p.id));
    const cats = ['todos'].concat(Array.from(new Set(products.map((p) => p.category || 'Outros'))));
    if (!cats.includes(cat)) ui.stockCat = 'todos';

    const active = products.filter((p) => p.active !== false);
    const stockValue = U.sum(active, (p) => U.num(p.qty) * U.num(p.cost));
    const saleValue = U.sum(active, (p) => U.num(p.qty) * U.num(p.price));
    const todayMonth = U.currentYM();
    const movesMonth = (state.stockMoves || []).filter((m) => U.ym(m.date) === todayMonth).length;

    const filtered = products.filter((p) => {
      if (ui.stockCat && ui.stockCat !== 'todos' && (p.category || 'Outros') !== ui.stockCat) return false;
      if (lowOnly && !lowIds.has(p.id)) return false;
      return U.matches([p.name, p.category, p.unit, p.supplier, p.location].join(' '), q);
    });

    const rows = filtered.map((p) => {
      const low = lowIds.has(p.id);
      const zero = U.num(p.qty) <= 0;
      const min = U.num(p.min);
      const pct = min > 0 ? Math.min(100, Math.round((U.num(p.qty) / (min * 2)) * 100)) : (U.num(p.qty) > 0 ? 100 : 0);
      return `<div class="stock-row ${low ? 'low' : ''} ${zero ? 'zero' : ''}">
        <span class="stock-ic">${ico(low ? 'alert' : 'package', 19)}</span>
        <div class="stock-main">
          <button type="button" class="stock-name as-btn" onclick="LP.actions.productForm('${e(p.id)}')">${e(p.name)}</button>
          <div class="stock-sub">${e(p.category || 'Outros')}${p.supplier ? ' · ' + e(p.supplier) : ''}${p.location ? ' · Local ' + e(p.location) : ''}</div>
          <div class="stock-tags">
            ${zero ? `<span class="pill late">${ico('alert', 11)} Sem estoque</span>` : low ? `<span class="pill low">${ico('alert', 11)} Estoque baixo</span>` : `<span class="pill paid">${ico('check', 11)} OK</span>`}
            ${p.active === false ? `<span class="pill neutral">Inativo</span>` : ''}
          </div>
        </div>
        <div class="stock-qty">
          <div class="sq-top"><b>${U.n1(p.qty)}</b><small>${e(p.unit || 'un')}</small></div>
          <div class="prog prog-stock"><i style="width:${pct}%" class="${low ? 'red' : ''}"></i></div>
          <small>mínimo ${U.n1(p.min)} ${e(p.unit || 'un')}</small>
        </div>
        <div class="stock-money">
          <small>Custo ${U.BRL(p.cost)}</small>
          <b>Venda ${U.BRL(p.price)}</b>
          <small>Margem ${U.n1(U.num(p.price) > 0 ? ((U.num(p.price) - U.num(p.cost)) / U.num(p.price)) * 100 : 0)}%</small>
        </div>
        <div class="stock-actions">
          <button type="button" class="btn btn-soft btn-xs" title="Registrar saída" onclick="LP.actions.stockAdjustForm('${e(p.id)}','out')">${ico('minus', 13)} Saída</button>
          <button type="button" class="btn btn-primary btn-xs" title="Registrar entrada" onclick="LP.actions.stockAdjustForm('${e(p.id)}','in')">${ico('plus', 13)} Entrada</button>
          <button type="button" class="icon-btn sm" title="Editar insumo" aria-label="Editar" onclick="LP.actions.productForm('${e(p.id)}')">${ico('edit', 16)}</button>
        </div>
      </div>`;
    }).join('');

    const lowCount = lowIds.size;
    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Estoque de insumos</h2>
            <p>${active.length} ${active.length === 1 ? 'insumo ativo' : 'insumos ativos'} · baixa automática quando a OS entra em produção</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.actions.stockMovesSheet()">${ico('history', 16)} Movimentações</button>
            <button type="button" class="btn btn-soft" onclick="LP.actions.shoppingListShare()">${ico('cart', 16)} Lista de compras</button>
            <button type="button" class="btn btn-primary" onclick="LP.actions.productForm(null)">${ico('plus', 17)} Novo insumo</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi"><span class="k-ico amber">${ico('package', 18)}</span><div class="k-label">Itens ativos</div><div class="k-val">${active.length}</div><div class="k-sub">${products.length - active.length} inativos</div></div>
          <div class="kpi"><span class="k-ico blue">${ico('bank', 18)}</span><div class="k-label">Custo em estoque</div><div class="k-val">${U.BRLk(stockValue)}</div><div class="k-sub">a preço de venda: ${U.BRLk(saleValue)}</div></div>
          <div class="kpi"><span class="k-ico ${lowCount ? 'red' : 'green'}">${ico(lowCount ? 'alert' : 'checkCircle', 18)}</span><div class="k-label">Para repor</div><div class="k-val">${lowCount}</div><div class="k-sub">${lowCount ? 'no mínimo ou abaixo' : 'estoque saudável'}</div></div>
          <div class="kpi"><span class="k-ico purple">${ico('history', 18)}</span><div class="k-label">Movimentações</div><div class="k-val">${movesMonth}</div><div class="k-sub">neste mês</div></div>
        </div>

        ${lowCount ? `<div class="banner warn-banner">
          <span class="bb-ic">${ico('alert', 18)}</span>
          <div><b>${lowCount} ${lowCount === 1 ? 'insumo precisa' : 'insumos precisam'} de reposição</b><small>${C.lowStock(state).slice(0, 4).map((p) => p.name).join(' · ')}</small></div>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.shoppingListShare()">${ico('cart', 14)} Gerar lista de compras</button>
        </div>` : ''}

        <div class="card card-flush list-card">
          <div class="list-tools wrap">
            <div class="search-field">${ico('search', 17)}<input id="q-stock" type="search" placeholder="Buscar por nome, categoria, fornecedor..." value="${e(q)}" autocomplete="off" oninput="LP.app.onFilterInput('stock', this.value, 'q-stock')"></div>
            <select class="select select-sm sort-select" aria-label="Categoria" onchange="LP.actions.setStockFilter('cat', this.value)">
              ${cats.map((c) => `<option value="${e(c)}" ${ui.stockCat === c ? 'selected' : ''}>${c === 'todos' ? 'Todas as categorias' : e(c)}</option>`).join('')}
            </select>
            <button type="button" class="chip ${lowOnly ? 'on' : ''}" onclick="LP.actions.setStockFilter('low', ${lowOnly ? 'false' : 'true'})">${ico('alert', 13)} Só estoque baixo</button>
            <span class="list-count">${filtered.length} de ${products.length}</span>
          </div>
          <div class="stock-list">
            ${rows || (products.length
              ? LP.ui.empty({ icon: 'search', title: 'Nenhum insumo encontrado', text: 'Ajuste a busca ou os filtros.', action: `<button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.clearStockFilters()">${ico('refresh', 14)} Limpar filtros</button>` })
              : LP.ui.empty({ icon: 'package', title: 'Estoque vazio', text: 'Cadastre tintas, verniz, lixas e outros insumos para controlar entradas, saídas e custos.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.productForm(null)">${ico('plus', 15)} Cadastrar primeiro insumo</button>` }))}
          </div>
        </div>
      </div>`;
  };

  /* ============================================================
   *  CATÁLOGO DE SERVIÇOS
   * ============================================================ */
  const CAT_ICON = { 'Funilaria': 'wrench', 'Pintura': 'spray', 'Estética': 'sparkles', 'Mecânica': 'settings', 'Elétrica': 'zap', 'Serviços': 'hand', 'Outros': 'layers' };
  LP.views.catIcon = (cat) => CAT_ICON[cat] || 'wrench';

  LP.views.catalog = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const q = ui.q.catalog || '';
    const cat = ui.catalogCat || 'todos';
    const catalog = state.catalog || [];
    const cats = ['todos'].concat(Array.from(new Set(catalog.map((s) => s.category || 'Outros'))));
    if (!cats.includes(cat)) ui.catalogCat = 'todos';
    const list = catalog.filter((s) => {
      if (ui.catalogCat !== 'todos' && (s.category || 'Outros') !== ui.catalogCat) return false;
      return U.matches([s.name, s.category, s.description, (s.steps || []).join(' ')].join(' '), q);
    });
    const avgTicket = catalog.length ? U.sum(catalog, (s) => s.price) / catalog.length : 0;

    const cards = list.map((s) => {
      const margin = U.num(s.price) > 0 ? ((U.num(s.price) - U.num(s.cost)) / U.num(s.price)) * 100 : 0;
      const steps = s.steps || [];
      return `<article class="svc-card">
        <div class="svc-top">
          <span class="svc-ic">${ico(LP.views.catIcon(s.category), 20)}</span>
          <div class="svc-title-wrap">
            <h4>${e(s.name)}</h4>
            <span class="tag">${e(s.category || 'Outros')}</span>
          </div>
          <span class="svc-price-tag">${U.BRL(s.price)}</span>
        </div>
        ${s.description ? `<p class="svc-desc">${e(s.description)}</p>` : ''}
        <div class="svc-meta">
          <span>${ico('clock', 13)} ${U.n1(s.hours || 0)}h</span>
          <span>${ico('bank', 13)} Custo ${U.BRL(s.cost)}</span>
          <span class="pos">${ico('trendUp', 13)} ${U.n1(margin)}% margem</span>
        </div>
        ${steps.length ? `<div class="svc-steps">${steps.slice(0, 3).map((st) => `<span>${ico('check', 11)} ${e(st)}</span>`).join('')}${steps.length > 3 ? `<span class="mut">+${steps.length - 3} etapas</span>` : ''}</div>` : `<div class="svc-steps mut">Sem etapas padrão</div>`}
        <div class="svc-actions">
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.serviceForm('${e(s.id)}')">${ico('edit', 14)} Editar</button>
          <button type="button" class="icon-btn sm" title="Duplicar serviço" aria-label="Duplicar" onclick="LP.actions.duplicateService('${e(s.id)}')">${ico('copy', 15)}</button>
          <button type="button" class="icon-btn sm danger" title="Excluir serviço" aria-label="Excluir" onclick="LP.actions.deleteService('${e(s.id)}')">${ico('trash', 15)}</button>
        </div>
      </article>`;
    }).join('');

    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Catálogo de serviços</h2>
            <p>${catalog.length} serviços · preço médio ${U.BRL(avgTicket)} · usados no diagrama e nos orçamentos</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.actions.bulkAdjustForm()">${ico('refresh', 16)} Reajustar preços</button>
            <button type="button" class="btn btn-primary" onclick="LP.actions.serviceForm(null)">${ico('plus', 17)} Novo serviço</button>
          </div>
        </div>

        <div class="card card-flush list-card">
          <div class="filter-chips">
            ${cats.map((c) => `<button type="button" class="chip ${ui.catalogCat === c ? 'on' : ''}" onclick="LP.actions.setCatalogCat('${e(c)}')">${c === 'todos' ? 'Todos' : e(c)}<span class="chip-n">${c === 'todos' ? catalog.length : catalog.filter((s) => (s.category || 'Outros') === c).length}</span></button>`).join('')}
          </div>
          <div class="list-tools">
            <div class="search-field">${ico('search', 17)}<input id="q-catalog" type="search" placeholder="Buscar serviço, categoria ou etapa..." value="${e(q)}" autocomplete="off" oninput="LP.app.onFilterInput('catalog', this.value, 'q-catalog')"></div>
            <span class="list-count">${list.length} de ${catalog.length}</span>
          </div>
        </div>

        <div class="svc-grid">
          ${cards || (catalog.length
            ? LP.ui.empty({ icon: 'search', title: 'Nenhum serviço encontrado', text: 'Ajuste a busca ou a categoria.', action: `<button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.clearCatalogFilters()">${ico('refresh', 14)} Limpar filtros</button>` })
            : LP.ui.empty({ icon: 'sparkles', title: 'Catálogo vazio', text: 'Cadastre os serviços que sua oficina oferece para agilizar os orçamentos.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.serviceForm(null)">${ico('plus', 15)} Novo serviço</button>` }))}
        </div>
      </div>`;
  };

  /* ============================================================
   *  AGENDA
   * ============================================================ */
  const APPT_TYPES = {
    'Orçamento': { icon: 'file', color: '#c97a00', bg: '#fff1d4' },
    'Início de serviço': { icon: 'wrench', color: '#2f6fec', bg: '#e3ecff' },
    'Entrega': { icon: 'checkCircle', color: '#15803d', bg: '#dcfce7' },
    'Retorno': { icon: 'refresh', color: '#7c3aed', bg: '#ede9fe' },
    'Pagamento': { icon: 'wallet', color: '#0e7490', bg: '#cffafe' },
    'Outro': { icon: 'calendar', color: '#64748b', bg: '#e7ecf1' }
  };
  LP.views.APPT_TYPES = APPT_TYPES;
  LP.views.apptTypeMeta = (type) => APPT_TYPES[type] || APPT_TYPES['Outro'];
  const APPT_STATUS = {
    agendado: { label: 'Agendado', color: '#2f6fec', bg: '#e3ecff' },
    concluido: { label: 'Concluído', color: '#15803d', bg: '#dcfce7' },
    cancelado: { label: 'Cancelado', color: '#b91c1c', bg: '#fee2e2' }
  };
  LP.views.APPT_STATUS = APPT_STATUS;

  function apptRow(a, withDate) {
    const state = LP.store.state;
    const tm = LP.views.apptTypeMeta(a.type);
    const sm = APPT_STATUS[a.status] || APPT_STATUS.agendado;
    const c = a.clientId ? C.clientOf(state, a.clientId) : null;
    const job = a.jobId ? C.jobOf(state, a.jobId) : null;
    const d = U.dateFromISO(a.date);
    return `<div class="appt-card ${a.status === 'concluido' ? 'done' : ''} ${a.status === 'cancelado' ? 'cancelled' : ''}" style="--ac:${tm.color};--abg:${tm.bg}">
      <button type="button" class="appt-main as-btn" onclick="LP.actions.apptForm('${e(a.id)}')">
        <span class="appt-time"><b>${e(a.time || '--:--')}</b><small>${U.n0(a.durationMin || 60)} min</small></span>
        <span class="appt-info">
          <span class="appt-title"><span class="appt-ic">${ico(tm.icon, 14)}</span>${e(a.title)}</span>
          <span class="appt-sub">${withDate ? `${U.fmtDateShort(a.date)} · ` : ''}${e(a.type || 'Compromisso')}${c && c.name ? ' · ' + e(c.name) : ''}${job ? ' · ' + C.jobDocShort(job) + ' ' + e(job.number) : ''}</span>
          ${a.notes ? `<span class="appt-notes">${e(a.notes)}</span>` : ''}
        </span>
        <span class="pill" style="background:${sm.bg};color:${sm.color}"><i></i>${e(sm.label)}</span>
      </button>
      <div class="appt-actions">
        ${a.status === 'agendado' ? `<button type="button" class="btn btn-soft btn-xs" title="Marcar como concluído" onclick="LP.actions.apptDone('${e(a.id)}')">${ico('check', 13)} Concluir</button>` : ''}
        ${job ? `<button type="button" class="btn btn-soft btn-xs" onclick="LP.app.go('#/orcamento/${e(job.id)}')">${ico('file', 13)} Abrir ${C.jobDocShort(job).toLowerCase()}</button>` : ''}
        <button type="button" class="btn btn-ghost btn-xs" onclick="LP.actions.apptForm('${e(a.id)}')">${ico('edit', 13)} Editar</button>
      </div>
    </div>`;
  }

  LP.views.agenda = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const today = U.todayISO();
    const todayYM = U.currentYM();
    if (!ui.agendaYM || !/^\d{4}-\d{2}$/.test(ui.agendaYM)) ui.agendaYM = todayYM;
    if (!ui.agendaDay) ui.agendaDay = today;
    if (U.ym(ui.agendaDay) !== ui.agendaYM) {
      ui.agendaDay = ui.agendaYM === todayYM ? today : ui.agendaYM + '-01';
    }
    const ym = ui.agendaYM;
    const [yy, mm] = ym.split('-').map(Number);
    const daysInMonth = new Date(yy, mm, 0).getDate();
    const firstDow = (new Date(yy, mm - 1, 1).getDay() + 6) % 7; // segunda = 0
    const appts = state.appointments || [];
    const byDate = {};
    appts.forEach((a) => { (byDate[a.date] = byDate[a.date] || []).push(a); });
    const dayAppts = (byDate[ui.agendaDay] || []).slice().sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const monthTotal = appts.filter((a) => U.ym(a.date) === ym).length;
    const monthDone = appts.filter((a) => U.ym(a.date) === ym && a.status === 'concluido').length;

    // grade do calendário
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push('<span class="cal-blank"></span>');
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${yy}-${U.pad(mm)}-${U.pad(d)}`;
      const list = byDate[iso] || [];
      const dots = list.slice(0, 3).map((a) => `<i style="background:${LP.views.apptTypeMeta(a.type).color}"></i>`).join('') + (list.length > 3 ? `<small>+${list.length - 3}</small>` : '');
      cells.push(`<button type="button" class="cal-day ${iso === today ? 'today' : ''} ${iso === ui.agendaDay ? 'sel' : ''}" onclick="LP.actions.agendaSelectDay('${iso}')">
        <span class="cd-num">${d}</span>${list.length ? `<span class="cd-dots">${dots}</span>` : ''}
      </button>`);
    }
    while (cells.length % 7 !== 0) cells.push('<span class="cal-blank"></span>');
    const WEEK = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

    const selected = U.dateFromISO(ui.agendaDay);
    const selLong = selected ? `${U.WEEKDAYS_LONG[selected.getDay()]}, ${selected.getDate()} de ${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][selected.getMonth()]}` : '';

    // próximos compromissos (a partir de hoje, exceto o dia selecionado)
    const upcoming = appts.filter((a) => a.status === 'agendado' && a.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
    const nextRows = upcoming.map((a) => `<button type="button" class="mini-item as-btn" onclick="LP.actions.agendaGoDay('${e(a.date)}')">
        <span class="date-tile"><b>${U.dateFromISO(a.date) ? U.dateFromISO(a.date).getDate() : '—'}</b><small>${U.ymLabel(U.ym(a.date)).slice(0, 3)}</small></span>
        <span class="mini-main"><span class="mini-title">${e(a.title)}</span><span class="mini-sub">${e(a.time || '')} · ${e(a.type || 'Compromisso')}</span></span>
        ${ico('chevronRight', 16)}
      </button>`).join('');

    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Agenda</h2>
            <p>${monthTotal} ${monthTotal === 1 ? 'compromisso' : 'compromissos'} em ${U.ymLong(ym)} · ${monthDone} ${monthDone === 1 ? 'concluído' : 'concluídos'}</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.actions.agendaToday()">${ico('calendar', 16)} Hoje</button>
            <button type="button" class="btn btn-primary" onclick="LP.actions.apptForm(null)">${ico('plus', 17)} Novo compromisso</button>
          </div>
        </div>

        <div class="agenda-grid">
          <section class="card agenda-cal">
            <div class="cal-head">
              <button type="button" class="icon-btn sm" aria-label="Mês anterior" onclick="LP.actions.agendaMonth(-1)">${ico('chevronLeft', 18)}</button>
              <h3>${U.ymLong(ym)}</h3>
              <button type="button" class="icon-btn sm" aria-label="Próximo mês" onclick="LP.actions.agendaMonth(1)">${ico('chevronRight', 18)}</button>
            </div>
            <div class="cal-week">${WEEK.map((w) => `<span>${w}</span>`).join('')}</div>
            <div class="cal-grid">${cells.join('')}</div>
            <div class="cal-legend">
              ${Object.keys(APPT_TYPES).map((t) => `<span><i style="background:${APPT_TYPES[t].color}"></i>${e(t)}</span>`).join('')}
            </div>
          </section>

          <aside class="agenda-side">
            <section class="card day-card">
              <div class="card-head">
                <div>
                  <div class="eyebrow">${U.dateFromISO(ui.agendaDay) && ui.agendaDay === today ? 'Hoje' : 'Dia selecionado'}</div>
                  <h3 class="section-title">${e(selLong)}</h3>
                </div>
                <button type="button" class="btn btn-primary btn-sm btn-icon" title="Novo compromisso neste dia" aria-label="Novo compromisso" onclick="LP.actions.apptForm(null)">${ico('plus', 17)}</button>
              </div>
              <div class="appt-list">
                ${dayAppts.length ? dayAppts.map((a) => apptRow(a, false)).join('') : `<div class="it-empty small">${ico('calendar', 22)}<p>Nenhum compromisso neste dia.</p><button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.apptForm(null)">${ico('plus', 14)} Agendar neste dia</button></div>`}
              </div>
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('clock', 16)} Próximos</h3>
                  <p class="section-sub">Agendados a partir de hoje</p>
                </div>
              </div>
              <div class="mini-list">${nextRows || `<div class="mini-ok">${ico('checkCircle', 15)} Nenhum compromisso futuro</div>`}</div>
            </section>
          </aside>
        </div>
      </div>`;
  };
})();
