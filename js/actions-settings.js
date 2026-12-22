/* LS — ações de configurações, equipe, backup, tema e PIN */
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
   *  EMPRESA
   * ============================================================ */
  A.saveCompany = function () {
    const s = state();
    const name = String(val('set-co-name') || '').trim();
    if (name.length < 2) { toast('Informe o nome da oficina.', 'error'); const el = byId('set-co-name'); if (el) el.focus(); return; }
    const c = s.settings.company = s.settings.company || {};
    Object.assign(c, {
      name,
      tagline: String(val('set-co-tagline') || '').trim().slice(0, 80),
      doc: String(val('set-co-doc') || '').trim(),
      phone: String(val('set-co-phone') || '').trim(),
      whatsapp: String(val('set-co-whatsapp') || '').trim(),
      email: String(val('set-co-email') || '').trim(),
      instagram: String(val('set-co-instagram') || '').trim(),
      address: String(val('set-co-address') || '').trim(),
      city: String(val('set-co-city') || '').trim()
    });
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Perfil da empresa salvo. Já aparece no topo do app, no PDF, no recibo e nas mensagens.', 'ok', 3200);
  };

  /* ============================================================
   *  LS WEB — CONSTRUTOR DE SITE PÚBLICO
   * ============================================================ */
  A.savePublicSite = function () {
    const s = state();
    const cfg = s.settings.publicSite = s.settings.publicSite || {};
    cfg.enabled = true;
    cfg.tagline = String(val('set-web-tagline') || '').trim().slice(0, 120);
    cfg.about = String(val('set-web-about') || '').trim().slice(0, 700);
    cfg.services = String(val('set-web-services') || '').trim().slice(0, 600);
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Conteúdo do site da oficina salvo neste aparelho.', 'ok');
  };

  function buildPublicSiteHTML() {
    const s = state();
    const c = s.settings.company || {};
    const w = s.settings.publicSite || {};
    const esc = (v) => U.esc(String(v || ''));
    const name = C.companyName(s);
    const slogan = C.companyTagline(s);
    const tagline = String(w.tagline || c.tagline || 'Cuidado e qualidade em cada detalhe.').trim();
    const about = String(w.about || 'Entre em contato para conhecer nosso trabalho.').trim();
    const services = String(w.services || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 12);
    const digits = String(c.whatsapp || c.phone || '').replace(/\D/g, '');
    const wa = digits ? 'https://wa.me/' + (digits.startsWith('55') ? digits : '55' + digits) + '?text=' + encodeURIComponent('Olá! Encontrei o site de ' + name + ' e gostaria de solicitar um orçamento.') : '';
    const phoneDigits = String(c.phone || '').replace(/\D/g, '');
    const tel = phoneDigits ? 'tel:' + phoneDigits : '';
    const instaRaw = String(c.instagram || '').trim();
    const insta = instaRaw ? 'https://instagram.com/' + encodeURIComponent(instaRaw.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, '')) : '';
    const address = [c.address, c.city].filter(Boolean).join(' — ');
    const map = address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : '';
    const logo = /^data:image\/(png|jpeg|webp);base64,/i.test(c.logo || '') ? c.logo : '';
    const servicesHTML = services.length ? services.map((item, i) => `<article class="service"><span class="service-no">0${i + 1}</span><h3>${esc(item)}</h3><p>Fale com nossa equipe e consulte as opções para o seu veículo.</p></article>`).join('') : '<p class="muted">Entre em contato para conhecer os serviços disponíveis.</p>';
    const contactLinks = [wa ? `<a class="btn btn-primary" href="${wa}" target="_blank" rel="noopener">Conversar pelo WhatsApp</a>` : '', tel ? `<a class="btn btn-outline" href="${tel}">Ligar para a oficina</a>` : '', insta ? `<a class="social" href="${insta}" target="_blank" rel="noopener">Instagram</a>` : '', c.email ? `<a class="social" href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''].filter(Boolean).join('');
    return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(tagline)} — ${esc(name)}"><meta name="theme-color" content="#111820"><title>${esc(name)} | ${esc(slogan)}</title>
<style>
:root{color-scheme:dark;--bg:#10171e;--panel:#17212b;--line:#2b3946;--text:#f3f6f8;--muted:#aab6c1;--accent:#f2c230}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,sans-serif}a{color:inherit;text-decoration:none}.wrap{width:min(1080px,calc(100% - 40px));margin:auto}.top{padding:22px 0;border-bottom:1px solid var(--line)}.brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:1.15rem}.brand img{width:48px;height:48px;object-fit:contain;border-radius:12px;background:#fff}.brand-mark{width:48px;height:48px;display:grid;place-items:center;border-radius:12px;background:var(--accent);color:#111;font-weight:900;font-size:1.25rem}.hero{padding:86px 0 78px;background:radial-gradient(ellipse at 80% 20%,#293a49 0,transparent 55%)}.eyebrow{color:var(--accent);font-size:.78rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase}.hero h1{font-size:clamp(2.5rem,7vw,5rem);line-height:1.02;max-width:850px;margin:18px 0}.hero p{color:var(--muted);font-size:1.15rem;max-width:650px}.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}.btn{display:inline-flex;align-items:center;justify-content:center;padding:13px 20px;border-radius:9px;font-weight:800}.btn-primary{background:var(--accent);color:#171717}.btn-outline{border:1px solid #63717e}.section{padding:66px 0}.section h2{font-size:clamp(1.8rem,4vw,2.6rem);margin:8px 0 18px}.muted{color:var(--muted);max-width:760px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:28px}.service{padding:24px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}.service-no{color:var(--accent);font-weight:900;font-size:.8rem}.service h3{margin:12px 0 6px}.service p{margin:0;color:var(--muted);font-size:.92rem}.about{background:#141e27}.contact{padding:56px 0;background:#1b2934}.contact-box{display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap}.address{color:var(--muted);margin-top:20px}.social{display:inline-block;margin:14px 18px 0 0;color:var(--accent)}footer{padding:24px 0;color:#81909c;font-size:.85rem;border-top:1px solid var(--line)}@media(max-width:600px){.hero{padding:64px 0}.wrap{width:min(100% - 30px,1080px)}}
</style></head><body>
<header class="top"><div class="wrap brand">${logo ? `<img src="${logo}" alt="Logo de ${esc(name)}">` : `<span class="brand-mark">${esc(name.split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase())}</span>`}<span>${esc(name)}</span></div></header>
<main><section class="hero"><div class="wrap"><div class="eyebrow">${esc(slogan)}</div><h1>${esc(tagline)}</h1><p>${esc(about)}</p><div class="actions">${wa ? `<a class="btn btn-primary" href="${wa}" target="_blank" rel="noopener">Solicitar orçamento pelo WhatsApp</a>` : '<span class="muted">Entre em contato pelos canais abaixo.</span>'}${tel ? `<a class="btn btn-outline" href="${tel}">Ligar</a>` : ''}</div></div></section>
<section class="section"><div class="wrap"><div class="eyebrow">O que fazemos</div><h2>Serviços</h2><p class="muted">Conheça algumas das soluções que oferecemos. Para avaliar seu veículo e receber um orçamento, fale com nossa equipe.</p><div class="grid">${servicesHTML}</div></div></section>
<section class="section about"><div class="wrap"><div class="eyebrow">Sobre nós</div><h2>Seu veículo merece atenção aos detalhes.</h2><p class="muted">${esc(about)}</p></div></section>
<section class="contact"><div class="wrap contact-box"><div><div class="eyebrow">Vamos conversar?</div><h2>Estamos prontos para atender você.</h2>${address ? `<div class="address">${esc(address)}${map ? ` · <a href="${map}" target="_blank" rel="noopener">Ver localização</a>` : ''}</div>` : ''}${(c.phone || c.whatsapp) ? `<div class="address">Telefone / WhatsApp: ${esc(c.phone || c.whatsapp)}${c.phone && c.whatsapp && c.whatsapp !== c.phone ? ' · WhatsApp: ' + esc(c.whatsapp) : ''}</div>` : ''}</div><div class="actions">${contactLinks}</div></div></section></main>
<footer><div class="wrap">© ${new Date().getFullYear()} ${esc(name)}. Todos os direitos reservados.</div></footer></body></html>`;
  }

  A.previewPublicSite = function () {
    try {
      const html = buildPublicSiteHTML();
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const win = window.open(url, '_blank', 'noopener');
      if (!win) { URL.revokeObjectURL(url); toast('O navegador bloqueou a prévia. Permita pop-ups e tente novamente.', 'warn'); return; }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) { console.error(err); toast('Não foi possível gerar a prévia do site.', 'error'); }
  };

  A.exportPublicSite = function () {
    try {
      const html = buildPublicSiteHTML();
      const ok = U.download('site-oficina.html', html, 'text/html;charset=utf-8');
      toast(ok ? 'Site exportado! Publique o arquivo site-oficina.html em uma hospedagem para deixá-lo público.' : 'Não foi possível exportar o site neste navegador.', ok ? 'ok' : 'error', 5000);
    } catch (err) { console.error(err); toast('Não foi possível exportar o site.', 'error'); }
  };

  // Redimensiona o logotipo via <canvas> para no máximo 200 × 200 px e devolve o
  // dataURL mais leve entre PNG (com transparência) e JPEG (fundo branco, qualidade 0.82).
  function resizeLogoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || '')) return reject(new Error('Escolha um arquivo de imagem (PNG ou JPG).'));
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            const MAX = 200;
            const sw = img.naturalWidth || img.width || MAX;
            const sh = img.naturalHeight || img.height || MAX;
            const sc = Math.min(1, MAX / Math.max(sw, sh));
            const w = Math.max(1, Math.round(sw * sc));
            const h = Math.max(1, Math.round(sh * sc));
            // Canvas 1: PNG com transparência (limitado a 200×200)
            const cp = document.createElement('canvas');
            cp.width = w; cp.height = h;
            const xp = cp.getContext('2d');
            xp.imageSmoothingEnabled = true; xp.imageSmoothingQuality = 'high';
            xp.clearRect(0, 0, w, h);
            xp.drawImage(img, 0, 0, w, h);
            const png = cp.toDataURL('image/png');
            // Canvas 2: JPEG com fundo branco (transparência vira branco, arquivo bem menor)
            const cj = document.createElement('canvas');
            cj.width = w; cj.height = h;
            const xj = cj.getContext('2d');
            xj.imageSmoothingEnabled = true; xj.imageSmoothingQuality = 'high';
            xj.fillStyle = '#ffffff'; xj.fillRect(0, 0, w, h);
            xj.drawImage(img, 0, 0, w, h);
            let jpg = cj.toDataURL('image/jpeg', 0.82);
            if (jpg.length > 90000) jpg = cj.toDataURL('image/jpeg', 0.7);
            // Usa PNG só quando o original tinha transparência (PNG/WebP), ficou leve (<= ~52 KB) e menor que o JPEG.
            const keepPng = /^image\/(png|webp)$/i.test(file.type || '') && png.length <= 70000;
            const data = keepPng && png.length <= jpg.length ? png : jpg;
            if (!/^data:image\/(png|jpeg);base64,/i.test(data)) throw new Error('formato inválido');
            resolve({ data, w, h });
          } catch (err) { reject(err); }
        };
        img.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'));
        img.src = fr.result;
      };
      fr.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
      fr.readAsDataURL(file);
    });
  }

  A.uploadLogo = async function (input) {
    const file = input && input.files && input.files[0];
    if (input) input.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { toast('Escolha um arquivo de imagem (PNG ou JPG).', 'error'); return; }
    try {
      const out = await resizeLogoFile(file);
      if (!out || !out.data) throw new Error('imagem vazia');
      const s = state();
      s.settings.company = s.settings.company || {};
      s.settings.company.logo = out.data;
      LP.store.save();
      refresh({ keepScroll: true });
      const kb = U.bytes(Math.max(1, Math.round(out.data.length * 0.75)));
      toast(`Logotipo atualizado (${out.w}×${out.h} px, ${kb}). Ele aparece no topo do app, no PDF, no recibo, no site e no link de aprovação.`, 'ok', 4200);
    } catch (err) {
      console.warn(err);
      toast('Não foi possível processar a imagem. Tente outro arquivo PNG ou JPG.', 'error', 4000);
    }
  };

  A.removeLogo = async function () {
    const s = state();
    if (!(s.settings.company && s.settings.company.logo)) return;
    const ok = await LP.ui.confirm({
      title: 'Remover logotipo?', icon: 'trash', danger: true, confirmText: 'Remover logotipo',
      message: 'O documento volta a usar as iniciais da oficina no lugar do logotipo.'
    });
    if (!ok) return;
    s.settings.company.logo = '';
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Logotipo removido.', 'ok');
  };

  /* ============================================================
   *  LICENÇA OFFLINE
   * ============================================================ */
  A.copyDeviceId = async function () {
    const code = LP.store.getDeviceId();
    let copied = false;
    try { copied = await U.copy(code); } catch (err) { copied = false; }
    toast(copied
      ? `Código deste Aparelho copiado: ${code}`
      : `Código deste Aparelho: ${code}`, copied ? 'ok' : 'info', 3200);
    return copied;
  };

  A.activateLicense = function (inputId) {
    const s = state();
    const el = byId(inputId || 'set-license-key') || byId('set-license-key') || byId('lb-license-key');
    const raw = el ? el.value : '';
    const res = LP.store.validateLicenseKey(raw);
    if (!res || !res.ok) {
      toast((res && res.reason) || 'Chave de ativação inválida.', 'error', 4400);
      if (el) { try { el.focus(); el.select && el.select(); } catch (err) { /* ignora */ } }
      return false;
    }
    s.settings.license = s.settings.license || { key: '', trialStartedAt: U.todayISO(), activatedAt: '' };
    s.settings.license.key = res.key;
    s.settings.license.activatedAt = nowISO();
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: false });
    const who = res.device ? ` para este aparelho (${res.device})` : '';
    toast(res.kind === 'vitalicia'
      ? `Licença vitalícia ativada${who}! Todos os recursos foram liberados.`
      : `Licença ativada${who} até ${res.monthLabel || res.ym}! Todos os recursos foram liberados.`, 'ok', 4400);
    return true;
  };

  A.removeLicense = async function () {
    const s = state();
    const cur = s.settings.license || {};
    const lic = LP.store.licenseStatus(s);
    if (!lic.key) { toast('Nenhuma licença ativada neste aparelho.', 'info'); return; }
    const simulated = { settings: Object.assign({}, s, { license: { key: '', trialStartedAt: cur.trialStartedAt || U.todayISO(), activatedAt: '' } }) };
    const trial = LP.store.licenseStatus(simulated);
    const ok = await LP.ui.confirm({
      title: 'Remover licença deste aparelho?', danger: true, icon: 'unlock', confirmText: 'Remover licença',
      message: `A chave <b>${e(lic.key)}</b> será apagada deste aparelho. ${trial.blocked
        ? 'Como o período de avaliação já terminou, a criação de novos orçamentos e OS ficará bloqueada até ativar outra chave. Consulta, PDFs e backup continuam liberados.'
        : `O sistema volta ao Modo Avaliação (${trial.daysLeft} ${trial.daysLeft === 1 ? 'dia restante' : 'dias restantes'}).`}`
    });
    if (!ok) return;
    s.settings.license = Object.assign({}, cur, { key: '', activatedAt: '' });
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Licença removida deste aparelho.', 'ok');
  };

  /* ============================================================
   *  ORÇAMENTO / PDF / FATORES
   * ============================================================ */
  A.saveQuoteSettings = function () {
    const s = state();
    const q = s.settings.quote = s.settings.quote || {};
    const validity = Math.round(U.num(val('set-q-validity')));
    const warranty = Math.round(U.num(val('set-q-warranty')));
    const margin = U.num(val('set-q-margin'));
    if (!(validity >= 1)) { toast('A validade padrão deve ser de pelo menos 1 dia.', 'error'); const el = byId('set-q-validity'); if (el) el.focus(); return; }
    if (warranty < 0) { toast('A garantia não pode ser negativa.', 'error'); const el = byId('set-q-warranty'); if (el) el.focus(); return; }
    if (margin < 0) { toast('A margem sugerida não pode ser negativa.', 'error'); const el = byId('set-q-margin'); if (el) el.focus(); return; }
    const color = String(val('set-q-color') || '').trim();
    q.pdfTemplate = val('set-q-template') === 'classico' ? 'classico' : 'moderno';
    q.pdfColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : (q.pdfColor || '#f2c230');
    q.validityDays = validity;
    q.warrantyDays = warranty;
    q.defaultMargin = Math.max(0, margin);
    q.footer = String(val('set-q-footer') || '').trim();
    q.defaultTerms = String(val('set-q-terms') || '').trim();
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Preferências de orçamento e PDF salvas.', 'ok');
  };

  A.pickQuoteColor = function (col, el) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(col || ''))) return;
    const inp = byId('set-q-color');
    if (inp) inp.value = col;
    document.querySelectorAll('#view .swatch').forEach((x) => x.classList.remove('on'));
    if (el) el.classList.add('on');
  };

  A.printBlankQuote = async function () {
    const s = state();
    const q = s.settings.quote || {};
    const sample = {
      id: '', number: 'MODELO', status: 'orcamento', priority: 'normal', clientId: '', vehicleId: '', technicianId: '',
      createdDate: U.todayISO(), promisedDate: '', kmIn: '', complaint: '', diagnosis: '',
      notes: 'Documento de exemplo para testar a impressão e o PDF com as preferências atuais.', internalNotes: '',
      items: [
        { id: 'demo1', kind: 'service', name: 'Serviço de exemplo — funilaria e pintura', qty: 1, price: 1200, cost: 420 },
        { id: 'demo2', kind: 'part', name: 'Peça de reposição (exemplo)', qty: 1, price: 350, cost: 250 }
      ],
      steps: [
        { id: 's1', label: 'Desmontagem e vistoria', done: false },
        { id: 's2', label: 'Funilaria e preparação', done: false },
        { id: 's3', label: 'Pintura e polimento', done: false },
        { id: 's4', label: 'Montagem e entrega', done: false }
      ],
      discount: 0, payments: [], photos: { before: [], after: [] },
      payTerms: q.defaultTerms || '', paymentMethod: 'Pix', warrantyDays: q.warrantyDays != null ? q.warrantyDays : 90,
      validityDays: q.validityDays != null ? q.validityDays : 7, approval: {}, history: [], deliveryDate: ''
    };
    toast('Preparando documento de exemplo...', 'info', 1600);
    try {
      const r = await LP.doc.printJob(s, sample);
      if (!r) toast('Não foi possível abrir a impressão neste navegador.', 'error');
    } catch (err) {
      console.error(err);
      toast('Falha ao montar o documento de exemplo.', 'error', 4200);
    }
  };

  A.savePricing = function () {
    const s = state();
    s.settings.pricing = s.settings.pricing || {};
    s.settings.pricing.sizeFactors = s.settings.pricing.sizeFactors || {};
    const next = {};
    for (const sz of LP.defaults.SIZES) {
      const v = U.num(val('set-pf-' + sz.id));
      if (!(v >= 0.1) || v > 10) {
        toast(`Informe um fator válido para ${sz.label} (ex.: 1, 1,15). Mínimo 0,1.`, 'error', 3800);
        const el = byId('set-pf-' + sz.id); if (el) { el.focus(); el.select && el.select(); }
        return;
      }
      next[sz.id] = Math.round(v * 100) / 100;
    }
    s.settings.pricing.sizeFactors = next;
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Fatores de porte salvos. Valem para novos serviços adicionados ao diagrama.', 'ok', 3200);
  };

  A.resetPricing = function () {
    const s = state();
    s.settings.pricing = s.settings.pricing || {};
    s.settings.pricing.sizeFactors = { hatch: 1, sedan: 1.05, suv: 1.15, picape: 1.18, van: 1.25 };
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Fatores restaurados para o padrão.', 'ok');
  };

  /* ============================================================
   *  EQUIPE / TÉCNICOS
   * ============================================================ */
  A.techForm = function (id) {
    const s = state();
    const t = id ? (s.technicians || []).find((x) => x.id === id) : null;
    if (id && !t) { toast('Membro da equipe não encontrado.', 'error'); return; }
    const d = t || { name: '', phone: '', active: true };
    const body = `
      <div class="form-grid">
        <div class="field full"><label for="tf-name">Nome *</label><input class="input" id="tf-name" maxlength="70" placeholder="Ex.: Marcos Silva" value="${e(d.name)}"></div>
        <div class="field full"><label for="tf-phone">Telefone</label><input class="input" id="tf-phone" type="tel" inputmode="tel" maxlength="20" placeholder="(11) 99999-0000" value="${e(d.phone || '')}"></div>
        <div class="field full"><label class="check-line"><input type="checkbox" id="tf-active" ${d.active !== false ? 'checked' : ''}> <span>Ativo (disponível para novas OS)</span></label></div>
      </div>`;
    const footer = `
      ${t ? `<button type="button" class="btn btn-ghost danger" onclick="LP.actions.deleteTech('${e(t.id)}')">${ico('trash', 15)} Excluir</button><span class="spacer"></span>` : ''}
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.saveTech('${t ? e(t.id) : ''}')">${ico('save', 16)} ${t ? 'Salvar alterações' : 'Cadastrar membro'}</button>`;
    LP.ui.sheet({ title: t ? 'Editar membro da equipe' : 'Novo membro da equipe', subtitle: t ? t.name : 'Cadastro da equipe', body, footer,
      onOpen() { const el = byId('tf-name'); if (el) el.focus(); } });
  };

  A.saveTech = function (id) {
    const s = state();
    const name = String(val('tf-name') || '').trim();
    if (name.length < 2) { toast('Informe o nome.', 'error'); const el = byId('tf-name'); if (el) el.focus(); return; }
    const data = {
      name, phone: String(val('tf-phone') || '').trim(),
      active: checked('tf-active'), updatedAt: nowISO()
    };
    if (id) {
      const t = (s.technicians || []).find((x) => x.id === id);
      if (!t) { toast('Membro da equipe não encontrado.', 'error'); return; }
      Object.assign(t, data);
      delete t.role;
      delete t.commissionPct;
    } else {
      s.technicians = s.technicians || [];
      s.technicians.push(Object.assign({ id: U.uid('t-'), createdAt: nowISO() }, data));
    }
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: true });
    toast(id ? 'Cadastro atualizado.' : 'Membro cadastrado na equipe.', 'ok');
  };

  A.deleteTech = async function (id) {
    const s = state();
    const t = (s.technicians || []).find((x) => x.id === id);
    if (!t) return;
    const linked = (s.jobs || []).filter((j) => j.technicianId === id).length;
    if (linked > 0) {
      toast(`Não é possível excluir ${t.name}: há ${linked} OS/orçamento(s) vinculados. Desative o cadastro ou troque o responsável nas OS antes de excluir.`, 'error', 6000);
      return;
    }
    const ok = await LP.ui.confirm({
      title: 'Remover membro da equipe?', danger: true, icon: 'trash', confirmText: 'Remover membro',
      message: `Membro: <b>${e(t.name)}</b>.<br>Esta ação não pode ser desfeita.`
    });
    if (!ok) return;
    closeSheet();
    s.technicians = (s.technicians || []).filter((x) => x.id !== id);
    LP.store.save();
    refresh({ keepScroll: true });
    toast('Membro removido da equipe.', 'ok');
  };

  /* ============================================================
   *  TEMA
   * ============================================================ */
  A.setTheme = function (mode) {
    const v = ['light', 'dark', 'auto'].includes(mode) ? mode : 'auto';
    state().settings.theme = v;
    LP.store.save();
    if (LP.app && LP.app.applyTheme) LP.app.applyTheme();
    refresh({ keepScroll: true });
  };

  /* ============================================================
   *  PIN / BLOQUEIO
   * ============================================================ */
  A.setPinSheet = function () {
    const s = state();
    const hasPin = !!s.settings.pin;
    const body = `
      <div class="form-grid">
        ${hasPin ? `<div class="field full"><label for="pin-old">PIN atual</label><input class="input pin-input" id="pin-old" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div>` : ''}
        <div class="field"><label for="pin-new">${hasPin ? 'Novo PIN' : 'PIN'} (4 dígitos) *</label><input class="input pin-input" id="pin-new" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div>
        <div class="field"><label for="pin-confirm">Confirmar PIN *</label><input class="input pin-input" id="pin-confirm" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div>
      </div>
      <div class="hint-line">${ico('shield', 14)} O PIN é pedido toda vez que o app é aberto neste aparelho. Use 4 números fáceis de lembrar (evite 1234 ou 0000).</div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="LP.actions.savePin()">${ico('lock', 16)} Salvar PIN</button>`;
    LP.ui.sheet({ title: hasPin ? 'Alterar PIN de acesso' : 'Criar PIN de acesso', subtitle: 'Trava local de 4 dígitos', body, footer,
      onOpen() { const el = byId(hasPin ? 'pin-old' : 'pin-new'); if (el) el.focus(); } });
  };

  A.savePin = function () {
    const s = state();
    const hasPin = !!s.settings.pin;
    if (hasPin) {
      const oldPin = String(val('pin-old') || '').trim();
      if (oldPin !== s.settings.pin) { toast('PIN atual incorreto.', 'error'); const el = byId('pin-old'); if (el) { el.focus(); el.select && el.select(); } return; }
    }
    const p1 = String(val('pin-new') || '').trim();
    const p2 = String(val('pin-confirm') || '').trim();
    if (!/^\d{4}$/.test(p1)) { toast('O PIN deve ter exatamente 4 números.', 'error'); const el = byId('pin-new'); if (el) el.focus(); return; }
    if (p1 !== p2) { toast('Os dois PINs não conferem. Digite novamente.', 'error'); const el = byId('pin-confirm'); if (el) { el.focus(); el.select && el.select(); } return; }
    s.settings.pin = p1;
    LP.store.save();
    closeSheet();
    refresh({ keepScroll: true });
    toast('PIN de acesso salvo. O app pedirá o PIN ao abrir.', 'ok', 3400);
  };

  A.clearPinSheet = async function () {
    const s = state();
    if (!s.settings.pin) { toast('Nenhum PIN configurado.', 'info'); return; }
    const ok = await LP.ui.confirm({
      title: 'Remover PIN de acesso?', danger: true, icon: 'unlock', confirmText: 'Remover PIN',
      message: 'O app passará a abrir direto, sem pedir o PIN neste aparelho.'
    });
    if (!ok) return;
    s.settings.pin = '';
    LP.store.save();
    refresh({ keepScroll: true });
    toast('PIN removido.', 'ok');
  };

  A.lockApp = function () {
    const s = state();
    if (!s.settings.pin) { toast('Crie um PIN antes de bloquear o app.', 'info', 3200); return; }
    closeSheet();
    if (LP.ui.closeLightbox) LP.ui.closeLightbox();
    if (LP.app && LP.app.showLock) LP.app.showLock();
  };

  /* ============================================================
   *  BACKUP / DADOS
   * ============================================================ */
  A.saveBackupWhatsApp = function () {
    const s = state();
    s.settings.backupMeta = s.settings.backupMeta || { lastBackupAt: '', unsavedCount: 0, whatsapp: '' };
    s.settings.backupMeta.whatsapp = String(val('set-backup-whatsapp') || '').replace(/[^0-9]/g, '').slice(0, 15);
    LP.store.save();
    toast('WhatsApp para backup salvo.', 'ok', 2200);
  };

  function backupWhatsAppUrl() {
    const meta = state().settings.backupMeta || {};
    let digits = String(meta.whatsapp || '').replace(/\D/g, '');
    if (digits && !digits.startsWith('55')) digits = '55' + digits;
    return digits.length >= 12 ? 'https://wa.me/' + digits + '?text=' + encodeURIComponent('Olá! Estou enviando o backup atualizado de ' + C.companyName(state()) + '.') : '';
  }

  A.refreshBackupAlert = function () {
    const el = byId('backup-alert');
    if (!el) return;
    const meta = state().settings.backupMeta || {};
    const count = Math.max(0, Number(meta.unsavedCount) || 0);
    let days = 'ainda não foi feito';
    if (meta.lastBackupAt) {
      const age = Math.max(0, Math.floor((Date.now() - new Date(meta.lastBackupAt).getTime()) / 86400000));
      days = age === 0 ? 'hoje' : `há ${age} dia${age === 1 ? '' : 's'}`;
    }
    el.hidden = false;
    el.innerHTML = `<span><b>Último backup ${e(days)}</b>${count ? ` · <strong>${count >= 5 ? `Você tem ${count} novidades não salvas` : `${count} novidade${count === 1 ? '' : 's'} não salva${count === 1 ? '' : 's'}`}</strong>` : ' · Nenhuma novidade pendente'}</span><button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.backupExport()">${ico('download', 14)} Fazer backup</button>`;
    el.classList.toggle('backup-alert-warn', count >= 5);
  };

  A.backupExport = async function () {
    const s = state();
    const meta = s.settings.backupMeta = s.settings.backupMeta || { lastBackupAt: '', unsavedCount: 0, whatsapp: '' };
    meta.lastBackupAt = nowISO();
    meta.unsavedCount = 0;
    const payload = { app: 'LS', version: 1, exportedAt: meta.lastBackupAt, state: s };
    let text;
    try { text = JSON.stringify(payload); } catch (err) { toast('Não foi possível montar o backup (dados corrompidos?).', 'error'); return; }
    const fname = `ls-backup-${U.todayISO()}.json`;
    const ok = U.download(fname, text, 'application/json;charset=utf-8');
    if (!ok) { toast('Não foi possível exportar o backup neste navegador.', 'error'); return; }
    await LP.store.save();
    A.refreshBackupAlert();
    const wa = backupWhatsAppUrl();
    const action = byId('backup-wa-action');
    if (action) {
      action.hidden = false;
      action.innerHTML = wa ? `<span>Backup baixado: <b>${e(fname)}</b>. Anexe o arquivo na conversa:</span> <a class="btn btn-soft btn-sm" href="${wa}" target="_blank" rel="noopener">${ico('message', 14)} Abrir WhatsApp</a>` : `<span>Backup baixado: <b>${e(fname)}</b>. Configure um número de WhatsApp para habilitar o atalho.</span>`;
    }
    toast(`Backup gerado: ${fname}.`, 'ok', 3600);
  };

  A.archiveOldJobs = async function () {
    const s = state();
    const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 6);
    const old = (s.jobs || []).filter((j) => j.status === 'entregue' && new Date((j.deliveredDate || j.createdDate || j.createdAt || 0) + (String(j.deliveredDate || j.createdDate || '').length === 10 ? 'T12:00:00' : '')).getTime() < cutoff.getTime());
    if (!old.length) { toast('Nenhum serviço entregue há mais de 6 meses foi encontrado.', 'info'); return; }
    const ids = new Set(old.map((j) => j.id));
    const relatedTx = (s.transactions || []).filter((t) => ids.has(t.jobId));
    const ok = await LP.ui.confirm({ title: 'Arquivar serviços antigos?', danger: true, icon: 'archive', confirmText: 'Exportar e remover', message: `${old.length} OS entregue(s) e ${relatedTx.length} lançamento(s) financeiro(s) relacionado(s) serão exportados para um JSON separado e removidos da memória ativa. <b>Guarde o arquivo em local seguro.</b>` });
    if (!ok) return;
    const payload = { app: 'LS', type: 'arquivo-servicos-entregues', exportedAt: nowISO(), jobs: old, transactions: relatedTx };
    const fname = `ls-arquivo-entregues-${U.todayISO()}.json`;
    if (!U.download(fname, JSON.stringify(payload), 'application/json;charset=utf-8')) { toast('Não foi possível gerar o arquivo. Nada foi removido.', 'error'); return; }
    s.jobs = (s.jobs || []).filter((j) => !ids.has(j.id));
    s.transactions = (s.transactions || []).filter((t) => !ids.has(t.jobId));
    await LP.store.save();
    if (LP.app.afterDataChange) LP.app.afterDataChange();
    toast(`${old.length} OS arquivada(s). O arquivo ${fname} foi baixado.`, 'ok', 5000);
  };

  A.backupImportClick = function () {
    LP.ui.pickFile('.json,application/json', async function (file) {
      try {
        const text = await LP.ui.readTextFile(file);
        let parsed;
        try { parsed = JSON.parse(text); } catch (err) { throw new Error('O arquivo não é um JSON válido.'); }
        const st = parsed && parsed.state && parsed.state.settings ? parsed.state : parsed;
        if (!st || typeof st !== 'object' || !st.settings || typeof st.settings !== 'object') throw new Error('Este arquivo não parece ser um backup deste sistema.');
        const clients = Array.isArray(st.clients) ? st.clients.length : 0;
        const jobs = Array.isArray(st.jobs) ? st.jobs.length : 0;
        const products = Array.isArray(st.products) ? st.products.length : 0;
        const ok = await LP.ui.confirm({
          title: 'Importar este backup?', danger: true, icon: 'upload', confirmText: 'Substituir dados atuais',
          message: `Arquivo: <b>${e(file.name)}</b><br>Conteúdo: ${clients} cliente(s), ${jobs} orçamento(s)/OS, ${products} insumo(s)${parsed && parsed.exportedAt ? `<br>Gerado em ${U.fmtStamp(parsed.exportedAt)}` : ''}.<br><b>Todos os dados atuais deste aparelho serão substituídos.</b> Recomendamos exportar um backup atual antes de continuar.`
        });
        if (!ok) return;
        LP.store.importString(text);
        if (LP.app.afterDataChange) LP.app.afterDataChange();
        toast('Backup importado com sucesso!', 'ok', 3600);
        if (LP.app.go) LP.app.go('#/inicio');
      } catch (err) {
        console.warn('Importação falhou', err);
        toast('Não foi possível importar: ' + (err && err.message ? err.message : 'arquivo inválido.'), 'error', 5200);
      }
    });
  };

  A.restoreDemo = async function () {
    const ok = await LP.ui.confirm({
      title: 'Restaurar dados de demonstração?', danger: true, icon: 'refresh', confirmText: 'Restaurar exemplo',
      message: 'Todos os dados atuais deste aparelho (clientes, veículos, orçamentos/OS, estoque, financeiro, agenda, equipe e configurações da empresa) serão substituídos pela oficina fictícia de demonstração.<br>O PIN local também é removido.<br><b>Se precisar dos seus dados, exporte um backup antes.</b>'
    });
    if (!ok) return;
    const s = state();
    try {
      for (const k of ['clients', 'vehicles', 'jobs', 'transactions', 'appointments', 'stockMoves', 'technicians', 'products', 'catalog']) {
        s[k] = [];
      }
      LP.demo.seed(s);
      s.settings.demo = true;
      s.settings.seeded = true;
    } catch (err) {
      console.error('Falha ao restaurar demonstração', err);
      toast('Não foi possível gerar os dados de demonstração: ' + (err && err.message ? err.message : 'erro inesperado'), 'error', 5200);
      return;
    }
    await LP.store.save();
    if (LP.app.afterDataChange) LP.app.afterDataChange();
    if (LP.app.go) LP.app.go('#/inicio');
    toast('Dados de demonstração restaurados.', 'ok', 3600);
  };

  A.wipeAll = async function () {
    const ok = await LP.ui.confirm({
      title: 'Apagar tudo e começar do zero?', danger: true, icon: 'trash', confirmText: 'Apagar todos os dados',
      message: 'Serão apagados <b>definitivamente</b> deste aparelho: clientes, veículos, orçamentos/OS, fotos, estoque, financeiro, agenda, equipe e o PIN.<br>O nome da oficina e as configurações voltam ao padrão. O catálogo de serviços de exemplo é mantido para facilitar o começo (você pode editá-lo ou excluir os serviços).<br><b>Esta ação não pode ser desfeita.</b>'
    });
    if (!ok) return;
    const cur = state();
    const theme = (cur.settings && cur.settings.theme) || 'auto';
    // Preserva a licença/avaliação já registrada neste aparelho (apagar dados não reinicia o trial nem perde a chave).
    const keepLicense = cur.settings && cur.settings.license ? U.clone(cur.settings.license) : null;
    const s = LP.defaults.defaultSettings();
    s.theme = theme;
    s.demo = false;
    s.seeded = true;
    if (keepLicense) s.license = keepLicense;
    const st = {
      version: 1, settings: s,
      clients: [], vehicles: [],
      catalog: LP.defaults.defaultCatalog(),
      products: [], technicians: [], jobs: [], transactions: [], appointments: [], stockMoves: []
    };
    LP.store.state = st;
    LP.editor = null;
    LP.editorKey = null;
    LP.pendingEditor = null;
    await LP.store.save();
    if (LP.app.afterDataChange) LP.app.afterDataChange();
    if (LP.app.go) LP.app.go('#/inicio');
    toast('Tudo limpo! Comece cadastrando sua oficina em Configurações e seus primeiros clientes.', 'ok', 5000);
  };

  A.restoreDemoInfo = function () {
    const body = `<div class="help-sheet">
      <p>O aplicativo abre com a <b>oficina fictícia “Anacleto Auto Tintas”</b> para você experimentar todos os recursos antes de usar com seus dados reais.</p>
      <ul>
        <li><b>7 clientes</b> e <b>8 veículos</b> com placas e portes variados;</li>
        <li>Cerca de <b>30 orçamentos e OS</b> espalhados pelo pátio, prontos, entregues nos últimos 6 meses e alguns aguardando aprovação;</li>
        <li><b>4 técnicos</b> com comissões, insumos de estoque com movimentações, lançamentos financeiros, agenda e fotos ilustrativas.</li>
      </ul>
      <p>Tudo fica salvo <b>somente neste aparelho</b>, dentro do navegador — nada é enviado para a internet.</p>
      <p>Quando quiser usar de verdade, toque em <b>Apagar tudo e começar do zero</b>: os dados de exemplo somem e você cadastra sua oficina, seus clientes e seus preços. Se já tiver dados aqui, exporte um backup antes.</p>
      <p class="small mut">Você pode voltar aos dados de exemplo quando quiser em Configurações → Dados e backup.</p>
    </div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Entendi</button>
      <button type="button" class="btn btn-primary" onclick="LP.ui.closeSheet();LP.actions.wipeAll()">${ico('trash', 15)} Começar do zero</button>`;
    LP.ui.sheet({ title: 'Dados de demonstração', subtitle: 'Como funciona a oficina de exemplo', body, footer });
  };

  A.loadStorageInfo = async function () {
    const el = byId('storage-info');
    if (!el) return;
    const s = state();
    let bytes = 0;
    try { bytes = new Blob([JSON.stringify(s)]).size; } catch (err) { bytes = 0; }
    const photos = (s.jobs || []).reduce((n, j) => n + (((j.photos && j.photos.before) || []).length + ((j.photos && j.photos.after) || []).length), 0);
    let localBytes = 0;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); localBytes += (k.length + String(localStorage.getItem(k) || '').length) * 2; } } catch (err) { localBytes = 0; }
    const limit = 5 * 1024 * 1024;
    const pct = Math.min(100, localBytes / limit * 100);
    const color = pct >= 80 ? 'danger' : pct >= 60 ? 'warn' : 'ok';
    const mode = LP.store.mode || 'idb';
    const modeLabel = mode === 'idb' ? 'IndexedDB (principal)' : mode === 'local' ? 'localStorage (reserva)' : 'memória temporária — exporte backup!';
    el.innerHTML = `${ico('info', 14)} <span><b>${U.bytes(bytes)}</b> em dados do sistema · ${(s.clients || []).length} clientes · ${(s.vehicles || []).length} veículos · ${(s.jobs || []).length} OS · ${(s.products || []).length} insumos · ${photos} fotos.<br>Salvo em <b>${e(modeLabel)}</b><div class="storage-meter"><div class="storage-meter-head"><span>localStorage (estimativa do limite de 5 MB)</span><b>${U.bytes(localBytes)} de 5,0 MB</b></div><div class="storage-meter-track"><i class="${color}" style="width:${pct.toFixed(1)}%"></i></div></div><small>O aplicativo usa IndexedDB como armazenamento principal; esta barra mede somente o localStorage.</small>${mode !== 'idb' ? ' · <b class="txt-late">Atenção: modo de reserva, exporte backup!</b>' : ''}</span>`;
    A.refreshBackupAlert();
  };

  /* ============================================================
   *  INSTALAR APP
   * ============================================================ */
  A.installApp = function () {
    if (LP.app && LP.app.installApp) { LP.app.installApp(); return; }
    toast('Use o menu do navegador → “Instalar aplicativo” ou “Adicionar à tela inicial”.', 'info', 5000);
  };
})();
