/* LS — ações da página pública de aprovação do orçamento */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const A = LP.actions = LP.actions || {};

  const toast = (m, t, ms) => LP.ui.toast(m, t || 'info', ms);
  const byId = (id) => document.getElementById(id);
  const val = (id) => { const el = byId(id); return el ? el.value : ''; };
  const cur = () => LP.app.approval || {};

  function rerender(focusId) {
    if (LP.app && LP.app.refresh) LP.app.refresh({ keepScroll: false });
    if (focusId) setTimeout(() => { const el = byId(focusId); if (el) el.focus(); }, 60);
  }

  A.apprStart = function () {
    const apr = cur();
    if (!apr.payload) return;
    apr.step = 'confirm';
    rerender('apr-name');
  };

  A.apprBack = function () {
    const apr = cur();
    if (!apr.payload) return;
    apr.step = 'view';
    rerender();
  };

  A.apprAdjustOpen = function () {
    const apr = cur();
    if (!apr.payload) return;
    apr.step = 'adjust';
    rerender('apr-adjust');
  };

  A.apprConfirm = function () {
    const apr = cur();
    const p = apr.payload;
    if (!p) return;
    const name = String(val('apr-name') || '').trim();
    if (name.length < 2) {
      toast('Digite seu nome completo para aprovar o orçamento.', 'error', 3200);
      const el = byId('apr-name'); if (el) el.focus();
      return;
    }
    const okBox = byId('apr-ok');
    if (!okBox || !okBox.checked) {
      toast('Marque a caixa confirmando que leu e concorda com o orçamento.', 'warn', 3600);
      if (okBox) okBox.focus();
      return;
    }
    try {
      const code = LP.doc.makeApprovalCode(p, name, true);
      const result = { name, at: U.localStamp(), code };
      apr.result = result;
      apr.step = 'done';
      try { sessionStorage.setItem(LP.views.approvalKey(p), JSON.stringify(result)); } catch (err) { /* ignora */ }
      rerender();
      window.scrollTo(0, 0);
      toast('Orçamento aprovado! Envie o código para a oficina.', 'ok', 4200);
    } catch (err) {
      console.error(err);
      toast('Não foi possível gerar o código de aprovação.', 'error', 4200);
    }
  };

  A.apprCopyCode = async function () {
    const apr = cur();
    if (!apr.result || !apr.result.code) return;
    const ok = await U.copy(apr.result.code);
    toast(ok ? 'Código de aprovação copiado! Envie para a oficina.' : 'Não foi possível copiar. Selecione o código na tela e copie manualmente.', ok ? 'ok' : 'error', 3800);
  };

  A.apprSendAdjust = async function () {
    const apr = cur();
    const p = apr.payload;
    if (!p) return;
    const txt = String(val('apr-adjust') || '').trim();
    if (txt.length < 2) {
      toast('Descreva o que você gostaria de ajustar neste orçamento.', 'error', 3400);
      const el = byId('apr-adjust'); if (el) el.focus();
      return;
    }
    const msg = `Olá! Sou ${p.cl || 'cliente'} e gostaria de pedir um ajuste no orçamento nº ${p.n} (${U.BRL(p.t)}): ${txt}`;
    const openWa = () => {
      try { window.open(U.waLink(p.cp, msg), '_blank', 'noopener'); return true; } catch (err) { return false; }
    };
    if (U.digits(p.cp) && openWa()) {
      apr.step = 'view';
      rerender();
      toast('Mensagem pronta no WhatsApp. Toque em enviar para a oficina.', 'ok', 4200);
    } else {
      const ok = await U.copy(msg);
      apr.step = 'view';
      rerender();
      toast(ok ? 'A oficina não tem WhatsApp cadastrado. O texto do pedido de ajuste foi copiado — envie por onde preferir.' : 'Não foi possível abrir o WhatsApp nem copiar o texto. Fale com a oficina diretamente.', ok ? 'ok' : 'warn', 5000);
    }
  };

  A.apprPrint = function () {
    const apr = cur();
    const p = apr.payload;
    const r = apr.result;
    if (!p || !r) return;
    const root = document.getElementById('print-root');
    if (!root) { try { window.print(); } catch (err) { /* ignora */ } return; }
    const validUntil = U.fmtDate(U.addDays(p.cd || U.todayISO(), U.num(p.vl || 7)));
    root.innerHTML = `
      <div class="lp-receipt">
        <div class="rc-head">
          <div class="rc-brand">
            <div class="rc-brand-txt">
              <b>${e(p.cn || 'Minha Oficina')}</b>
              ${p.ct ? `<span class="rc-tagline">${e(p.ct)}</span>` : ''}
              <small>Comprovante de aprovação de orçamento${p.ci ? ' · ' + e(p.ci) : ''}</small>
            </div>
          </div>
          <span>Orçamento nº ${e(p.n)}</span>
        </div>
        <h1>Orçamento aprovado pelo cliente</h1>
        <p class="rc-decl">Declaro que li e concordo com os itens, valores, prazo e condições do orçamento nº <b>${e(p.n)}</b>, no valor total de <b>${U.BRL(p.t)}</b>, apresentado por <b>${e(p.cn || 'Oficina')}</b>.</p>
        <div class="rc-grid">
          <div><small>Cliente</small><b>${e(p.cl || '—')}</b></div>
          <div><small>Veículo</small><b>${e(p.vh || '—')}${p.pl ? ' · ' + e(p.pl) : ''}</b></div>
          <div><small>Aprovado por</small><b>${e(r.name)}</b></div>
          <div><small>Data e hora da aprovação</small><b>${e(U.fmtStamp(r.at))}</b></div>
          <div><small>Emitido em</small><b>${U.fmtDate(p.cd || U.todayISO())}</b></div>
          <div><small>Validade</small><b>${validUntil} · Garantia ${U.n0(p.wd || 90)} dias</b></div>
        </div>
        <div class="rc-code">
          <small>Código de aprovação — informe este código para a oficina</small>
          <code>${e(r.code)}</code>
        </div>
        ${p.pt ? `<div class="rc-terms"><b>Condições de pagamento:</b> ${e(p.pt)}</div>` : ''}
        <div class="rc-sign">
          <div><span>${e(r.name)}</span><small>Assinatura do cliente</small></div>
          <div><span>${e(p.cn || 'Oficina')}</span><small>Responsável pela oficina</small></div>
        </div>
        ${p.ft ? `<p class="rc-ft">${e(p.ft)}</p>` : ''}
        <p class="rc-credit">Gerado por ${e(p.cn || 'Minha Oficina')} · aprovação registrada em ${e(U.fmtStamp(r.at))}</p>
      </div>`;
    document.body.classList.add('printing');
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('printing');
      setTimeout(() => { if (!document.body.classList.contains('printing')) root.innerHTML = ''; }, 300);
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => {
      try { window.print(); } catch (err) { cleanup(); }
      setTimeout(() => { if (document.body.classList.contains('printing')) cleanup(); }, 15000);
    }, 120);
  };
})();
