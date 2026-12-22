/* LS — ações principais: orçamentos/OS, pagamentos, aprovação e pátio */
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

  function pushHistory(job, text, at) {
    job.history = job.history || [];
    job.history.push({ id: U.uid('h'), at: at || nowISO(), text });
  }

  /* ============================================================
   *  LISTA / FILTROS
   * ============================================================ */
  A.setJobFilter = function (id) {
    LP.app.ui.jobsFilter = id || 'todos';
    refresh({ keepScroll: true });
  };
  A.setJobSort = function (v) {
    LP.app.ui.jobsSort = v || 'recent';
    refresh({ keepScroll: true });
  };
  A.clearJobFilters = function () {
    LP.app.ui.jobsFilter = 'todos';
    LP.app.ui.q.jobs = '';
    refresh({ keepScroll: true });
  };
  A.editJob = function (id) {
    closeSheet();
    LP.app.go('#/orcamento/' + id + '/editar');
  };

  /* ============================================================
   *  DETALHE: PEÇAS NO DIAGRAMA
   * ============================================================ */
  A.detailPanel = function (panelId) {
    const s = state();
    const job = C.jobOf(s, LP.app.ui.detailJobId);
    const panel = (LP.diagram && LP.diagram.byId && LP.diagram.byId[panelId]) || null;
    if (!job || !panel) return;
    const items = (job.items || []).filter((it) => it.kind === 'panel' && it.panelId === panelId);
    if (!items.length) {
      toast(`Nenhum serviço aplicado em ${panel.name}.`, 'info', 2400);
      return;
    }
    const total = U.sum(items, (it) => C.itemTotal(it));
    const body = `
      <div class="sheet-list">
        ${items.map((it) => `<div class="mini-item">
          <span class="mini-ic">${ico('wrench', 15)}</span>
          <div class="mini-main"><div class="mini-title">${e(it.name)}</div><div class="mini-sub">${U.n1(it.qty || 1)} × ${U.BRL(it.price)} · custo ${U.BRL(C.itemCost(it))}</div></div>
          <div class="mini-end"><b>${U.BRL(C.itemTotal(it))}</b></div>
        </div>`).join('')}
      </div>
      <div class="sheet-sum"><span>Total em ${e(panel.name)}</span><b>${U.BRL(total)}</b></div>`;
    LP.ui.sheet({
      title: panel.name,
      subtitle: `${items.length} ${items.length === 1 ? 'serviço aplicado' : 'serviços aplicados'} nesta peça`,
      body,
      footer: `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Fechar</button>
        <button type="button" class="btn btn-primary" onclick="LP.actions.editJob('${e(job.id)}')">${ico('edit', 15)} Editar no orçamento</button>`
    });
  };

  /* ============================================================
   *  PDF / IMPRESSÃO / WHATSAPP
   * ============================================================ */
  A.jobPDF = async function (id, mode) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    mode = mode || 'download';
    if (mode === 'print') {
      closeSheet();
      try { await LP.doc.printJob(s, job); }
      catch (err) { console.error(err); toast('Não foi possível abrir a impressão.', 'error'); }
      return;
    }
    toast('Gerando PDF...', 'info', 1800);
    try {
      const r = await LP.doc.jobPDF(s, job, { share: mode === 'share' });
      if (!r) return;
      if (r.aborted) return;
      if (r.saved) toast('PDF gerado: ' + r.filename, 'ok');
    } catch (err) {
      console.error(err);
      toast('Falha ao gerar o PDF. Tente novamente ou use Imprimir.', 'error', 4500);
    }
  };

  A.printJob = async function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    toast('Preparando impressão...', 'info', 1500);
    try { await LP.doc.printJob(s, job); }
    catch (err) { console.error(err); toast('Não foi possível abrir a impressão.', 'error'); }
  };

  function waKindFor(job) {
    if (job.status === 'orcamento') return 'quote';
    if (job.status === 'enviado') return 'approval';
    if (job.status === 'aprovado' || job.status === 'peca') return job.status === 'peca' ? 'waitingPart' : 'started';
    if (job.status === 'pronto') return 'ready';
    if (job.status === 'entregue') return job.followUp ? 'delivered' : 'followup';
    return 'update';
  }

  A.jobWhatsApp = function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    if (job.status === 'enviado') return A.sendApprovalWhatsApp(id);
    const c = C.clientOf(s, job.clientId);
    if (!U.digits(c.phone)) { toast('Cliente sem telefone/WhatsApp cadastrado.', 'error'); return; }
    const msg = LP.doc.messageFor(s, job, waKindFor(job));
    window.open(U.waLink(c.phone, msg), '_blank', 'noopener');
  };

  A.sendApprovalWhatsApp = function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const c = C.clientOf(s, job.clientId);
    if (!U.digits(c.phone)) { toast('Cliente sem telefone/WhatsApp cadastrado.', 'error'); return; }
    const msg = LP.doc.messageFor(s, job, 'approval');
    let changed = false;
    const now = nowISO();
    if (job.status === 'orcamento') {
      job.status = 'enviado';
      job.updatedAt = now;
      pushHistory(job, 'Orçamento enviado ao cliente pelo WhatsApp', now);
      changed = true;
    }
    job.approval = job.approval || {};
    if (!job.approval.sentAt) job.approval.sentAt = now;
    if (changed) LP.store.save();
    window.open(U.waLink(c.phone, msg), '_blank', 'noopener');
    if (changed) {
      closeSheet();
      refresh({ keepScroll: true });
      toast('Orçamento marcado como enviado. Abrindo WhatsApp...', 'ok');
    }
  };

  A.sendFollowUp = function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const c = C.clientOf(s, job.clientId);
    const msg = LP.doc.messageFor(s, job, 'followup');
    if (U.digits(c.phone)) window.open(U.waLink(c.phone, msg), '_blank', 'noopener');
    const now = nowISO();
    job.followUp = { doneAt: now, channel: 'WhatsApp' };
    job.updatedAt = now;
    pushHistory(job, 'Pós-venda enviado ao cliente pelo WhatsApp', now);
    LP.store.save();
    refresh({ keepScroll: true });
    toast(U.digits(c.phone) ? 'Pós-venda registrado e WhatsApp aberto.' : 'Pós-venda registrado.', 'ok');
  };

  /* ============================================================
   *  LINK / QR / CÓDIGO DE APROVAÇÃO
   * ============================================================ */
  A.copyApprovalLink = async function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const link = LP.doc.approvalLink(s, job);
    const ok = await U.copy(link);
    if (ok) toast('Link de aprovação copiado! Abra no navegador ou envie ao cliente.', 'ok', 3600);
    else toast('Não foi possível copiar. Toque em “QR Code” e copie o endereço exibido.', 'error', 4500);
  };

  A.copyApprovalCode = async function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job || !job.approval || !job.approval.code) { toast('Este orçamento ainda não tem código de aprovação.', 'info'); return; }
    const ok = await U.copy(job.approval.code);
    if (ok) toast('Código de aprovação copiado!', 'ok');
    else toast('Não foi possível copiar o código.', 'error');
  };

  A.showApprovalQR = function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const link = LP.doc.approvalLink(s, job);
    const warn = LP.doc.baseUrlWarning();
    const body = `
      <div class="qr-wrap">
        <div class="qr-box" id="qr-box"><span class="mut">Gerando QR Code...</span></div>
        <p class="qr-help">Peça para o cliente apontar a câmera do celular e abrir o link. Ele vê o orçamento e aprova na tela dele.</p>
        ${warn ? `<div class="hint-line warn">${ico('info', 14)} Este app está aberto em localhost ou arquivo local. O QR/link só funciona em outro celular depois de publicar o app online. Use o PDF + registro de aprovação manual enquanto isso.</div>` : ''}
        <div class="qr-link-box" id="qr-link-text">${e(link)}</div>
      </div>`;
    const footer = `
      <button type="button" class="btn btn-soft" onclick="LP.actions.copyApprovalLink('${e(job.id)}')">${ico('copy', 15)} Copiar link</button>
      <a class="btn btn-primary" href="${U.esc(link)}" target="_blank" rel="noopener">${ico('external', 15)} Abrir página</a>`;
    LP.ui.sheet({ title: 'QR Code do orçamento nº ' + job.number, subtitle: 'Aprovação online pelo celular do cliente', body, footer, wide: false,
      onOpen() { LP.doc.renderQR(byId('qr-box'), link, 230); } });
  };

  A.approvalForm = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const body = `
      <div class="hint-line">${ico('info', 14)} Registre a aprovação de duas formas: colete o nome de quem aprovou (pelo WhatsApp, telefone ou presencialmente) ou cole o código <b>LP1-...</b> gerado na página de aprovação.</div>
      <div class="form-grid">
        <div class="field full"><label for="ap-name">Nome de quem aprovou</label><input class="input" id="ap-name" maxlength="80" placeholder="Ex.: João da Silva" value="${e((job.approval && job.approval.approverName) || '')}" autocomplete="off"></div>
        <div class="field full"><label>Assinatura na tela (opcional)</label><div class="sig-box"><canvas id="sig-pad" class="sig-pad" width="900" height="320"></canvas><button type="button" class="btn btn-soft btn-xs" onclick="LP.actions.sigClear()">Limpar assinatura</button></div><small class="mut">O cliente pode assinar com o dedo ou com a caneta do tablet.</small></div>
        <div class="field full"><label for="ap-code">Código de aprovação (opcional)</label><textarea class="textarea code-area" id="ap-code" rows="2" placeholder="Cole aqui o código que começa com LP1-... (se o cliente aprovou pela página)"></textarea></div>
      </div>
      <p class="small mut">Ao confirmar, o orçamento passa para <b>Aprovado</b> e fica pronto para entrar em produção. Se o código for informado, validamos a assinatura e usamos o nome e o horário registrados nele.</p>`;
    const footer = `
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveApproval('${e(job.id)}')">${ico('checkCircle', 16)} Confirmar aprovação</button>`;
    LP.ui.sheet({ title: 'Registrar aprovação do cliente', subtitle: `Orçamento nº ${job.number} · ${U.BRL(C.jobTotals(job).total)}`, body, footer,
      onOpen() { const el = byId('ap-name'); if (el) el.focus(); A.sigInit(); } });
  };

  A.sigInit = function () {
    const c = byId('sig-pad'); if (!c) return;
    const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#18212b'; x.fillStyle = '#18212b';
    let d = 0, lx = 0, ly = 0; A._sigDirty = false; c.style.touchAction = 'none';
    const p = (ev) => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; };
    c.onpointerdown = (ev) => { ev.preventDefault(); d = 1; try { c.setPointerCapture(ev.pointerId); } catch (z) {} const q = p(ev); lx = q[0]; ly = q[1]; x.beginPath(); x.arc(lx, ly, 1.6, 0, 7); x.fill(); A._sigDirty = true; };
    c.onpointermove = (ev) => { if (!d) return; ev.preventDefault(); const q = p(ev); x.lineWidth = ev.pointerType === 'pen' ? 1.6 + (ev.pressure || 0.5) * 4 : 3.4; x.beginPath(); x.moveTo(lx, ly); x.lineTo(q[0], q[1]); x.stroke(); lx = q[0]; ly = q[1]; };
    c.onpointerup = c.onpointercancel = () => { d = 0; };
  };
  A.sigClear = function () { const c = byId('sig-pad'); if (!c) return; c.getContext('2d').clearRect(0, 0, c.width, c.height); A._sigDirty = false; };

  A.saveApproval = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    let name = String(val('ap-name') || '').trim();
    const codeRaw = String(val('ap-code') || '').trim().replace(/\s+/g, '');
    let code = '', approvedISO = '', usedCode = false;
    if (codeRaw) {
      const parsed = LP.doc.parseApprovalCode(codeRaw);
      if (!parsed) { toast('Código inválido. Confira se copiou o código LP1-... inteiro, sem cortar.', 'error', 4500); return; }
      if (parsed.id && job.id && parsed.id !== job.id) { toast('Este código pertence a outro orçamento.', 'error', 4500); return; }
      if (parsed.n && Number(parsed.n) !== Number(job.number)) { toast(`Este código é do orçamento nº ${parsed.n}, não do nº ${job.number}.`, 'error', 4500); return; }
      if (parsed.ok === false) { toast('Este código registra uma recusa, não uma aprovação.', 'error'); return; }
      name = String(parsed.nm || name).trim();
      code = codeRaw;
      usedCode = true;
      const dm = String(parsed.at || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
      approvedISO = dm ? new Date(+dm[1], +dm[2] - 1, +dm[3], +dm[4], +dm[5]).toISOString() : nowISO();
    } else {
      if (name.length < 2) { toast('Informe o nome de quem aprovou ou cole o código de aprovação.', 'error'); const el = byId('ap-name'); if (el) el.focus(); return; }
      approvedISO = nowISO();
      code = 'MANUAL-' + U.hashCode(`${job.id}|${name}|${approvedISO}`).slice(0, 8);
    }
    const now = nowISO();
    job.approval = Object.assign({ sentAt: '', approvedAt: '', approverName: '', code: '' }, job.approval || {});
    job.approval.approvedAt = approvedISO;
    job.approval.approverName = name;
    job.approval.code = code;
    if (A._sigDirty) { const sc = byId('sig-pad'); if (sc) { try { job.approval.signature = sc.toDataURL('image/png'); } catch (err) {} } }
    job.approval.sentAt = job.approval.sentAt || approvedISO;
    if (!job.approvedAt) job.approvedAt = approvedISO;
    job.updatedAt = now;
    let msg = `Orçamento aprovado por ${name}` + (usedCode ? ' · código de aprovação validado' : ' · registro manual');
    if (['orcamento', 'enviado'].includes(job.status)) {
      job.status = 'aprovado';
      msg = `Orçamento aprovado por ${name} — aguardando início do serviço`;
    }
    pushHistory(job, msg, now);
    LP.calc.syncSteps(job, s);
    LP.calc.syncStockForStatus(s, job);
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: false });
    toast(`Aprovação registrada: ${name}`, 'ok', 3600);
  };

  /* ============================================================
   *  ETAPAS / STATUS / PÁTIO
   * ============================================================ */
  A.toggleStep = function (jobId, stepId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const st = (job.steps || []).find((x) => x.id === stepId);
    if (!st) return;
    st.done = !st.done;
    job.updatedAt = nowISO();
    const allDone = job.steps.length > 0 && job.steps.every((x) => x.done);
    LP.store.save();
    refresh({ keepScroll: true });
    if (allDone && ['funilaria', 'pintura', 'montagem'].includes(job.status)) toast('Todas as etapas foram concluídas! Avance o status para Pronto.', 'ok', 3600);
  };

  A.statusSheet = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const body = `<div class="status-menu">
      ${C.ALL_STAGES.map((st) => {
        const m = C.statusMeta(st);
        const cur = job.status === st;
        return `<button type="button" class="status-opt ${cur ? 'on' : ''}" onclick="LP.actions.setStatus('${e(job.id)}','${st}')">
          <span class="so-dot" style="background:${m.color}"></span>
          <span class="so-main"><b>${e(m.label)}</b><small>${e(m.long)}</small></span>
          ${cur ? `<span class="so-now">${ico('check', 14)} Atual</span>` : ico('chevronRight', 16)}
        </button>`;
      }).join('')}
    </div>
    <div class="hint-line">${ico('info', 14)} Entrar em produção (funilaria, pintura, montagem, pronto ou entregue) dá baixa automática nos insumos do estoque. Voltar para orçamento/aprovação estorna a baixa. “Entregue” registra a data de entrega da OS.</div>`;
    LP.ui.sheet({ title: 'Alterar status', subtitle: `${C.jobDocShort(job)} nº ${job.number}`, body });
  };

  A.setStatus = function (jobId, newStatus) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job || !C.STATUS[newStatus]) return;
    if (job.status === newStatus) { toast('Este já é o status atual.', 'info'); closeSheet(); return; }
    const old = job.status;
    const oldMeta = C.statusMeta(old), newMeta = C.statusMeta(newStatus);
    const now = nowISO();
    const today = U.todayISO();
    job.status = newStatus;
    job.statusChangedAt = now;
    job.updatedAt = now;
    if (newStatus === 'enviado') {
      job.approval = job.approval || {};
      job.approval.sentAt = job.approval.sentAt || now;
    }
    if (['aprovado', 'peca', 'funilaria', 'pintura', 'montagem', 'pronto', 'entregue'].includes(newStatus) && !job.approvedAt) {
      const c = C.clientOf(s, job.clientId);
      job.approvedAt = now;
      job.approval = job.approval || {};
      job.approval.approvedAt = job.approval.approvedAt || now;
      job.approval.approverName = job.approval.approverName || c.name || 'Cliente';
      job.approval.code = job.approval.code || ('MANUAL-' + U.hashCode(`${job.id}|${now}`).slice(0, 8));
      pushHistory(job, `Aprovação registrada (${job.approval.approverName}) ao alterar status`, now);
    }
    if (newStatus === 'entregue') {
      job.deliveredDate = job.deliveredDate || today;
    } else if (old === 'entregue') {
      job.deliveredDate = '';
      if (job.followUp) job.followUp = null;
    }
    pushHistory(job, `Status alterado: ${oldMeta.label} → ${newMeta.label}`, now);
    LP.calc.syncSteps(job, s);
    LP.calc.syncStockForStatus(s, job);
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: true });
    toast(`Status atualizado para ${newMeta.label}.`, 'ok');
    if (newStatus === 'entregue' && C.jobTotals(job).balance > 0.009) {
      setTimeout(() => toast(`Atenção: OS entregue com saldo em aberto de ${U.BRL(C.jobTotals(job).balance)}.`, 'warn', 4500), 400);
    }
  };

  A.advanceStatus = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    if (job.status === 'enviado') { A.approvalForm(jobId); return; }
    const next = C.NEXT[job.status];
    if (!next) { toast('Este registro não tem próxima etapa.', 'info'); return; }
    A.setStatus(jobId, next);
  };

  /* ============================================================
   *  PAGAMENTOS
   * ============================================================ */
  A.setDeliveryCheck = function (jobId, index, checked) {
    const job = C.jobOf(LP.store.state, jobId); if (!job) return;
    job.deliveryChecklist = Array.isArray(job.deliveryChecklist) ? job.deliveryChecklist : [];
    job.deliveryChecklist[index] = !!checked;
    LP.store.save();
  };

  A.paymentForm = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const t = C.jobTotals(job);
    if (t.balance <= 0.009) {
      // permite mesmo assim registrar extra, mas deixa claro
    }
    const defMethod = job.paymentMethod || 'Pix';
    const body = `
      <div class="pay-summary">
        <div><small>Total</small><b>${U.BRL(t.total)}</b></div>
        <div><small>Já pago</small><b>${U.BRL(t.paid)}</b></div>
        <div class="${t.balance > 0.009 ? 'due' : 'ok'}"><small>Saldo em aberto</small><b>${U.BRL(t.balance)}</b></div>
      </div>
      <div class="form-grid">
        <div class="field"><label for="pay-amount">Valor recebido (R$) *</label><input class="input" id="pay-amount" type="number" inputmode="decimal" min="0.01" step="0.01" value="${t.balance > 0.009 ? (Math.round(t.balance * 100) / 100).toFixed(2) : ''}" placeholder="0,00"></div>
        <div class="field"><label for="pay-date">Data</label><input class="input" id="pay-date" type="date" value="${U.todayISO()}"></div>
        <div class="field"><label for="pay-method">Forma de pagamento</label><select class="select" id="pay-method">${LP.defaults.PAY_METHODS.map((m) => `<option value="${e(m)}" ${m === defMethod ? 'selected' : ''}>${e(m)}</option>`).join('')}</select></div>
        <div class="field"><label for="pay-note">Observação (opcional)</label><input class="input" id="pay-note" maxlength="120" placeholder="Ex.: sinal, parcelado, desconto combinado..."></div>
      </div>
      <div class="hint-line">${ico('info', 14)} O recebimento entra automaticamente no financeiro como entrada do mês da data informada.</div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.savePayment('${e(job.id)}')">${ico('wallet', 16)} Registrar pagamento</button>`;
    LP.ui.sheet({ title: 'Registrar pagamento', subtitle: `${C.jobDocShort(job)} nº ${job.number} · ${e(C.clientOf(s, job.clientId).name)}`, body, footer,
      onOpen() { const el = byId('pay-amount'); if (el) { el.focus(); el.select && el.select(); } } });
  };

  A.savePayment = function (jobId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const t = C.jobTotals(job);
    const amount = Math.round(U.num(val('pay-amount')) * 100) / 100;
    const date = val('pay-date') || U.todayISO();
    const method = val('pay-method') || 'Pix';
    const note = String(val('pay-note') || '').trim();
    if (!(amount > 0)) { toast('Informe um valor maior que zero.', 'error'); const el = byId('pay-amount'); if (el) el.focus(); return; }
    if (amount > t.balance + 0.005 && t.balance > 0.009) {
      toast(`O valor (${U.BRL(amount)}) é maior que o saldo em aberto (${U.BRL(t.balance)}).`, 'error', 4500);
      return;
    }
    if (t.balance <= 0.009 && amount > 0) {
      // pagamento extra permitido, só avisa
    }
    const p = C.addPayment(s, job, { amount, date, method, note });
    if (!p) { toast('Não foi possível registrar o pagamento.', 'error'); return; }
    pushHistory(job, `Pagamento de ${U.BRL(amount)} recebido (${method})`, nowISO());
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: true });
    toast(`Pagamento de ${U.BRL(amount)} registrado.`, 'ok');
    const nt = C.jobTotals(job);
    if (nt.balance <= 0.009 && job.status === 'pronto') {
      setTimeout(() => toast('Serviço quitado! Você já pode marcar como Entregue.', 'info', 3600), 450);
    }
  };

  A.printPaymentReceipt = async function (jobId, paymentId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const payment = (job.payments || []).find((x) => x.id === paymentId);
    if (!payment) { toast('Este pagamento não foi encontrado.', 'error'); return; }
    try {
      await LP.doc.printPaymentReceipt(s, job, payment);
    } catch (err) {
      console.error(err);
      toast('Não foi possível abrir o recibo para impressão.', 'error');
    }
  };

  A.removePayment = async function (jobId, paymentId) {
    const s = state();
    const job = C.jobOf(s, jobId);
    if (!job) return;
    const p = (job.payments || []).find((x) => x.id === paymentId);
    if (!p) return;
    const ok = await LP.ui.confirm({
      title: 'Remover pagamento?',
      danger: true,
      icon: 'trash',
      confirmText: 'Remover pagamento',
      message: `Pagamento de <b>${U.BRL(p.amount)}</b> em ${U.fmtDate(p.date)} (${e(p.method || 'Pix')}).\nO lançamento correspondente no financeiro também será removido e o saldo volta a ficar em aberto.`
    });
    if (!ok) return;
    C.removePayment(s, job, paymentId);
    pushHistory(job, `Pagamento de ${U.BRL(p.amount)} removido`, nowISO());
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Pagamento removido. Saldo reaberto.', 'ok');
  };

  /* ============================================================
   *  MAIS AÇÕES / DUPLICAR / EXCLUIR
   * ============================================================ */
  A.copyJobSummary = async function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const c = C.clientOf(s, job.clientId), v = C.vehicleOf(s, job.vehicleId);
    const t = C.jobTotals(job);
    const lines = [
      `${C.jobDocTitle(job)} nº ${job.number} — ${C.companyName(s)}`,
      `Cliente: ${c.name}${c.phone ? ' · ' + c.phone : ''}`,
      `Veículo: ${v.type === 'motorcycle' ? 'Moto · ' : ''}${v.brand ? v.brand + ' ' : ''}${v.model || ''}${v.plate ? ' · ' + U.fmtPlate(v.plate) : ''}`,
      `Situação: ${C.statusMeta(job.status).label}`,
      `Total: ${U.BRL(t.total)} · Pago: ${U.BRL(t.paid)} · Saldo: ${U.BRL(t.balance)}`,
      `Itens: ${(job.items || []).map((it) => it.name).filter(Boolean).slice(0, 12).join(', ')}`,
      `${C.jobDocTitle(job)} gerado por ${C.companyName(s)}`
    ];
    const ok = await U.copy(lines.join('\n'));
    toast(ok ? 'Resumo copiado!' : 'Não foi possível copiar.', ok ? 'ok' : 'error');
  };

  A.duplicateJob = function (id) {
    if (LP.store.isCreationBlocked()) {
      closeSheet();
      toast('Licença expirada: duplicar cria um novo orçamento e está bloqueado. Ative uma licença para continuar.', 'warn', 4600);
      if (LP.app && LP.app.showLicenseBlock) LP.app.showLicenseBlock();
      return;
    }
    const s = state();
    const src = C.jobOf(s, id);
    if (!src) return;
    closeSheet();
    const now = nowISO();
    const job = U.clone(src);
    job.id = U.uid('j-');
    job.number = ++s.settings.seq.job;
    job.status = 'orcamento';
    job.createdDate = U.todayISO();
    job.promisedDate = '';
    job.deliveredDate = '';
    job.approvedAt = '';
    job.approval = { sentAt: '', approvedAt: '', approverName: '', code: '' };
    job.payments = [];
    job.followUp = null;
    job.stockDeducted = false;
    job.discount = 0;
    job.photos = { before: [], after: [] };
    job.items = (job.items || []).map((it) => ({ ...it, id: U.uid('it') }));
    job.steps = (job.steps || []).map((st) => ({ ...st, done: false }));
    job.createdAt = now;
    job.updatedAt = now;
    job.history = [{ id: U.uid('h'), at: now, text: `Orçamento nº ${job.number} criado a partir do nº ${src.number}` }];
    s.jobs.push(job);
    LP.store.save();
    LP.editorKey = null;
    LP.editor = null;
    LP.app.go('#/orcamento/' + job.id + '/editar');
    toast(`Orçamento nº ${job.number} criado como cópia. Revise e salve.`, 'ok', 3600);
  };

  A.deleteJob = async function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    closeSheet();
    const c = C.clientOf(s, job.clientId);
    const t = C.jobTotals(job);
    const ok = await LP.ui.confirm({
      title: `Excluir ${C.jobDocShort(job)} nº ${job.number}?`,
      danger: true,
      icon: 'trash',
      confirmText: 'Excluir definitivamente',
      message: `Cliente: <b>${e(c.name)}</b> · Total ${U.BRL(t.total)}${job.stockDeducted ? '<br>O estoque baixado por esta OS será estornado.' : ''}${(job.payments || []).length ? '<br>Os pagamentos e lançamentos financeiros vinculados também serão removidos.' : ''}<br><b>Esta ação não pode ser desfeita.</b>`
    });
    if (!ok) return;
    if (job.stockDeducted) C.restoreStock(s, job);
    s.jobs = s.jobs.filter((j) => j.id !== job.id);
    s.transactions = (s.transactions || []).filter((tx) => tx.jobId !== job.id);
    LP.store.save();
    toast(`${C.jobDocShort(job)} nº ${job.number} excluído.`, 'ok');
    LP.app.go('#/servicos');
  };

  A.jobMoreSheet = function (id) {
    const s = state();
    const job = C.jobOf(s, id);
    if (!job) return;
    const item = (iconName, label, sub, onclick, cls) => `<button type="button" class="menu-item ${cls || ''}" onclick="${onclick}">
      <span class="menu-ic">${ico(iconName, 18)}</span><span class="menu-txt"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ico('chevronRight', 16)}</button>`;
    const body = `<div class="menu-list">
      ${item('edit', 'Editar', 'Alterar itens, valores, fotos e condições', `LP.actions.editJob('${e(job.id)}')`)}
      ${item('printer', 'Imprimir', 'Abrir a janela de impressão do documento', `LP.actions.printJob('${e(job.id)}')`)}
      ${item('share', 'Compartilhar PDF', 'Enviar o PDF pelo WhatsApp ou salvar', `LP.actions.jobPDF('${e(job.id)}','share')`)}
      ${item('file', 'Baixar PDF', 'Salvar uma cópia em PDF no aparelho', `LP.actions.jobPDF('${e(job.id)}','download')`)}
      ${item('copy', 'Copiar resumo', 'Texto simples com os dados principais', `LP.actions.copyJobSummary('${e(job.id)}')`)}
      ${job.status === 'orcamento' || job.status === 'enviado' || job.status === 'recusado' ? '' : item('message', 'Enviar pós-venda', 'Mensagem de acompanhamento pós-entrega', `LP.actions.sendFollowUp('${e(job.id)}')`)}
      ${item('layers', 'Alterar status', 'Mover no funil: aprovação, produção, pronto, entregue', `LP.actions.statusSheet('${e(job.id)}')`)}
      ${item('copy', 'Duplicar', 'Criar um novo orçamento com os mesmos itens', `LP.actions.duplicateJob('${e(job.id)}')`)}
      ${item('trash', 'Excluir', 'Remover definitivamente este registro', `LP.actions.deleteJob('${e(job.id)}')`, 'danger')}
    </div>`;
    LP.ui.sheet({ title: `${C.jobDocShort(job)} nº ${job.number}`, subtitle: C.statusMeta(job.status).long, body });
  };

  /* ============================================================
   *  BUSCA GLOBAL — abrir resultado
   * ============================================================ */
  A.searchOpen = function (kind, id) {
    closeSheet();
    if (kind === 'job') LP.app.go('#/orcamento/' + id);
    else if (kind === 'client') A.clientDetail(id);
    else if (kind === 'vehicle') A.vehicleDetail(id);
    else if (kind === 'product') A.productForm(id);
    else if (kind === 'service' && A.serviceForm) A.serviceForm(id);
  };
})();
