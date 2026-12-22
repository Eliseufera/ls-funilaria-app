/* LS — regras de negócio, totais e indicadores */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;

  const STATUS = {
    orcamento: { label: 'Rascunho', long: 'Orçamento em elaboração', color: '#64748b', bg: 'var(--grey-soft)', group: 'quote' },
    enviado: { label: 'Aguard. aprovação', long: 'Orçamento enviado — aguardando aprovação', color: '#c97a00', bg: '#fff1d4', group: 'quote' },
    aprovado: { label: 'Aprovado', long: 'Aprovado — aguardando início', color: '#2f6fec', bg: '#e3ecff', group: 'shop' },
    peca: { label: 'Aguard. peça', long: 'Aguardando peça', color: '#b45309', bg: '#ffedd5', group: 'shop' },
    funilaria: { label: 'Em funilaria', long: 'Em funilaria', color: '#7c3aed', bg: '#ede9fe', group: 'shop' },
    pintura: { label: 'Em pintura', long: 'Em pintura', color: '#c2410c', bg: '#ffe4d4', group: 'shop' },
    montagem: { label: 'Montagem', long: 'Montagem e polimento', color: '#0e7490', bg: '#cffafe', group: 'shop' },
    pronto: { label: 'Pronto', long: 'Pronto para entrega', color: '#15803d', bg: '#dcfce7', group: 'shop' },
    entregue: { label: 'Entregue', long: 'Entregue', color: '#475569', bg: '#e7ecf1', group: 'done' },
    recusado: { label: 'Recusado', long: 'Recusado / cancelado', color: '#b91c1c', bg: '#fee2e2', group: 'closed' }
  };
  const SHOP_STAGES = ['aprovado', 'peca', 'funilaria', 'pintura', 'montagem', 'pronto'];
  const ALL_STAGES = ['orcamento', 'enviado', 'aprovado', 'peca', 'funilaria', 'pintura', 'montagem', 'pronto', 'entregue', 'recusado'];
  const PRODUCTION = ['funilaria', 'pintura', 'montagem', 'pronto', 'entregue'];
  const APPROVED = ['aprovado', 'peca', 'funilaria', 'pintura', 'montagem', 'pronto', 'entregue'];
  const NEXT = {
    orcamento: 'enviado', enviado: 'aprovado', aprovado: 'funilaria', peca: 'funilaria',
    funilaria: 'pintura', pintura: 'montagem', montagem: 'pronto', pronto: 'entregue'
  };

  // Aceita tanto o estado completo ({ settings: { company } }) quanto o próprio settings ({ company }) ou o objeto company.
  const companyOf = (st) => {
    if (!st || typeof st !== 'object') return {};
    if (st.settings && st.settings.company) return st.settings.company;
    if (st.company && typeof st.company === 'object') return st.company;
    return st;
  };

  const C = {
    STATUS, SHOP_STAGES, ALL_STAGES, PRODUCTION, APPROVED, NEXT,
    isShopStatus: (st) => SHOP_STAGES.includes(st),
    isProductionStatus: (st) => PRODUCTION.includes(st),
    isApprovedStatus: (st) => APPROVED.includes(st),
    isOpen: (job) => job && !['entregue', 'recusado'].includes(job.status),
    isOverdue: (job) => {
      if (!job || !SHOP_STAGES.includes(job.status)) return false;
      if (!job.promisedDate) return false;
      return job.promisedDate < U.todayISO();
    },
    clientOf: (state, id) => (state.clients || []).find((c) => c.id === id) || { id: '', name: 'Sem cliente', phone: '', doc: '', email: '' },
    vehicleOf: (state, id) => (state.vehicles || []).find((v) => v.id === id) || { id: '', plate: '', model: 'Veículo', brand: '', color: '', year: '', size: 'hatch', km: '' },
    techOf: (state, id) => (state.technicians || []).find((t) => t.id === id) || null,
    productOf: (state, id) => (state.products || []).find((p) => p.id === id) || null,
    serviceOf: (state, id) => (state.catalog || []).find((s) => s.id === id) || null,
    jobOf: (state, id) => (state.jobs || []).find((j) => j.id === id) || null,
    companyOf,
    companyName: (state) => String(companyOf(state).name || '').trim() || 'Minha Oficina',
    companyTagline: (state) => String(companyOf(state).tagline || '').trim() || 'Funilaria e Pintura',
    companyPhone: (state) => { const c = companyOf(state); return c.whatsapp || c.phone || ''; },
    // Módulo 3 — Gargalo do pátio: data de referência e dias parado (statusChangedAt → envio → updatedAt → createdAt → createdDate).
    stuckSince: (job) => {
      if (!job) return '';
      const extra = job.status === 'enviado' && job.approval && job.approval.sentAt ? job.approval.sentAt : '';
      return String(job.statusChangedAt || extra || job.updatedAt || job.createdAt || job.createdDate || '').slice(0, 10);
    },
    stuckDays: (job) => {
      const since = C.stuckSince(job);
      if (!since) return 0;
      return Math.max(0, U.diffDays(since, U.todayISO()));
    },
    stuckJobs: (state) => (state && Array.isArray(state.jobs) ? state.jobs : [])
      .filter((j) => j && (j.status === 'peca' || j.status === 'enviado'))
      .map((job) => ({ job, days: C.stuckDays(job), since: C.stuckSince(job) }))
      .sort((a, b) => b.days - a.days || Number(b.job.number || 0) - Number(a.job.number || 0)),
    statusMeta: (st) => STATUS[st] || { label: st || '—', long: st || '—', color: '#64748b', bg: 'var(--grey-soft)', group: 'closed' },
    jobDocTitle: (job) => (['orcamento', 'enviado'].includes(job.status) ? 'Orçamento' : 'Ordem de Serviço'),
    jobDocShort: (job) => (['orcamento', 'enviado'].includes(job.status) ? 'Orçamento' : 'OS'),

    itemTotal: (it) => U.num(it.qty || 1) * U.num(it.price),
    itemCost: (it) => U.num(it.qty || 1) * U.num(it.cost),

    jobTotals(job) {
      const items = job.items || [];
      const subtotal = U.sum(items, (it) => C.itemTotal(it));
      const itemCost = U.sum(items, (it) => C.itemCost(it));
      const extraCost = Math.max(0, U.num(job.extraCost));
      const cost = itemCost + extraCost;
      const discount = Math.max(0, U.num(job.discount));
      const total = Math.max(0, subtotal - discount);
      const paid = U.sum(job.payments || [], (p) => p.amount);
      const balance = Math.max(0, Math.round((total - paid) * 100) / 100);
      const profit = total - cost;
      const margin = total > 0 ? (profit / total) * 100 : 0;
      return { subtotal, itemCost, extraCost, cost, discount, total, paid, balance, profit, margin, items: items.length };
    },

    panelMarks(job) {
      const marks = {};
      (job.items || []).forEach((it) => {
        if (it.kind !== 'panel' || !it.panelId) return;
        (marks[it.panelId] = marks[it.panelId] || []).push(it);
      });
      return marks;
    },

    itemGroups(job) {
      const items = job.items || [];
      const marks = C.panelMarks(job);
      const panels = [];
      (LP.diagram ? LP.diagram.panels : []).forEach((p) => {
        if (marks[p.id] && marks[p.id].length) panels.push({ panelId: p.id, panel: p, items: marks[p.id] });
      });
      // painéis desconhecidos (por segurança)
      Object.keys(marks).forEach((id) => {
        if (!panels.find((x) => x.panelId === id)) {
          panels.push({ panelId: id, panel: (LP.diagram && LP.diagram.byId[id]) || { id, name: id }, items: marks[id] });
        }
      });
      return {
        panels,
        services: items.filter((i) => i.kind === 'service'),
        parts: items.filter((i) => i.kind === 'part'),
        products: items.filter((i) => i.kind === 'product'),
        fees: items.filter((i) => i.kind === 'fee')
      };
    },

    syncSteps(job, state) {
      const labels = [];
      (job.items || []).forEach((it) => {
        if (it.kind !== 'panel' && it.kind !== 'service') return;
        const svc = C.serviceOf(state, it.serviceId);
        if (!svc || !Array.isArray(svc.steps)) return;
        svc.steps.forEach((l) => { if (l && !labels.includes(l)) labels.push(l); });
      });
      const old = {};
      (job.steps || []).forEach((s) => { old[s.label] = !!s.done; });
      job.steps = labels.map((l) => ({ id: 'st-' + U.hashCode(l).slice(0, 6), label: l, done: !!old[l] }));
      return job.steps;
    },

    deductStock(state, job, date) {
      if (!job || job.stockDeducted) return;
      const dt = date || U.todayISO();
      (job.items || []).forEach((it) => {
        if (it.kind !== 'product') return;
        const qty = Math.max(0, U.num(it.qty));
        const p = C.productOf(state, it.productId);
        if (!p || !qty) return;
        p.qty = Math.max(0, Math.round((U.num(p.qty) - qty) * 100) / 100);
        state.stockMoves = state.stockMoves || [];
        state.stockMoves.push({
          id: U.uid('mv'), date: dt, productId: p.id, productName: p.name, qty: -qty,
          type: 'job', reason: `Consumo OS ${job.number || ''}`.trim(), jobId: job.id,
          cost: U.num(it.cost != null ? it.cost : p.cost)
        });
      });
      job.stockDeducted = true;
    },

    restoreStock(state, job) {
      if (!job || !job.stockDeducted) return;
      const dt = U.todayISO();
      (job.items || []).forEach((it) => {
        if (it.kind !== 'product') return;
        const qty = Math.max(0, U.num(it.qty));
        const p = C.productOf(state, it.productId);
        if (!p || !qty) return;
        p.qty = Math.round((U.num(p.qty) + qty) * 100) / 100;
        state.stockMoves = state.stockMoves || [];
        state.stockMoves.push({
          id: U.uid('mv'), date: dt, productId: p.id, productName: p.name, qty: qty,
          type: 'restore', reason: `Estorno OS ${job.number || ''}`.trim(), jobId: job.id,
          cost: U.num(it.cost != null ? it.cost : p.cost)
        });
      });
      job.stockDeducted = false;
    },

    syncStockForStatus(state, job) {
      const prod = C.isProductionStatus(job.status);
      if (prod && !job.stockDeducted) C.deductStock(state, job, job.deliveredDate || U.todayISO());
      else if (!prod && job.stockDeducted) C.restoreStock(state, job);
    },

    adjustProductQty(state, productId, delta, opts = {}) {
      const p = C.productOf(state, productId);
      if (!p) return;
      const before = U.num(p.qty);
      p.qty = Math.max(0, Math.round((before + delta) * 100) / 100);
      const real = Math.round((p.qty - before) * 100) / 100;
      if (real !== 0) {
        state.stockMoves = state.stockMoves || [];
        state.stockMoves.push({
          id: U.uid('mv'), date: opts.date || U.todayISO(), productId: p.id, productName: p.name, qty: real,
          type: opts.type || 'adjust', reason: opts.reason || (real > 0 ? 'Entrada manual' : 'Saída manual'),
          jobId: '', cost: U.num(p.cost)
        });
      }
      return real;
    },

    addPayment(state, job, payment) {
      const amount = Math.round(U.num(payment.amount) * 100) / 100;
      if (!(amount > 0)) return null;
      const p = {
        id: U.uid('pay'), date: payment.date || U.todayISO(), amount,
        method: payment.method || job.paymentMethod || 'Pix', note: payment.note || ''
      };
      job.payments = job.payments || [];
      p.receiptNumber = `REC-${job.number}-${String(p.id).slice(-5).toUpperCase()}`;
      job.payments.push(p);
      state.transactions = state.transactions || [];
      const c = C.clientOf(state, job.clientId);
      state.transactions.push({
        id: U.uid('tx'), date: p.date, type: 'in', category: 'Serviço',
        description: `Recebimento da OS ${job.number} — ${c.name || ''}`,
        amount: p.amount, method: p.method, jobId: job.id, paymentId: p.id, manual: false, createdAt: new Date().toISOString()
      });
      job.updatedAt = new Date().toISOString();
      return p;
    },

    removePayment(state, job, paymentId) {
      const p = (job.payments || []).find((x) => x.id === paymentId);
      if (!p) return false;
      job.payments = job.payments.filter((x) => x.id !== paymentId);
      state.transactions = (state.transactions || []).filter((t) => !(t.jobId === job.id && t.paymentId === paymentId));
      job.updatedAt = new Date().toISOString();
      return true;
    },

    addExpense(state, exp) {
      state.transactions = state.transactions || [];
      const t = {
        id: U.uid('tx'), date: exp.date || U.todayISO(), type: 'out', category: exp.category || 'Outros',
        description: exp.description || 'Despesa', amount: Math.abs(U.num(exp.amount)),
        method: exp.method || 'Pix', jobId: '', paymentId: '', manual: true, createdAt: new Date().toISOString()
      };
      state.transactions.push(t);
      return t;
    },

    addManualIncome(state, inc) {
      state.transactions = state.transactions || [];
      const t = {
        id: U.uid('tx'), date: inc.date || U.todayISO(), type: 'in', category: inc.category || 'Receita avulsa',
        description: inc.description || 'Receita', amount: Math.abs(U.num(inc.amount)),
        method: inc.method || 'Pix', jobId: '', paymentId: '', manual: true, createdAt: new Date().toISOString()
      };
      state.transactions.push(t);
      return t;
    },

    txOfMonth(state, ym) {
      return (state.transactions || []).filter((t) => String(t.date || '').slice(0, 7) === ym);
    },
    incomeOfMonth(state, ym) {
      return U.sum(C.txOfMonth(state, ym).filter((t) => t.type === 'in'), (t) => t.amount);
    },
    expenseOfMonth(state, ym) {
      return U.sum(C.txOfMonth(state, ym).filter((t) => t.type === 'out'), (t) => t.amount);
    },

    monthlySeries(state, n = 6, endYM) {
      const months = U.lastMonths(n || 6, endYM || U.currentYM());
      return months.map((ym) => {
        const income = C.incomeOfMonth(state, ym);
        const expense = C.expenseOfMonth(state, ym);
        const jobsMonth = (state.jobs || []).filter((j) => U.ym(j.createdDate) === ym && j.status !== 'orcamento');
        const quoted = U.sum(jobsMonth, (j) => C.jobTotals(j).total);
        const approvedJobs = (state.jobs || []).filter((j) => j.approvedAt && U.ym(j.approvedAt) === ym && C.isApprovedStatus(j.status));
        const approved = U.sum(approvedJobs, (j) => C.jobTotals(j).total);
        return { ym, label: U.ymLabel(ym), income, expense, quoted, approved, quotedCount: jobsMonth.length, approvedCount: approvedJobs.length };
      });
    },

    followUpPending(state, days = 3) {
      const today = U.todayISO();
      return (state.jobs || []).filter((j) => j.status === 'entregue' && !j.followUp && j.deliveredDate && U.diffDays(j.deliveredDate, today) >= days);
    },

    lowStock(state) {
      return (state.products || []).filter((p) => p.active !== false && U.num(p.qty) <= U.num(p.min)).sort((a, b) => (U.num(a.qty) - U.num(a.min)) - (U.num(b.qty) - U.num(b.min)));
    },

    overdueJobs(state) {
      return (state.jobs || []).filter((j) => C.isOverdue(j));
    },

    alerts(state) {
      const out = [];
      const today = U.todayISO();
      const awaiting = (state.jobs || []).filter((j) => j.status === 'enviado');
      if (awaiting.length) {
        out.push({
          id: 'awaiting', tone: 'warn', icon: 'clock', count: awaiting.length,
          title: `${awaiting.length} orçamento${awaiting.length > 1 ? 's' : ''} aguardando aprovação`,
          sub: `${U.BRL(U.sum(awaiting, (j) => C.jobTotals(j).total))} em jogo`,
          go: '#/servicos?f=enviado'
        });
      }
      const late = C.overdueJobs(state);
      if (late.length) {
        out.push({
          id: 'late', tone: 'bad', icon: 'alert', count: late.length,
          title: `${late.length} entrega${late.length > 1 ? 's' : ''} atrasada${late.length > 1 ? 's' : ''}`,
          sub: late.slice(0, 2).map((j) => `OS ${j.number} · ${C.vehicleOf(state, j.vehicleId).model}`).join(' · '),
          go: '#/patio'
        });
      }
      const low = C.lowStock(state);
      if (low.length) {
        out.push({
          id: 'stock', tone: 'warn', icon: 'package', count: low.length,
          title: `${low.length} item${low.length > 1 ? 's' : ''} com estoque baixo`,
          sub: low.slice(0, 3).map((p) => p.name).join(' · '),
          go: '#/estoque'
        });
      }
      const dueSoon = (state.jobs || []).filter((j) => C.isShopStatus(j.status) && j.promisedDate && j.promisedDate >= today && j.promisedDate <= U.addDays(today, 3));
      if (dueSoon.length) {
        out.push({
          id: 'due', tone: 'info', icon: 'calendar', count: dueSoon.length,
          title: `${dueSoon.length} entrega${dueSoon.length > 1 ? 's' : ''} nos próximos 3 dias`,
          sub: dueSoon.slice(0, 2).map((j) => `OS ${j.number} · ${U.fmtDateShort(j.promisedDate)}`).join(' · '),
          go: '#/patio'
        });
      }
      const unpaid = (state.jobs || []).filter((j) => ['pronto', 'entregue'].includes(j.status) && C.jobTotals(j).balance > 0.009);
      if (unpaid.length) {
        out.push({
          id: 'unpaid', tone: 'warn', icon: 'wallet', count: unpaid.length,
          title: `${unpaid.length} OS com pagamento em aberto`,
          sub: `${U.BRL(U.sum(unpaid, (j) => C.jobTotals(j).balance))} a receber`,
          go: '#/financeiro'
        });
      }
      const fu = C.followUpPending(state, 3);
      if (fu.length) {
        out.push({
          id: 'followup', tone: 'info', icon: 'message', count: fu.length,
          title: `${fu.length} pós-venda para fazer`,
          sub: 'Pergunte ao cliente como ficou o serviço',
          go: '#/servicos?f=entregue'
        });
      }
      const appts = (state.appointments || []).filter((a) => a.date === today && a.status !== 'cancelado').sort((a, b) => String(a.time).localeCompare(String(b.time)));
      if (appts.length) {
        out.push({
          id: 'today', tone: 'info', icon: 'calendar', count: appts.length,
          title: `${appts.length} compromisso${appts.length > 1 ? 's' : ''} hoje`,
          sub: appts.slice(0, 2).map((a) => `${a.time} ${a.title}`).join(' · '),
          go: '#/agenda'
        });
      }
      return out;
    },

    productConsumption(state, ym) {
      const map = {};
      (state.stockMoves || []).forEach((m) => {
        if (U.ym(m.date) !== ym || U.num(m.qty) >= 0) return;
        if (!['job', 'adjust'].includes(m.type)) return;
        const k = m.productId || m.productName;
        if (!map[k]) map[k] = { name: m.productName || k, qty: 0, cost: 0, moves: 0 };
        map[k].qty += Math.abs(U.num(m.qty));
        map[k].cost += Math.abs(U.num(m.qty)) * U.num(m.cost);
        map[k].moves += 1;
      });
      return Object.values(map).sort((a, b) => b.cost - a.cost);
    },

    ledger(state, ym) {
      const delivered = (state.jobs || []).filter((j) => j.status === 'entregue' && U.ym(j.deliveredDate) === ym);
      const revenue = U.sum(delivered, (j) => C.jobTotals(j).total);
      const jobCosts = U.sum(delivered, (j) => C.jobTotals(j).cost);
      const expenses = U.sum(C.txOfMonth(state, ym).filter((t) => t.type === 'out'), (t) => t.amount);
      return { delivered: delivered.length, revenue, jobCosts, expenses, net: revenue - jobCosts - expenses, grossProfit: revenue - jobCosts };
    },

    serviceRanking(state, filterFn) {
      const map = {};
      (state.jobs || []).filter(filterFn || (() => true)).forEach((job) => {
        (job.items || []).forEach((it) => {
          if (!['panel', 'service'].includes(it.kind)) return;
          const key = it.serviceId || it.name;
          const label = (C.serviceOf(state, it.serviceId) || {}).name || it.name;
          if (!map[key]) map[key] = { key, name: label, qty: 0, revenue: 0, cost: 0, profit: 0 };
          const qty = U.num(it.qty || 1);
          map[key].qty += qty;
          map[key].revenue += qty * U.num(it.price);
          map[key].cost += qty * U.num(it.cost);
          map[key].profit += qty * (U.num(it.price) - U.num(it.cost));
        });
      });
      return Object.values(map).sort((a, b) => b.revenue - a.revenue);
    },

    panelRanking(state, filterFn) {
      const map = {};
      (state.jobs || []).filter(filterFn || (() => true)).forEach((job) => {
        (job.items || []).forEach((it) => {
          if (it.kind !== 'panel' || !it.panelId) return;
          const p = (LP.diagram && LP.diagram.byId[it.panelId]) || { name: it.panelId };
          if (!map[it.panelId]) map[it.panelId] = { id: it.panelId, name: p.name, count: 0, revenue: 0 };
          map[it.panelId].count += 1;
          map[it.panelId].revenue += C.itemTotal(it);
        });
      });
      return Object.values(map).sort((a, b) => b.count - a.count || b.revenue - a.revenue);
    },

    clientStats(state, clientId) {
      const jobs = (state.jobs || []).filter((j) => j.clientId === clientId);
      const approved = jobs.filter((j) => C.isApprovedStatus(j.status));
      const totalSpent = U.sum(jobs.filter((j) => j.status === 'entregue'), (j) => C.jobTotals(j).total);
      const received = U.sum(jobs, (j) => C.jobTotals(j).paid);
      const vehicles = (state.vehicles || []).filter((v) => v.clientId === clientId);
      const last = jobs.filter((j) => j.deliveredDate).sort((a, b) => String(b.deliveredDate).localeCompare(String(a.deliveredDate)))[0];
      return { jobs, approvedCount: approved.length, totalSpent, received, vehicles, lastVisit: last ? last.deliveredDate : '' };
    }
  };

  LP.calc = C;
})();
