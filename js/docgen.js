/* LS — documentos (PDF/impressão), WhatsApp, link de aprovação e QR Code */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;

  function accentInk(hex) {
    const h = String(hex || '#f2c230').replace('#', '');
    if (h.length !== 6) return '#1a1405';
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1a1405' : '#ffffff';
  }

  function companyLines(state) {
    const c = state.settings.company || {};
    const lines = [];
    if (c.doc) lines.push(e(c.doc));
    if (c.address) lines.push(e(c.address) + (c.city ? ' · ' + e(c.city) : ''));
    else if (c.city) lines.push(e(c.city));
    const contact = [];
    if (c.phone && c.whatsapp && c.whatsapp !== c.phone) {
      contact.push('Tel: ' + e(c.phone));
      contact.push('WhatsApp: ' + e(c.whatsapp));
    } else if (c.phone || c.whatsapp) {
      contact.push('Tel/WhatsApp: ' + e(c.phone || c.whatsapp));
    }
    if (c.email) contact.push(e(c.email));
    if (c.instagram) contact.push(e(c.instagram));
    if (contact.length) lines.push(contact.join(' · '));
    return lines;
  }

  function logoBox(state) {
    const c = state.settings.company || {};
    if (c.logo) return `<img class="doc-logo-img" src="${c.logo}" alt="Logotipo">`;
    const name = (c.name || 'Minha Oficina').trim();
    const ini = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return `<div class="doc-logo-mono">${e(ini)}</div>`;
  }

  function svgToPng(svgString) {
    return new Promise((resolve) => {
      try {
        const sized = svgString
          .replace('<svg ', '<svg width="720" height="1120" ')
          .replace('width:100%;height:auto;', 'width:720px;height:1120px;');
        const img = new Image();
        img.onload = () => {
          try {
            const c = document.createElement('canvas');
            c.width = 720; c.height = 1120;
            const x = c.getContext('2d');
            x.drawImage(img, 0, 0, 720, 1120);
            resolve(c.toDataURL('image/png'));
          } catch (err) { resolve(''); }
        };
        img.onerror = () => resolve('');
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
      } catch (err) { resolve(''); }
    });
  }

  function billedItems(job) {
    return (job.items || []).filter((it) => U.num(it.price) > 0.004);
  }

  async function jobHTML(state, job) {
    const q = state.settings.quote || {};
    const accent = q.pdfColor || '#f2c230';
    const ink = accentInk(accent);
    const template = q.pdfTemplate === 'classico' ? 'classic' : 'modern';
    const client = LP.calc.clientOf(state, job.clientId);
    const vehicle = LP.calc.vehicleOf(state, job.vehicleId);
    const isMotorcycle = vehicle.type === 'motorcycle';
    const tech = LP.calc.techOf(state, job.technicianId);
    const tot = LP.calc.jobTotals(job);
    const groups = LP.calc.itemGroups(job);
    const docKind = LP.calc.jobDocTitle(job);
    const fone = LP.calc.companyPhone(state);
    const validity = U.addDays(job.createdDate || U.todayISO(), U.num(job.validityDays || q.validityDays || 7));
    const docNumber = String(job.number);

    // O diagrama de peças é exclusivo de carros. Motos usam serviços em lista.
    let diagramTag = '';
    if (!isMotorcycle) {
      try {
        const marks = LP.calc.panelMarks(job);
        const svg = LP.diagram.svg({ marks, dark: false, showLabels: true });
        const png = await svgToPng(svg);
        if (png) diagramTag = `<img class="doc-diagram-img" src="${png}" alt="Diagrama do veículo com as peças indicadas">`;
      } catch (err) { /* sem diagrama */ }
    }

    const head = `
      <header class="doc-head">
        <div class="doc-brand">
          ${logoBox(state)}
          <div class="doc-brand-txt">
            <div class="doc-company">${e(LP.calc.companyName(state))}</div>
            <div class="doc-tagline">${e(LP.calc.companyTagline(state))}</div>
            ${companyLines(state).map((l) => `<div class="doc-cline">${l}</div>`).join('')}
          </div>
        </div>
        <div class="doc-title-box">
          <div class="doc-kind">${e(docKind)}</div>
          <div class="doc-num">Nº ${e(docNumber)}</div>
          <div class="doc-date">Emitido em ${U.fmtDate(job.createdDate)}</div>
          ${['orcamento', 'enviado'].includes(job.status) ? `<div class="doc-valid">Válido até ${U.fmtDate(validity)}</div>` : ''}
        </div>
      </header>`;

    const info = `
      <section class="doc-info">
        <div class="doc-box">
          <div class="doc-box-title">Cliente</div>
          <div class="doc-name">${e(client.name || '—')}</div>
          <div class="doc-line"><span>Telefone</span><b>${e(client.phone || '—')}</b></div>
          ${client.doc ? `<div class="doc-line"><span>CPF/CNPJ</span><b>${e(client.doc)}</b></div>` : ''}
          ${client.email ? `<div class="doc-line"><span>E-mail</span><b>${e(client.email)}</b></div>` : ''}
          ${client.address ? `<div class="doc-line"><span>Endereço</span><b>${e(client.address)}${client.city ? ' — ' + e(client.city) : ''}</b></div>` : ''}
        </div>
        <div class="doc-box">
          <div class="doc-box-title">Veículo</div>
          <div class="doc-name">${vehicle.type === 'motorcycle' ? 'Moto · ' : ''}${e(vehicle.brand ? vehicle.brand + ' ' : '')}${e(vehicle.model || '—')}${vehicle.year ? ' · ' + e(vehicle.year) : ''}</div>
          <div class="doc-line"><span>Tipo</span><b>${vehicle.type === 'motorcycle' ? 'Motocicleta' : 'Carro'}</b></div>
          <div class="doc-line"><span>Placa</span><b class="doc-plate">${e(U.fmtPlate(vehicle.plate) || '—')}</b></div>
          <div class="doc-line"><span>Cor</span><b>${e(vehicle.color || '—')}</b></div>
          ${vehicle.type === 'motorcycle' ? '' : `<div class="doc-line"><span>KM</span><b>${e(job.kmIn || vehicle.km || '—')}</b></div>`}
          ${tech ? `<div class="doc-line"><span>Responsável</span><b>${e(tech.name)}</b></div>` : ''}
        </div>
      </section>`;

    const problem = (job.complaint || job.diagnosis) ? `
      <section class="doc-sec">
        <div class="doc-sec-title">Relato e diagnóstico</div>
        ${job.complaint ? `<div class="doc-text"><b>Relato do cliente:</b> ${e(job.complaint)}</div>` : ''}
        ${job.diagnosis ? `<div class="doc-text"><b>Diagnóstico técnico:</b> ${e(job.diagnosis)}</div>` : ''}
      </section>` : '';

    // itens cobrados
    let itemsHtml = '';
    const pRows = [];
    if (!isMotorcycle) groups.panels.forEach((pg) => {
      const its = pg.items.filter((it) => U.num(it.price) > 0.004);
      if (!its.length) return;
      pRows.push(`<div class="doc-item">
        <div class="doc-item-name"><b>${e(pg.panel.name)}</b></div>
        <div class="doc-item-vals">${its.map((it) => `<div><span>${e(it.name)}${U.num(it.qty || 1) > 1 ? ' ×' + U.n0(it.qty) : ''}</span><em>${U.BRL(LP.calc.itemTotal(it))}</em></div>`).join('')}</div>
      </div>`);
    });
    if (pRows.length) {
      itemsHtml += `<div class="doc-group"><div class="doc-group-title">Peças e serviços no veículo</div>${pRows.join('')}</div>`;
    }
    const simpleGroup = (title, arr) => {
      const its = (arr || []).filter((it) => U.num(it.price) > 0.004);
      if (!its.length) return '';
      return `<div class="doc-group"><div class="doc-group-title">${e(title)}</div>${its.map((it) => `<div class="doc-item"><div class="doc-item-name">${e(it.name)}${U.num(it.qty || 1) > 1 ? ' <small>×' + U.n0(it.qty) + (it.unit ? ' ' + e(it.unit) : '') + '</small>' : ''}</div><div class="doc-item-vals"><div><em>${U.BRL(LP.calc.itemTotal(it))}</em></div></div></div>`).join('')}</div>`;
    };
    itemsHtml += simpleGroup('Outros serviços', groups.services);
    itemsHtml += simpleGroup('Peças e materiais', groups.parts);
    itemsHtml += simpleGroup('Insumos e produtos', groups.products);
    itemsHtml += simpleGroup('Custos e serviços de terceiros', groups.fees);
    if (!itemsHtml) itemsHtml = '<div class="doc-empty">Nenhum item cobrado informado.</div>';

    const steps = (job.steps || []).length ? `
      <section class="doc-sec doc-steps">
        <div class="doc-sec-title">Etapas do serviço</div>
        <div class="doc-steps-list">${job.steps.map((st, i) => `<span class="doc-step"><i>${i + 1}</i>${e(st.label)}</span>`).join('')}</div>
      </section>` : '';

    const notes = job.notes ? `<section class="doc-sec"><div class="doc-sec-title">Observações</div><div class="doc-text">${e(job.notes).replace(/\n/g, '<br>')}</div></section>` : '';

    const totals = `
      <section class="doc-totals-wrap">
        <div class="doc-conditions">
          <div class="doc-sec-title">Condições</div>
          ${job.payTerms ? `<div class="doc-text"><b>Pagamento:</b> ${e(job.payTerms)}</div>` : ''}
          ${job.paymentMethod ? `<div class="doc-text"><b>Forma prevista:</b> ${e(job.paymentMethod)}</div>` : ''}
          ${['orcamento', 'enviado'].includes(job.status) ? `<div class="doc-text"><b>Validade do orçamento:</b> ${U.fmtDate(validity)} (${U.n0(job.validityDays || q.validityDays || 7)} dias)</div>` : ''}
          <div class="doc-text"><b>Garantia do serviço:</b> ${U.n0(job.warrantyDays != null ? job.warrantyDays : q.warrantyDays)} dias</div>
          ${job.approval && job.approval.approvedAt ? `<div class="doc-approved">Aprovado por ${e(job.approval.approverName || client.name)} em ${U.fmtStamp(job.approval.approvedAt)}${job.approval.code ? ' · Código ' + e(job.approval.code) : ''}</div>` : ''}
        </div>
        <div class="doc-totals">
          <div class="doc-trow"><span>Subtotal</span><b>${U.BRL(tot.subtotal)}</b></div>
          ${tot.discount > 0 ? `<div class="doc-trow doc-disc"><span>Desconto</span><b>− ${U.BRL(tot.discount)}</b></div>` : ''}
          <div class="doc-trow doc-total"><span>Total</span><b>${U.BRL(tot.total)}</b></div>
          ${tot.paid > 0 ? `<div class="doc-trow"><span>Pago</span><b>${U.BRL(tot.paid)}</b></div><div class="doc-trow doc-balance"><span>Saldo em aberto</span><b>${U.BRL(tot.balance)}</b></div>` : ''}
        </div>
      </section>`;

    if (tot.paid > 0 && (job.payments || []).length) {
      // nada extra: o resumo financeiro já consta acima
    }

    const signature = `
      <section class="doc-sign">
        <div class="doc-sign-line">${job.approval && job.approval.signature ? `<img src="${job.approval.signature}" alt="Assinatura do cliente" style="max-height:54px;display:block;margin:0 auto 2px">` : ''}<span>${e(client.name || 'Cliente')}</span><small>Assinatura / aprovação do cliente</small></div>
        <div class="doc-sign-line"><span>${e(LP.calc.companyName(state))}</span><small>Responsável técnico${fone ? ' · ' + e(fone) : ''}</small></div>
      </section>`;

    const footer = `<footer class="doc-foot">
      <span>${e((q.footer || 'Obrigado pela preferência!').trim())}</span>
      <span class="doc-credit">Gerado por ${e(LP.calc.companyName(state))} · ${U.fmtDateTime(new Date().toISOString())}</span>
    </footer>`;

    // fotos (até 2 antes + 2 depois)
    const b = (job.photos && job.photos.before) || [];
    const a = (job.photos && job.photos.after) || [];
    const pBefore = b.slice(0, 2), pAfter = a.slice(0, 2);
    const photos = (pBefore.length || pAfter.length) ? `
      <section class="doc-photos">
        <div class="doc-sec-title">Registro fotográfico</div>
        <div class="doc-photo-grid">
          ${pBefore.map((src, i) => `<figure><img src="${src}" alt="Foto antes ${i + 1}"><figcaption>Antes ${i + 1}</figcaption></figure>`).join('')}
          ${pAfter.map((src, i) => `<figure><img src="${src}" alt="Foto depois ${i + 1}"><figcaption>Depois ${i + 1}</figcaption></figure>`).join('')}
        </div>
      </section>` : '';

    return `<div class="lp-doc ${template}" style="--acc:${e(accent)};--acc-ink:${ink}">
      ${head}
      ${info}
      ${problem}
      <section class="doc-main${isMotorcycle ? ' doc-main-moto' : ''}">
        ${isMotorcycle ? '' : `<div class="doc-diagram">
          <div class="doc-sec-title">Peças indicadas</div>
          ${diagramTag || '<div class="doc-empty">Diagrama indisponível</div>'}
        </div>`}
        <div class="doc-items">
          <div class="doc-sec-title">${isMotorcycle ? 'Serviços da motocicleta e valores' : 'Serviços e valores'}</div>
          ${itemsHtml}
        </div>
      </section>
      ${steps}
      ${notes}
      ${totals}
      ${signature}
      ${photos}
      ${footer}
    </div>`;
  }

  function prepareRoot(html) {
    const root = document.getElementById('print-root');
    if (!root) return null;
    root.innerHTML = html;
    return root;
  }

  async function printJob(state, job) {
    const html = await jobHTML(state, job);
    const root = prepareRoot(html);
    if (!root) return false;
    document.body.classList.add('printing');
    const cleanup = () => {
      document.body.classList.remove('printing');
      setTimeout(() => { if (!document.body.classList.contains('printing')) root.innerHTML = ''; }, 300);
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    await new Promise((r) => setTimeout(r, 120));
    window.print();
    setTimeout(() => { if (document.body.classList.contains('printing')) cleanup(); }, 60000);
    return true;
  }

  async function printPaymentReceipt(state, job, payment) {
    const company = state.settings.company || {};
    const compName = LP.calc.companyName(state);
    const compTagline = LP.calc.companyTagline(state);
    const client = LP.calc.clientOf(state, job.clientId) || {};
    const vehicle = LP.calc.vehicleOf(state, job.vehicleId) || {};
    const totals = LP.calc.jobTotals(job);
    const receiptNo = payment.receiptNumber || `REC-${job.number}-${String(payment.id || '').slice(-5).toUpperCase()}`;
    const vehicleName = `${vehicle.type === 'motorcycle' ? 'Moto · ' : ''}${[vehicle.brand, vehicle.model].filter(Boolean).join(' ') || 'Não informado'}`;
    const contact = [];
    if (company.doc) contact.push(e(company.doc));
    if (company.phone && company.whatsapp && company.whatsapp !== company.phone) {
      contact.push('Tel: ' + e(company.phone));
      contact.push('WhatsApp: ' + e(company.whatsapp));
    } else if (company.phone || company.whatsapp) {
      contact.push('Tel/WhatsApp: ' + e(company.phone || company.whatsapp));
    }
    if (company.email) contact.push(e(company.email));
    const address = [company.address, company.city].filter(Boolean).map(e).join(' · ');
    const html = `
      <div class="lp-receipt">
        <div class="rc-head">
          <div class="rc-brand">
            ${logoBox(state)}
            <div class="rc-brand-txt">
              <b>${e(compName)}</b>
              <span class="rc-tagline">${e(compTagline)}</span>
              ${(contact.length || address) ? `<small>${contact.join(' · ')}${contact.length && address ? '<br>' : ''}${address}</small>` : ''}
            </div>
          </div>
          <span>${e(receiptNo)}</span>
        </div>
        <h1>Recibo de pagamento</h1>
        <p class="rc-decl">Recebemos de <b>${e(client.name || 'Cliente não informado')}</b> a importância de <b>${U.BRL(payment.amount)}</b>, referente ao pagamento da ${e(LP.calc.jobDocShort(job))} nº <b>${e(job.number)}</b>, relacionada aos serviços realizados ou contratados para o veículo abaixo identificado.</p>
        <div class="rc-grid">
          <div><small>Cliente</small><b>${e(client.name || '—')}</b></div>
          <div><small>CPF/CNPJ</small><b>${e(client.doc || 'Não informado')}</b></div>
          <div><small>Veículo</small><b>${e(vehicleName)}</b></div>
          <div><small>Placa</small><b>${e(U.fmtPlate(vehicle.plate) || '—')}</b></div>
          <div><small>Valor recebido</small><b>${U.BRL(payment.amount)}</b></div>
          <div><small>Data do recebimento</small><b>${U.fmtDate(payment.date)}</b></div>
          <div><small>Forma de pagamento</small><b>${e(payment.method || 'Não informada')}</b></div>
          <div><small>Observação</small><b>${e(payment.note || '—')}</b></div>
          <div><small>Total da ${e(LP.calc.jobDocShort(job))}</small><b>${U.BRL(totals.total)}</b></div>
          <div><small>Saldo atual</small><b>${U.BRL(totals.balance)}</b></div>
        </div>
        ${['pronto','entregue'].includes(job.status) ? `<div class="rc-checklist"><h2>Checklist de entrega</h2><ul>${['Luzes verificadas','Vidros e travas verificados','Níveis de água e óleo conferidos','Painel sem luzes de alerta','Pertences do cliente conferidos'].map((label,i)=>`<li>${job.deliveryChecklist && job.deliveryChecklist[i] ? '☑' : '☐'} ${e(label)}</li>`).join('')}</ul></div>` : ''}
        <p class="rc-terms">Este recibo comprova exclusivamente o recebimento do valor indicado acima. Guarde-o para conferência.</p>
        <div class="rc-sign">
          <div><span>${e(client.name || 'Cliente')}</span><small>Pagador</small></div>
          <div><span>${e(compName)}</span><small>Recebedor</small></div>
        </div>
        <p class="rc-credit">Documento emitido por ${e(compName)} · ${e(U.fmtDate(U.todayISO()))}</p>
      </div>`;
    const root = prepareRoot(html);
    if (!root) return false;
    document.body.classList.add('printing');
    const cleanup = () => {
      document.body.classList.remove('printing');
      setTimeout(() => { if (!document.body.classList.contains('printing')) root.innerHTML = ''; }, 300);
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    await new Promise((resolve) => setTimeout(resolve, 120));
    window.print();
    setTimeout(() => { if (document.body.classList.contains('printing')) cleanup(); }, 60000);
    return true;
  }

  async function jobPDF(state, job, opts = {}) {
    if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
      return printJob(state, job);
    }
    const html = await jobHTML(state, job);
    const holder = document.createElement('div');
    holder.id = 'pdf-holder';
    holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#ffffff;z-index:-1;';
    holder.innerHTML = html;
    document.body.appendChild(holder);
    try {
      if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* ignora */ } }
      const imgs = [...holder.querySelectorAll('img')];
      await Promise.all(imgs.map((im) => new Promise((res) => {
        if (im.complete && im.naturalWidth) return res();
        im.onload = () => res(); im.onerror = () => res();
      })));
      const target = holder.querySelector('.lp-doc');
      const canvas = await window.html2canvas(target, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 794 });
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pageW = 210, pageH = 297;
      const sliceH = Math.floor(canvas.width * (pageH / pageW));
      const pages = Math.max(1, Math.ceil(canvas.height / sliceH));
      for (let p = 0; p < pages; p++) {
        const sy = p * sliceH;
        const sh = Math.min(sliceH, canvas.height - sy);
        if (sh <= 0) break;
        const tmp = document.createElement('canvas');
        tmp.width = canvas.width; tmp.height = sh;
        const ctx = tmp.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, tmp.width, tmp.height);
        ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
        const img = tmp.toDataURL('image/jpeg', 0.9);
        if (p > 0) pdf.addPage();
        pdf.addImage(img, 'JPEG', 0, 0, pageW, sh * (pageW / canvas.width));
      }
      const filename = `${LP.calc.jobDocTitle(job).toLowerCase().replace(/\s+/g, '-')}-${job.number}.pdf`;
      if (opts.share && navigator.canShare) {
        try {
          const blob = pdf.output('blob');
          const file = new File([blob], filename, { type: 'application/pdf' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `${LP.calc.jobDocTitle(job)} ${job.number}` });
            return { shared: true, filename };
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return { shared: false, aborted: true, filename };
        }
      }
      pdf.save(filename);
      return { saved: true, filename };
    } finally {
      holder.remove();
    }
  }

  /* ---------- Mensagens de WhatsApp ---------- */
  function first(name) {
    return String(name || '').trim().split(/\s+/)[0] || '';
  }
  function messageFor(state, job, kind) {
    const c = LP.calc.clientOf(state, job.clientId);
    const v = LP.calc.vehicleOf(state, job.vehicleId);
    const t = LP.calc.jobTotals(job);
    const comp = LP.calc.companyName(state);
    const fone = LP.calc.companyPhone(state);
    const sig = `— ${comp}${fone ? ' · ' + fone : ''}`;
    const car = `${v.model || 'veículo'}${v.plate ? ' (' + U.fmtPlate(v.plate) + ')' : ''}`;
    const nome = first(c.name);
    const n = job.number;
    switch (kind) {
      case 'approval': {
        const link = approvalLink(state, job);
        return `Olá, ${nome}! O orçamento nº ${n} do seu ${car} ficou em ${U.BRL(t.total)}. Veja os detalhes e aprove por aqui: ${link}\n\nQualquer dúvida, é só responder. ${sig}`;
      }
      case 'quote':
        return `Olá, ${nome}! Segue o orçamento nº ${n} do seu ${car}: ${U.BRL(t.total)}. Válido até ${U.fmtDate(U.addDays(job.createdDate || U.todayISO(), U.num(job.validityDays || 7)))}. Qualquer dúvida, estamos à disposição. ${sig}`;
      case 'ready': {
        const bal = t.balance > 0.009 ? ` Saldo para retirada: ${U.BRL(t.balance)}.` : ' Pagamento já quitado.';
        return `Boa notícia, ${nome}! O serviço do seu ${car} está pronto. Total: ${U.BRL(t.total)}.${bal} Pode vir buscar. ${sig}`;
      }
      case 'payment':
        return `Olá, ${nome}! Passando para lembrar do saldo de ${U.BRL(t.balance)} referente ao serviço nº ${n} do seu ${car}. Quando puder, é só me chamar. ${sig}`;
      case 'followup':
        return `Olá, ${nome}! Aqui é da ${comp}. Como ficou o seu ${v.model || 'veículo'} depois do serviço? Se notar qualquer detalhe, pode falar com a gente — a garantia é de ${U.n0(job.warrantyDays != null ? job.warrantyDays : state.settings.quote.warrantyDays)} dias. Obrigado pela confiança!${fone ? ' ' + sig : ''}`;
      case 'delivered':
        return `Olá, ${nome}! Obrigado pela confiança na ${comp}. O serviço do seu ${car} foi entregue e tem garantia de ${U.n0(job.warrantyDays != null ? job.warrantyDays : state.settings.quote.warrantyDays)} dias. Qualquer coisa, é só chamar!${fone ? ' ' + sig : ''}`;
      case 'started':
        return `Olá, ${nome}! Seu ${car} já está em atendimento na ${comp}. Avisamos você a cada etapa importante.${fone ? ' ' + sig : ''}`;
      case 'waitingPart':
        return `Olá, ${nome}! Estamos aguardando uma peça para seguir com o serviço do seu ${car}. Assim que chegar, damos continuidade e avisamos você. ${sig}`;
      default:
        return `Olá, ${nome}! Atualização sobre o serviço nº ${n} do seu ${car}: ${LP.calc.statusMeta(job.status).long}. Qualquer dúvida, fale com a gente. ${sig}`;
    }
  }

  /* ---------- Link de aprovação (offline, dados compactados no próprio link) ---------- */
  function approvalPayload(state, job) {
    const c = LP.calc.clientOf(state, job.clientId);
    const v = LP.calc.vehicleOf(state, job.vehicleId);
    const comp = state.settings.company || {};
    const q = state.settings.quote || {};
    const tot = LP.calc.jobTotals(job);
    const groups = LP.calc.itemGroups(job);
    const its = [];
    groups.panels.forEach((pg) => pg.items.forEach((it) => { if (U.num(it.price) > 0.004) its.push([pg.panel.name + ' — ' + it.name, U.num(it.qty || 1), U.num(it.price)]); }));
    groups.services.forEach((it) => { if (U.num(it.price) > 0.004) its.push([it.name, U.num(it.qty || 1), U.num(it.price)]); });
    groups.parts.forEach((it) => { if (U.num(it.price) > 0.004) its.push([it.name, U.num(it.qty || 1), U.num(it.price)]); });
    groups.products.forEach((it) => { if (U.num(it.price) > 0.004) its.push([it.name, U.num(it.qty || 1), U.num(it.price)]); });
    groups.fees.forEach((it) => { if (U.num(it.price) > 0.004) its.push([it.name, U.num(it.qty || 1), U.num(it.price)]); });
    return {
      v: 1, id: job.id, n: job.number,
      cn: LP.calc.companyName(state), ct: String(comp.tagline || '').slice(0, 80), cp: comp.whatsapp || comp.phone || '', ci: comp.instagram || '',
      co: q.pdfColor || '#f2c230', tpl: q.pdfTemplate === 'classico' ? 'c' : 'm',
      cl: c.name || '', vh: `${v.brand ? v.brand + ' ' : ''}${v.model || ''} ${v.color || ''}`.trim(), pl: U.fmtPlate(v.plate || ''),
      cd: job.createdDate || U.todayISO(), vl: U.num(job.validityDays || q.validityDays || 7), wd: U.num(job.warrantyDays != null ? job.warrantyDays : q.warrantyDays || 90),
      it: its.slice(0, 60), sub: tot.subtotal, d: tot.discount, t: tot.total,
      nt: (job.notes || '').slice(0, 500), pt: (job.payTerms || '').slice(0, 300), pm: job.paymentMethod || '',
      st: (job.steps || []).map((s) => s.label).slice(0, 20), ft: (q.footer || '').slice(0, 200)
    };
  }

  function compress(obj) {
    const json = JSON.stringify(obj);
    if (window.LZString && LZString.compressToEncodedURIComponent) return LZString.compressToEncodedURIComponent(json);
    return encodeURIComponent(json);
  }
  function decompress(str) {
    if (window.LZString && LZString.decompressFromEncodedURIComponent) {
      const out = LZString.decompressFromEncodedURIComponent(str);
      if (out) return JSON.parse(out);
    }
    return JSON.parse(decodeURIComponent(str));
  }

  function approvalLink(state, job) {
    const p = approvalPayload(state, job);
    const code = compress(p);
    const base = (location.origin && location.origin !== 'null' ? location.origin + location.pathname : location.href.split('#')[0]);
    return `${base}#/aprovar?p=${code}`;
  }
  function baseUrlWarning() {
    return location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  }
  function decodeApprovalParam(param) {
    try { return decompress(param); } catch (e) { return null; }
  }

  function makeApprovalCode(payload, name, ok = true) {
    const obj = { v: 1, id: payload.id, n: payload.n, nm: String(name || '').trim(), at: U.localStamp(), ok: !!ok, t: U.num(payload.t) };
    obj.h = U.hashCode(JSON.stringify(obj)).slice(0, 8);
    return 'LP1-' + compress(obj);
  }
  function parseApprovalCode(code) {
    try {
      const s = String(code || '').trim().replace(/\s+/g, '');
      if (!s.startsWith('LP1-')) return null;
      const obj = decompress(s.slice(4));
      if (!obj || !obj.n || !obj.nm || !obj.at) return null;
      const h = obj.h;
      const copy = Object.assign({}, obj); delete copy.h;
      if (h && U.hashCode(JSON.stringify(copy)).slice(0, 8) !== h) return null;
      return obj;
    } catch (e) { return null; }
  }

  /* ---------- QR Code ---------- */
  function renderQR(el, text, size = 200) {
    if (!el) return false;
    try {
      if (!window.qrcode) { el.innerHTML = '<span class="mut">QR indisponível offline</span>'; return false; }
      const qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      el.innerHTML = qr.createSvgTag({ cellSize: 3, margin: 4, scalable: true });
      const svg = el.querySelector('svg');
      if (svg) {
        svg.removeAttribute('width'); svg.removeAttribute('height');
        svg.setAttribute('style', `display:block;width:${size}px;height:${size}px;max-width:100%;height:auto;border-radius:10px;background:#fff`);
        svg.setAttribute('shape-rendering', 'crispEdges');
      }
      return true;
    } catch (err) {
      el.innerHTML = '<span class="mut">Link muito longo para QR. Use copiar link.</span>';
      return false;
    }
  }

  /* ---------- Compartilhar texto/arquivo ---------- */
  async function shareText(text, title) {
    const fallback = (LP.store && LP.store.state) ? LP.calc.companyName(LP.store.state) : 'Oficina';
    try {
      if (navigator.share) { await navigator.share({ title: title || fallback, text }); return 'shared'; }
    } catch (err) { if (err && err.name === 'AbortError') return 'aborted'; }
    const ok = await U.copy(text);
    return ok ? 'copied' : 'failed';
  }

  LP.doc = {
    jobHTML, printJob, printPaymentReceipt, jobPDF, messageFor, approvalPayload, approvalLink, baseUrlWarning,
    decodeApprovalParam, makeApprovalCode, parseApprovalCode, renderQR, shareText, accentInk, compress, decompress
  };
})();
