/* LS — tela inicial (painel da oficina) */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  LP.views = LP.views || {};

  function dateLong() {
    const d = new Date();
    const m = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][d.getMonth()];
    return `${U.WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} de ${m}`;
  }

  LP.views.dashboard = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const C = LP.calc;
    const jobs = state.jobs || [];
    const today = U.todayISO();
    const ym = U.currentYM();
    const prevYM = U.addMonths(ym, -1);
    const filterGargalo = !!(LP.app && LP.app.ui && LP.app.ui.dashboardGargalo);

    // Módulo 3 — Gargalo do pátio: OS paradas aguardando peça ou aprovação, com dias parado.
    const gargalo = C.stuckJobs(state);
    const gargaloPeca = gargalo.filter((g) => g.job.status === 'peca').length;
    const gargaloAprov = gargalo.filter((g) => g.job.status === 'enviado').length;
    const gargaloMax = gargalo.length ? gargalo[0].days : 0;

    const shopJobs = jobs.filter((j) => C.isShopStatus(j.status)).sort((a, b) => {
      const ord = { pronto: 0, montagem: 1, pintura: 2, funilaria: 3, peca: 4, aprovado: 5 };
      return (ord[a.status] ?? 9) - (ord[b.status] ?? 9) || String(a.promisedDate || '9999').localeCompare(String(b.promisedDate || '9999'));
    });
    const awaiting = jobs.filter((j) => j.status === 'enviado').sort((a, b) => String(a.approval && a.approval.sentAt || a.updatedAt || '').localeCompare(String(b.approval && b.approval.sentAt || b.updatedAt || '')));
    const drafts = jobs.filter((j) => j.status === 'orcamento');
    const approved = jobs.filter((j) => C.isApprovedStatus(j.status));
    const receivable = approved.filter((j) => C.jobTotals(j).balance > 0.009);
    const receivableSum = U.sum(receivable, (j) => C.jobTotals(j).balance);
    const incomeNow = C.incomeOfMonth(state, ym);
    const incomePrev = C.incomeOfMonth(state, prevYM);
    const delta = incomePrev > 0 ? ((incomeNow - incomePrev) / incomePrev) * 100 : null;
    const low = C.lowStock(state);
    const followUps = C.followUpPending(state, 3);
    const alerts = C.alerts(state);
    const series = C.monthlySeries(state, 6, ym);
    const totalQuoted = U.sum(series, (m) => m.quoted);
    const totalApproved = U.sum(series, (m) => m.approved);
    const conv = totalQuoted > 0 ? (totalApproved / totalQuoted) * 100 : 0;

    const appts = (state.appointments || [])
      .filter((a) => a.status !== 'cancelado' && a.status !== 'concluido' && a.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);

    const compName = C.companyName(state);
    const firstName = compName.split(/\s+/)[0] || compName;
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

    const funil = shopJobs.reduce((acc, j) => { acc[j.status] = (acc[j.status] || 0) + 1; return acc; }, {});

    const alertStrip = alerts.length ? `
      <div class="alert-strip" aria-label="Alertas">
        ${alerts.slice(0, 4).map((a) => `
          <button type="button" class="alert-chip tone-${a.tone}" onclick="LP.app.go('${a.go}')">
            <span class="ac-ic">${ico(a.icon, 15)}</span>
            <span class="ac-txt"><b>${e(a.title)}</b><small>${e(a.sub)}</small></span>
            ${ico('chevronRight', 15)}
          </button>`).join('')}
      </div>` : '';

    const patioRows = shopJobs.slice(0, 6).map((j) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      const m = C.statusMeta(j.status);
      return `<button type="button" class="dash-job" onclick="LP.app.go('#/orcamento/${e(j.id)}')">
        <span class="dash-job-ic" style="background:${m.bg};color:${m.color}">${ico(C.isProductionStatus(j.status) ? 'wrench' : 'car', 18)}</span>
        <span class="dash-job-main">
          <span class="dash-job-title"><b>OS ${e(j.number)}</b> · ${e(v.model || 'Veículo')}</span>
          <span class="dash-job-sub">${e(c.name)} ${v.plate ? '· ' + LP.ui.plateChip(v.plate) : ''}</span>
        </span>
        <span class="dash-job-side">
          ${LP.ui.statusPill(j.status)}
          <span class="dash-job-promise">${j.promisedDate ? (j.promisedDate < today ? `<span class="txt-late">Atrasado ${Math.abs(U.daysUntil(j.promisedDate))}d</span>` : j.promisedDate === today ? '<span class="txt-due">Entrega hoje</span>' : 'Entrega ' + U.fmtDateShort(j.promisedDate)) : 'Sem prazo'}</span>
        </span>
        <span class="dash-job-val">${U.BRL(C.jobTotals(j).total)}</span>
      </button>`;
    }).join('');

    const awaitingRows = awaiting.length ? awaiting.slice(0, 4).map((j) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      const sentAt = j.approval && j.approval.sentAt;
      const days = sentAt ? Math.max(0, Math.floor((Date.now() - new Date(sentAt).getTime()) / 86400000)) : 0;
      return `<div class="mini-item">
        ${LP.ui.avatar(c.name, 34)}
        <div class="mini-main">
          <button type="button" class="mini-title linklike" onclick="LP.app.go('#/orcamento/${e(j.id)}')">${e(c.name)}</button>
          <div class="mini-sub">Orç. ${e(j.number)} · ${e(v.model || 'Veículo')} ${days === 0 ? '· enviado hoje' : `· há ${days}d`}</div>
        </div>
        <div class="mini-end">
          <b>${U.BRL(C.jobTotals(j).total)}</b>
          <button type="button" class="mini-wa" title="Enviar no WhatsApp" onclick="LP.actions.sendApprovalWhatsApp('${e(j.id)}')">${ico('whatsapp', 15)}</button>
        </div>
      </div>`;
    }).join('') : LP.ui.empty({ icon: 'checkCircle', title: 'Nenhum orçamento parado', text: 'Tudo respondido pelos clientes.' });

    const stuckLabel = (days) => days <= 0 ? 'Parado hoje' : days === 1 ? 'Parado há 1 dia' : `Parado há ${days} dias`;
    const stuckSev = (days) => days >= 7 ? 'sev-3' : days >= 3 ? 'sev-2' : 'sev-1';
    const gargaloRows = gargalo.map(({ job: j, days, since }) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      const m = C.statusMeta(j.status);
      const kind = j.status === 'peca' ? 'Aguardando peça' : 'Aguardando aprovação';
      return `<button type="button" class="dash-job gargalo-row" onclick="LP.app.go('#/orcamento/${e(j.id)}')">
        <span class="dash-job-ic" style="background:${m.bg};color:${m.color}">${ico(j.status === 'peca' ? 'package' : 'clock', 18)}</span>
        <span class="dash-job-main">
          <span class="dash-job-title"><b>OS ${e(j.number)}</b> · ${e(v.model || 'Veículo')}</span>
          <span class="dash-job-sub"><span class="gr-part">${e(c.name)}</span>${v.plate ? `<span class="gr-part">${LP.ui.plateChip(v.plate)}</span>` : ''}<span class="gr-part">${e(kind)}</span>${since ? `<span class="gr-part">desde ${U.fmtDateShort(since)}</span>` : ''}</span>
        </span>
        <span class="dash-job-side">
          <span class="stuck-badge ${stuckSev(days)}">${ico('clock', 12)} ${e(stuckLabel(days))}</span>
          ${LP.ui.statusPill(j.status)}
        </span>
        <span class="dash-job-val">${U.BRL(C.jobTotals(j).total)}</span>
      </button>`;
    }).join('');

    const gargaloCard = `
      <section class="card gargalo-card ${gargalo.length ? 'has-stuck' : 'is-clear'} ${filterGargalo ? 'filtering' : ''}" aria-label="Filtro rápido Aguardando Peça ou Aprovação">
        <div class="gargalo-head">
          <span class="gargalo-ic ${gargaloMax >= 7 ? 'hot' : ''}">${ico('clock', 20)}</span>
          <div class="gargalo-main">
            <div class="gargalo-title">${ico('filter', 14)} Aguardando Peça / Aprovação ${gargalo.length ? `<span class="gargalo-count">${gargalo.length}</span>` : ''}</div>
            <div class="gargalo-sub">${gargalo.length
              ? `${gargaloPeca} aguardando peça · ${gargaloAprov} aguardando aprovação${gargaloMax > 0 ? ` · mais antigo parado há ${gargaloMax} ${gargaloMax === 1 ? 'dia' : 'dias'}` : ''}`
              : 'Nenhum veículo parado aguardando peça ou aprovação.'}</div>
          </div>
          ${gargalo.length ? `<button type="button" class="btn ${filterGargalo ? 'btn-primary' : 'btn-soft'} btn-sm gargalo-btn" aria-pressed="${filterGargalo ? 'true' : 'false'}" onclick="LP.app.toggleGargalo()">${ico(filterGargalo ? 'x' : 'filter', 15)} ${filterGargalo ? 'Limpar filtro' : 'Filtrar parados'}</button>` : ''}
        </div>
        ${filterGargalo ? `<div class="gargalo-panel">
          <div class="gargalo-panel-head"><b>OS paradas — aguardando peça ou aprovação</b><small>Somente estes registros; ordenados por tempo parado (mais antigos primeiro).</small></div>
          ${gargalo.length ? `<div class="dash-jobs gargalo-list">${gargaloRows}</div>` : `<div class="pad">${LP.ui.empty({ icon: 'checkCircle', title: 'Nenhum veículo parado', text: 'Não há OS aguardando peça nem orçamentos aguardando aprovação.' })}</div>`}
        </div>` : ''}
      </section>`;

    const apptRows = appts.length ? appts.map((a) => {
      const d = U.dateFromISO(a.date);
      return `<button type="button" class="mini-item as-btn" onclick="LP.actions.agendaGoDay('${e(a.date)}')">
        <span class="date-tile"><b>${d ? d.getDate() : '—'}</b><small>${d ? U.ymLabel(U.ym(d)).slice(0, 3) : ''}</small></span>
        <span class="mini-main">
          <span class="mini-title">${e(a.title)}</span>
          <span class="mini-sub">${e(a.time || '')} · ${e(a.type || 'Compromisso')}${a.clientId ? ' · ' + e((C.clientOf(state, a.clientId) || {}).name || '') : ''}</span>
        </span>
        ${ico('chevronRight', 16)}
      </button>`;
    }).join('') : LP.ui.empty({ icon: 'calendar', title: 'Agenda livre', text: 'Nenhum compromisso nos próximos dias.' });

    const lowRows = low.length ? low.slice(0, 5).map((p) => {
      const zero = U.num(p.qty) <= 0;
      return `<div class="mini-item">
        <span class="mini-ic ${zero ? 'zero' : ''}">${ico('package', 16)}</span>
        <div class="mini-main">
          <div class="mini-title">${e(p.name)}</div>
          <div class="mini-sub">${e(p.category || 'Insumo')} · mínimo ${U.n1(p.min)} ${e(p.unit || 'un')}</div>
        </div>
        <div class="mini-end">
          <span class="pill ${zero ? 'late' : 'low'}">${zero ? 'Sem estoque' : `${U.n1(p.qty)} ${e(p.unit || 'un')}`}</span>
        </div>
      </div>`;
    }).join('') : `<div class="mini-ok">${ico('checkCircle', 16)} Estoque saudável</div>`;

    const fuRows = followUps.length ? followUps.slice(0, 3).map((j) => {
      const c = C.clientOf(state, j.clientId), v = C.vehicleOf(state, j.vehicleId);
      return `<div class="mini-item">
        ${LP.ui.avatar(c.name, 34)}
        <div class="mini-main">
          <div class="mini-title">${e(c.name)}</div>
          <div class="mini-sub">${e(v.model || 'Veículo')} · entregue ${U.fmtDateShort(j.deliveredDate)}</div>
        </div>
        <div class="mini-end">
          <button type="button" class="btn btn-wa btn-xs" onclick="LP.actions.sendFollowUp('${e(j.id)}')">${ico('whatsapp', 13)} Enviar</button>
        </div>
      </div>`;
    }).join('') : `<div class="mini-ok">${ico('checkCircle', 16)} Nenhum pós-venda pendente</div>`;

    view.innerHTML = `
      <div class="page dash">
        <section class="hero">
          <div class="hero-glow" aria-hidden="true"></div>
          <div class="hero-copy">
            <div class="hero-kicker">${ico('sparkles', 13)} ${e(dateLong())}</div>
            <h2>${greet}, <em>${e(firstName)}.</em><br>Sua oficina em um só lugar.</h2>
            <p>${shopJobs.length ? `<b>${shopJobs.length}</b> ${shopJobs.length === 1 ? 'carro no pátio' : 'carros no pátio'}` : 'Pátio livre hoje'}${awaiting.length ? ` · <b>${awaiting.length}</b> aguardando aprovação` : ''}${low.length ? ` · <b>${low.length}</b> itens para repor` : ''}.</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 17)} Novo orçamento</button>
              <button type="button" class="btn btn-hero-ghost" onclick="LP.app.go('#/patio')">${ico('kanban', 17)} Abrir pátio</button>
            </div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="hero-ring"></div>
            ${ico('car', 190)}
          </div>
        </section>

        ${alertStrip}

        ${gargaloCard}

        ${filterGargalo ? '' : `
        <section class="kpi-grid">
          <div class="kpi">
            <span class="k-ico amber">${ico('car', 18)}</span>
            <div class="k-label">Na oficina</div>
            <div class="k-val">${shopJobs.length}</div>
            <div class="k-sub">${shopJobs.length ? Object.keys(funil).slice(0, 3).map((k) => `${funil[k]} ${C.statusMeta(k).label.toLowerCase()}`).join(' · ') : 'Nenhum veículo em serviço'}</div>
          </div>
          <div class="kpi">
            <span class="k-ico green">${ico('wallet', 18)}</span>
            <div class="k-label">Recebido no mês</div>
            <div class="k-val">${U.BRLk(incomeNow)}</div>
            <div class="k-sub">${delta == null ? 'Sem base no mês anterior' : delta >= 0 ? `<span class="txt-up">${ico('arrowUp', 12)} ${U.pct(Math.abs(delta))}</span> vs. mês anterior` : `<span class="txt-down">${ico('arrowDown', 12)} ${U.pct(Math.abs(delta))}</span> vs. mês anterior`}</div>
          </div>
          <div class="kpi">
            <span class="k-ico blue">${ico('receipt', 18)}</span>
            <div class="k-label">A receber</div>
            <div class="k-val">${U.BRLk(receivableSum)}</div>
            <div class="k-sub">${receivable.length ? `${receivable.length} OS com saldo em aberto` : 'Nenhum saldo em aberto'}</div>
          </div>
          <div class="kpi">
            <span class="k-ico purple">${ico('clock', 18)}</span>
            <div class="k-label">Orçamentos em aberto</div>
            <div class="k-val">${awaiting.length + drafts.length}</div>
            <div class="k-sub">${awaiting.length ? `${U.BRL(U.sum(awaiting, (j) => C.jobTotals(j).total))} aguardando resposta` : 'Nenhum enviado aguardando'}</div>
          </div>
        </section>

        <div class="dash-grid">
          <div class="dash-main">
            <section class="card card-flush">
              <div class="card-head">
                <div>
                  <h3 class="section-title">Pátio agora</h3>
                  <p class="section-sub">Veículos em produção e prontos para entrega</p>
                </div>
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.app.go('#/patio')">${ico('kanban', 15)} Ver pátio</button>
              </div>
              ${shopJobs.length ? `<div class="dash-jobs">${patioRows}${shopJobs.length > 6 ? `<button type="button" class="dash-more" onclick="LP.app.go('#/servicos?f=patio')">Ver todos os ${shopJobs.length} veículos na oficina ${ico('arrowRight', 14)}</button>` : ''}</div>` : `<div class="pad">${LP.ui.empty({ icon: 'car', title: 'Pátio livre', text: 'Quando um orçamento for aprovado, o veículo aparece aqui.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 15)} Criar orçamento</button>` })}</div>`}
            </section>

            <div class="chart-grid">
              <section class="card chart-card">
                <div class="card-head">
                  <div>
                    <h3 class="section-title">Entradas de caixa</h3>
                    <p class="section-sub">Recebimentos dos últimos 6 meses</p>
                  </div>
                  <span class="pill neutral">${U.BRLk(U.sum(series, (m) => m.income))} no período</span>
                </div>
                ${LP.charts.bars({ labels: series.map((m) => m.label), values: series.map((m) => m.income), money: true, color: '#f2c230', title: 'Recebido por mês' })}
              </section>
              <section class="card chart-card">
                <div class="card-head">
                  <div>
                    <h3 class="section-title">Orçado × Aprovado</h3>
                    <p class="section-sub">Conversão dos últimos 6 meses</p>
                  </div>
                  <span class="pill ${conv >= 60 ? 'paid' : conv >= 35 ? 'partial' : 'neutral'}">${U.n1(conv)}% de conversão</span>
                </div>
                ${LP.charts.grouped({
                  labels: series.map((m) => m.label),
                  series: [
                    { name: 'Orçado', color: '#8ea4bd', values: series.map((m) => m.quoted) },
                    { name: 'Aprovado', color: '#f2c230', values: series.map((m) => m.approved) }
                  ],
                  title: 'Orçado versus aprovado'
                })}
                ${LP.charts.legend([{ name: 'Orçado', color: '#8ea4bd' }, { name: 'Aprovado', color: '#f2c230' }])}
              </section>
            </div>
          </div>

          <aside class="dash-side">
            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('clock', 16)} Aguardando aprovação</h3>
                  <p class="section-sub">Envie o link e acompanhe</p>
                </div>
                ${awaiting.length > 4 ? `<button type="button" class="link-btn" onclick="LP.app.go('#/servicos?f=enviado')">Ver todos</button>` : ''}
              </div>
              <div class="mini-list">${awaitingRows}</div>
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('calendar', 16)} Próximos compromissos</h3>
                  <p class="section-sub">Sua agenda dos próximos dias</p>
                </div>
                <button type="button" class="link-btn" onclick="LP.app.go('#/agenda')">Agenda</button>
              </div>
              <div class="mini-list">${apptRows}</div>
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('package', 16)} Estoque baixo</h3>
                  <p class="section-sub">Itens no mínimo ou abaixo</p>
                </div>
                <button type="button" class="link-btn" onclick="LP.app.go('#/estoque')">Repor</button>
              </div>
              <div class="mini-list">${lowRows}</div>
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3 class="section-title">${ico('message', 16)} Pós-venda</h3>
                  <p class="section-sub">Clientes entregues há 3 dias ou mais</p>
                </div>
              </div>
              <div class="mini-list">${fuRows}</div>
            </section>
          </aside>
        </div>
        `}
      </div>`;
  };
})();
