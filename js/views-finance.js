/* LS — financeiro e relatórios */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const C = LP.calc;
  LP.views = LP.views || {};

  /* ============================================================
   *  FINANCEIRO
   * ============================================================ */
  LP.views.finance = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    if (!ui.financeYM || !/^\d{4}-\d{2}$/.test(ui.financeYM)) ui.financeYM = U.currentYM();
    const ym = ui.financeYM;
    const thisYM = U.currentYM();
    const txMonth = C.txOfMonth(state, ym).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const income = C.incomeOfMonth(state, ym);
    const expense = C.expenseOfMonth(state, ym);
    const result = income - expense;
    const prevYM = U.addMonths(ym, -1);
    const prevIncome = C.incomeOfMonth(state, prevYM);
    const prevExpense = C.expenseOfMonth(state, prevYM);
    const led = C.ledger(state, ym);
    const approved = (state.jobs || []).filter((j) => C.isApprovedStatus(j.status));
    const pendingList = approved.filter((j) => C.jobTotals(j).balance > 0.009);
    const pendingSum = U.sum(pendingList, (j) => C.jobTotals(j).balance);

    const chartMonths = U.lastMonths(6, ym);
    const chartIn = chartMonths.map((m) => C.incomeOfMonth(state, m));
    const chartOut = chartMonths.map((m) => C.expenseOfMonth(state, m));

    // entradas x saídas no mês para mini comparativo
    const deltaIn = prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : null;
    const deltaOut = prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : null;

    const txRows = txMonth.map((t) => {
      const isIn = t.type === 'in';
      const job = t.jobId ? C.jobOf(state, t.jobId) : null;
      const d = U.dateFromISO(t.date);
      return `<div class="tx-row ${isIn ? 'in' : 'out'}">
        <span class="tx-ic">${ico(isIn ? (t.jobId ? 'car' : 'trendUp') : (t.manual ? 'trendDown' : 'package'), 17)}</span>
        <div class="tx-main">
          <div class="tx-title">${e(t.description || (isIn ? 'Receita' : 'Despesa'))}</div>
          <div class="tx-sub"><span class="tag">${e(t.category || (isIn ? 'Receita' : 'Despesa'))}</span>${t.method ? `<span>${e(t.method)}</span>` : ''}<span>${d ? U.fmtDate(t.date) : ''}</span>${job ? `<span>${C.jobDocShort(job)} ${e(job.number)}</span>` : ''}</div>
        </div>
        <div class="tx-val">${isIn ? '+' : '−'} ${U.BRL(t.amount)}</div>
        <div class="tx-actions">
          ${job ? `<button type="button" class="icon-btn sm" title="Abrir ${C.jobDocShort(job)}" onclick="LP.app.go('#/orcamento/${e(job.id)}')">${ico('external', 15)}</button>` : `<button type="button" class="icon-btn sm danger" title="Excluir lançamento" onclick="LP.actions.deleteTx('${e(t.id)}')">${ico('trash', 15)}</button>`}
        </div>
      </div>`;
    }).join('');

    const outByCat = {};
    txMonth.filter((t) => t.type === 'out').forEach((t) => { outByCat[t.category || 'Outros'] = (outByCat[t.category || 'Outros'] || 0) + U.num(t.amount); });
    const catList = Object.keys(outByCat).map((k) => ({ name: k, value: outByCat[k] })).sort((a, b) => b.value - a.value);
    const catMax = Math.max(1, ...catList.map((c) => c.value));

    const consum = C.productConsumption(state, ym).slice(0, 6);
    const consumRows = consum.length ? consum.map((p) => `<div class="cons-row">
        <div class="mini-main"><div class="mini-title">${e(p.name)}</div><div class="mini-sub">${U.n1(p.qty)} un · ${p.moves} movimento${p.moves === 1 ? '' : 's'}</div></div>
        <b>${U.BRL(p.cost)}</b>
      </div>`).join('') : `<div class="mini-ok dim">${ico('package', 15)} Sem consumo de insumos registrado neste mês.</div>`;

    const isCurrent = ym === thisYM;
    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Financeiro</h2>
            <p>Entradas, saídas, lucro por OS e consumo de insumos</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.actions.txForm('in')">${ico('plus', 16)} Receita avulsa</button>
            <button type="button" class="btn btn-primary" onclick="LP.actions.txForm('out')">${ico('plus', 16)} Despesa</button>
          </div>
        </div>

        <div class="month-bar card">
          <button type="button" class="icon-btn sm" aria-label="Mês anterior" onclick="LP.actions.financeMonth(-1)">${ico('chevronLeft', 18)}</button>
          <div class="month-title">
            <b>${U.ymLong(ym)}</b>
            <small>${isCurrent ? 'mês atual' : 'histórico'} · ${txMonth.length} lançamento${txMonth.length === 1 ? '' : 's'}</small>
          </div>
          <input type="month" class="input input-sm month-input" aria-label="Escolher mês" value="${ym}" onchange="LP.actions.financeSetMonth(this.value)">
          <button type="button" class="icon-btn sm" aria-label="Próximo mês" onclick="LP.actions.financeMonth(1)" ${ym >= thisYM ? 'disabled' : ''}>${ico('chevronRight', 18)}</button>
          ${!isCurrent ? `<button type="button" class="btn btn-soft btn-xs" onclick="LP.actions.financeSetMonth('${thisYM}')">Mês atual</button>` : ''}
        </div>

        <div class="kpi-grid">
          <div class="kpi">
            <span class="k-ico green">${ico('arrowUp', 18)}</span>
            <div class="k-label">Entradas no mês</div>
            <div class="k-val">${U.BRL(income)}</div>
            <div class="k-sub">${deltaIn == null ? 'sem base no mês anterior' : `${deltaIn >= 0 ? '<span class="txt-up">▲' : '<span class="txt-down">▼'} ${U.pct(Math.abs(deltaIn))}</span> vs. mês anterior`}</div>
          </div>
          <div class="kpi">
            <span class="k-ico red">${ico('arrowDown', 18)}</span>
            <div class="k-label">Saídas no mês</div>
            <div class="k-val">${U.BRL(expense)}</div>
            <div class="k-sub">${deltaOut == null ? 'sem base no mês anterior' : `${deltaOut >= 0 ? '<span class="txt-down">▲' : '<span class="txt-up">▼'} ${U.pct(Math.abs(deltaOut))}</span> vs. mês anterior`}</div>
          </div>
          <div class="kpi">
            <span class="k-ico ${result >= 0 ? 'blue' : 'red'}">${ico('wallet', 18)}</span>
            <div class="k-label">Resultado do mês</div>
            <div class="k-val ${result < 0 ? 'neg' : ''}">${U.BRL(result)}</div>
            <div class="k-sub">${result >= 0 ? 'entradas menos saídas' : 'atenção: saídas maiores que entradas'}</div>
          </div>
          <div class="kpi">
            <span class="k-ico amber">${ico('receipt', 18)}</span>
            <div class="k-label">A receber (em aberto)</div>
            <div class="k-val">${U.BRL(pendingSum)}</div>
            <div class="k-sub">${pendingList.length ? `${pendingList.length} OS com saldo · todas as datas` : 'nenhum saldo em aberto'}</div>
          </div>
        </div>

        <div class="finance-grid">
          <div class="finance-main">
            <section class="card chart-card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">Fluxo de caixa</h3>
                  <p class="section-sub">Entradas e saídas nos 6 meses até ${U.ymLong(ym)}</p>
                </div>
                <span class="pill ${U.sum(chartIn) - U.sum(chartOut) >= 0 ? 'paid' : 'unpaid'}">Saldo ${U.BRL(U.sum(chartIn) - U.sum(chartOut))}</span>
              </div>
              ${LP.charts.grouped({
                labels: chartMonths.map((m) => U.ymLabel(m)),
                series: [
                  { name: 'Entradas', color: '#1f9d63', values: chartIn },
                  { name: 'Saídas', color: '#e05a4f', values: chartOut }
                ],
                title: 'Entradas e saídas por mês'
              })}
              ${LP.charts.legend([{ name: 'Entradas', color: '#1f9d63' }, { name: 'Saídas', color: '#e05a4f' }])}
            </section>

            <section class="card card-flush">
              <div class="card-head pad">
                <div>
                  <h3 class="section-title">Lançamentos de ${U.ymLong(ym)}</h3>
                  <p class="section-sub">Recebimentos de OS e lançamentos manuais</p>
                </div>
                <span class="list-count">${txMonth.length} ${txMonth.length === 1 ? 'lançamento' : 'lançamentos'}</span>
              </div>
              ${txMonth.length ? `<div class="tx-list">${txRows}</div>` : `<div class="pad">${LP.ui.empty({ icon: 'wallet', title: 'Nenhum lançamento neste mês', text: 'Recebimentos de OS aparecem aqui automaticamente. Você também pode lançar receitas e despesas avulsas.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.txForm('out')">${ico('plus', 15)} Lançar despesa</button>` })}</div>`}
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">Resultado por OS entregue no mês</h3>
                  <p class="section-sub">Regime de competência: serviço entregue no mês</p>
                </div>
              </div>
              <div class="ledger-grid">
                <div><small>OS entregues</small><b>${led.delivered}</b></div>
                <div><small>Receita dos serviços</small><b>${U.BRL(led.revenue)}</b></div>
                <div><small>Custo de peças e insumos</small><b class="neg">− ${U.BRL(led.jobCosts)}</b></div>
                <div><small>Lucro bruto</small><b class="pos">${U.BRL(led.grossProfit)}</b></div>
                <div><small>Despesas do mês</small><b class="neg">− ${U.BRL(led.expenses)}</b></div>
                <div class="grand"><small>Resultado líquido</small><b class="${led.net >= 0 ? 'pos' : 'neg'}">${U.BRL(led.net)}</b></div>
              </div>
              <div class="hint-line">${ico('info', 14)} O lucro por OS considera o preço de venda menos o custo dos itens. As despesas do mês já incluem compras de insumos lançadas manualmente.</div>
            </section>
          </div>

          <aside class="finance-side">
            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('droplet', 16)} Insumos mais consumidos</h3>
                  <p class="section-sub">Baixas por OS no mês</p>
                </div>
              </div>
              <div class="mini-list">${consumRows}</div>
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('chart', 16)} Despesas por categoria</h3>
                  <p class="section-sub">Saídas registradas em ${U.ymLabel(ym)}</p>
                </div>
              </div>
              ${catList.length ? `<div class="cat-bars">${catList.map((c) => `<div class="cat-bar">
                  <div class="cb-lbl"><span>${e(c.name)}</span><b>${U.BRL(c.value)}</b></div>
                  <div class="prog"><i style="width:${Math.max(4, Math.round((c.value / catMax) * 100))}%" class="red"></i></div>
                </div>`).join('')}</div>` : `<div class="mini-ok dim">${ico('checkCircle', 15)} Nenhuma despesa registrada neste mês.</div>`}
            </section>
          </aside>
        </div>
      </div>`;
  };

  /* ============================================================
   *  RELATÓRIOS
   * ============================================================ */
  LP.views.reports = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const n = [3, 6, 12].includes(Number(ui.reportMonths)) ? Number(ui.reportMonths) : 6;
    ui.reportMonths = n;
    const months = U.lastMonths(n, U.currentYM());
    const series = C.monthlySeries(state, n, U.currentYM());
    const ledgers = months.map((m) => ({ ym: m, ...C.ledger(state, m) }));
    const totalDelivered = U.sum(ledgers, (l) => l.delivered);
    const totalRevenue = U.sum(ledgers, (l) => l.revenue);
    const totalExpenses = U.sum(ledgers, (l) => l.expenses);
    const totalJobCosts = U.sum(ledgers, (l) => l.jobCosts);
    const totalNet = totalRevenue - totalJobCosts - totalExpenses;
    const ticket = totalDelivered ? totalRevenue / totalDelivered : 0;
    const sumQuoted = U.sum(series, (m) => m.quoted);
    const sumApproved = U.sum(series, (m) => m.approved);
    const conv = sumQuoted > 0 ? (sumApproved / sumQuoted) * 100 : 0;
    const monthSet = new Set(months);

    const periodJobFilter = (j) => {
      const ref = j.approvedAt || j.createdDate;
      return C.isApprovedStatus(j.status) && (monthSet.has(U.ym(j.approvedAt || j.deliveredDate || j.createdDate)) || monthSet.has(U.ym(ref)));
    };
    const svcRank = C.serviceRanking(state, periodJobFilter).slice(0, 8);
    const panelRank = C.panelRanking(state, periodJobFilter).slice(0, 8);
    const maxPanel = Math.max(1, ...panelRank.map((p) => p.count));

    // ranking de clientes no período (OS entregues)
    const clientMap = {};
    (state.jobs || []).forEach((j) => {
      if (j.status !== 'entregue' || !monthSet.has(U.ym(j.deliveredDate))) return;
      const c = C.clientOf(state, j.clientId);
      const t = C.jobTotals(j);
      if (!clientMap[j.clientId]) clientMap[j.clientId] = { id: j.clientId, name: c.name || 'Sem cliente', count: 0, revenue: 0, profit: 0 };
      clientMap[j.clientId].count += 1;
      clientMap[j.clientId].revenue += t.total;
      clientMap[j.clientId].profit += t.profit;
    });
    const clientRank = Object.values(clientMap).sort((a, b) => b.revenue - a.revenue).slice(0, 6);

    const monthRows = ledgers.slice().reverse().map((l) => `<tr>
        <td><b>${U.ymLabel(l.ym)}</b></td>
        <td class="num">${l.delivered}</td>
        <td class="num">${U.BRL(l.revenue)}</td>
        <td class="num neg">${l.jobCosts ? '− ' + U.BRL(l.jobCosts) : '—'}</td>
        <td class="num neg">${l.expenses ? '− ' + U.BRL(l.expenses) : '—'}</td>
        <td class="num ${l.net >= 0 ? 'pos' : 'neg'}"><b>${U.BRL(l.net)}</b></td>
      </tr>`).join('');

    const svcRows = svcRank.length ? svcRank.map((s, i) => `<tr>
        <td><span class="rank-n">${i + 1}</span> <b>${e(s.name)}</b></td>
        <td class="num">${U.n1(s.qty)}</td>
        <td class="num">${U.BRL(s.revenue)}</td>
        <td class="num">${U.BRL(s.profit)}</td>
        <td class="num"><span class="pill ${s.revenue > 0 && s.profit / s.revenue >= 0.35 ? 'paid' : 'neutral'}">${U.n1(s.revenue > 0 ? (s.profit / s.revenue) * 100 : 0)}%</span></td>
      </tr>`).join('') : `<tr><td colspan="5"><div class="mini-ok dim">Nenhum serviço aprovado no período.</div></td></tr>`;

    const panelBars = panelRank.length ? panelRank.map((p) => `<div class="cat-bar">
        <div class="cb-lbl"><span><b>${e(p.name)}</b> <small>· ${U.BRL(p.revenue)}</small></span><b>${p.count}×</b></div>
        <div class="prog"><i style="width:${Math.max(5, Math.round((p.count / maxPanel) * 100))}%"></i></div>
      </div>`).join('') : `<div class="mini-ok dim">Nenhuma peça atendida no período.</div>`;

    const clientRows = clientRank.length ? clientRank.map((c, i) => `<div class="mini-item">
        <span class="rank-n">${i + 1}</span>
        ${LP.ui.avatar(c.name, 34)}
        <div class="mini-main">
          <button type="button" class="mini-title linklike" onclick="LP.actions.clientDetail('${e(c.id)}')">${e(c.name)}</button>
          <div class="mini-sub">${c.count} OS entregue${c.count === 1 ? '' : 's'} · lucro ${U.BRL(c.profit)}</div>
        </div>
        <div class="mini-end"><b>${U.BRL(c.revenue)}</b></div>
      </div>`).join('') : `<div class="mini-ok dim">Nenhum serviço entregue no período.</div>`;

    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Relatórios</h2>
            <p>Desempenho da oficina nos últimos ${n} meses · atualizado automaticamente</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-soft" onclick="LP.actions.exportCSV('financeiro')">${ico('download', 16)} Financeiro CSV</button>
            <button type="button" class="btn btn-soft" onclick="LP.actions.exportCSV('servicos')">${ico('download', 16)} Serviços CSV</button>
            <div class="seg-control" role="group" aria-label="Período">
              ${[3, 6, 12].map((m) => `<button type="button" class="seg-btn ${n === m ? 'on' : ''}" onclick="LP.actions.setReportMonths(${m})">${m}m</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="kpi-grid kpi-grid-5">
          <div class="kpi"><span class="k-ico green">${ico('checkCircle', 18)}</span><div class="k-label">OS entregues</div><div class="k-val">${totalDelivered}</div><div class="k-sub">em ${n} meses</div></div>
          <div class="kpi"><span class="k-ico amber">${ico('wallet', 18)}</span><div class="k-label">Faturamento</div><div class="k-val">${U.BRLk(totalRevenue)}</div><div class="k-sub">${U.BRL(totalRevenue)}</div></div>
          <div class="kpi"><span class="k-ico blue">${ico('receipt', 18)}</span><div class="k-label">Ticket médio</div><div class="k-val">${U.BRL(ticket)}</div><div class="k-sub">por OS entregue</div></div>
          <div class="kpi"><span class="k-ico ${totalNet >= 0 ? 'blue' : 'red'}">${ico('trendUp', 18)}</span><div class="k-label">Resultado líquido</div><div class="k-val ${totalNet < 0 ? 'neg' : ''}">${U.BRLk(totalNet)}</div><div class="k-sub">${U.BRL(totalNet)}</div></div>
          <div class="kpi"><span class="k-ico purple">${ico('sparkles', 18)}</span><div class="k-label">Conversão</div><div class="k-val">${U.n1(conv)}%</div><div class="k-sub">${U.BRLk(sumApproved)} aprovados de ${U.BRLk(sumQuoted)}</div></div>
        </div>

        <section class="card chart-card">
          <div class="card-head">
            <div>
              <h3 class="section-title">Orçado × Aprovado × Entregue</h3>
              <p class="section-sub">Valores por mês de referência</p>
            </div>
            ${LP.charts.legend([{ name: 'Orçado', color: '#8ea4bd' }, { name: 'Aprovado', color: '#f2c230' }, { name: 'Entregue', color: '#1f9d63' }])}
          </div>
          ${LP.charts.grouped({
            labels: series.map((m) => m.label),
            series: [
              { name: 'Orçado', color: '#8ea4bd', values: series.map((m) => m.quoted) },
              { name: 'Aprovado', color: '#f2c230', values: series.map((m) => m.approved) },
              { name: 'Entregue', color: '#1f9d63', values: ledgers.map((l) => l.revenue) }
            ],
            height: 190,
            title: 'Orçado, aprovado e entregue por mês'
          })}
        </section>

        <div class="report-grid">
          <section class="card card-flush">
            <div class="card-head pad">
              <div>
                <h3 class="section-title">Resumo mensal</h3>
                <p class="section-sub">Receita entregue, custos dos itens, despesas e resultado</p>
              </div>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Mês</th><th class="num">OS</th><th class="num">Receita</th><th class="num">Custo itens</th><th class="num">Despesas</th><th class="num">Resultado</th></tr></thead>
                <tbody>${monthRows}</tbody>
                <tfoot><tr><td><b>Total</b></td><td class="num"><b>${totalDelivered}</b></td><td class="num"><b>${U.BRL(totalRevenue)}</b></td><td class="num neg"><b>− ${U.BRL(totalJobCosts)}</b></td><td class="num neg"><b>− ${U.BRL(totalExpenses)}</b></td><td class="num ${totalNet >= 0 ? 'pos' : 'neg'}"><b>${U.BRL(totalNet)}</b></td></tr></tfoot>
              </table>
            </div>
            <div class="hint-line pad-x">${ico('info', 14)} “Receita” considera o total das OS entregues no mês; “Despesas” são os lançamentos de saída do financeiro.</div>
          </section>

          <section class="card card-flush">
            <div class="card-head pad">
              <div>
                <h3 class="section-title">Serviços mais rentáveis</h3>
                <p class="section-sub">Serviços em orçamentos aprovados no período</p>
              </div>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Serviço</th><th class="num">Qtd</th><th class="num">Receita</th><th class="num">Lucro</th><th class="num">Margem</th></tr></thead>
                <tbody>${svcRows}</tbody>
              </table>
            </div>
          </section>

          <section class="card">
            <div class="card-head">
              <div>
                <h3 class="section-title">Peças mais atingidas</h3>
                <p class="section-sub">Onde os serviços foram aplicados no diagrama</p>
              </div>
            </div>
            <div class="cat-bars">${panelBars}</div>
          </section>

          <section class="card">
            <div class="card-head">
              <div>
                <h3 class="section-title">Melhores clientes</h3>
                <p class="section-sub">Por faturamento entregue no período</p>
              </div>
            </div>
            <div class="mini-list">${clientRows}</div>
          </section>
        </div>

        <section class="card export-card">
          <div>
            <h3 class="section-title">${ico('download', 17)} Exportar dados</h3>
            <p class="section-sub">Arquivos CSV compatíveis com Excel e Google Planilhas (separador ponto e vírgula)</p>
          </div>
          <div class="export-btns">
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('os')">Orçamentos e OS</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('clientes')">Clientes</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('veiculos')">Veículos</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('estoque')">Estoque</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('financeiro')">Financeiro</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('servicos')">Serviços realizados</button>
          </div>
        </section>
      </div>`;
  };
})();
