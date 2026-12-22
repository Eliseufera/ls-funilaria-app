/* LS — aplicação: roteador, shell (sidebar/topbar/nav), tema, bloqueio por PIN, busca, alertas, PWA */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const C = LP.calc;
  const e = U.esc;
  const ico = LP.icon;
  const byId = (id) => document.getElementById(id);
  const toast = (m, t, ms) => LP.ui.toast(m, t || 'info', ms);
  const app = LP.app = LP.app || {};

  /* ============================================================
   *  ESTADO DE INTERFACE
   * ============================================================ */
  app.ui = {
    jobsFilter: 'todos', jobsSort: 'recent',
    q: { jobs: '', clients: '', vehicles: '', stock: '', catalog: '' },
    stockCat: 'todos', stockLow: false, catalogCat: 'todos',
    financeYM: U.currentYM(), agendaYM: U.currentYM(), agendaDay: U.todayISO(),
    reportMonths: 6, detailJobId: '', dashboardGargalo: false
  };
  app.approval = LP.app.approval || { key: '', payload: null, step: 'view', result: null };
  app.route = null;
  app.ready = false;
  app.deferredPrompt = null;
  app.lockVisible = false;
  app._lockInput = '';
  app._lockChecking = false;
  app._searchQ = '';
  app.swReg = null;

  const ACTIVE_MAP = {
    dashboard: 'inicio', jobs: 'servicos', patio: 'patio', jobDetail: 'servicos', jobEditor: 'servicos',
    clients: 'clientes', vehicles: 'veiculos', stock: 'estoque', catalog: 'catalogo',
    finance: 'financeiro', reports: 'relatorios', agenda: 'agenda', settings: 'config'
  };

  function safeDecode(s) {
    try { return decodeURIComponent(String(s || '')); } catch (err) { return String(s || ''); }
  }

  /* ============================================================
   *  ROTAS (hash)
   * ============================================================ */
  function routeFromHash() {
    let raw = location.hash ? location.hash.slice(1) : '';
    if (!raw) raw = '/inicio';
    if (raw.charAt(0) !== '/') raw = '/' + raw;
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const qs = qi >= 0 ? raw.slice(qi + 1) : '';
    const query = {};
    const seg = path.split('/').filter(Boolean).map(safeDecode);
    const head = seg[0] || 'inicio';
    if (qs) {
      if (head === 'aprovar') {
        // o payload LZString contém "+" e "$": preservar o valor bruto (sem URLSearchParams)
        const m = qs.match(/(?:^|&)p=([^&]*)/);
        if (m) {
          let pv = m[1];
          if (pv.indexOf('%') >= 0) { try { pv = decodeURIComponent(pv); } catch (err) { /* mantém bruto */ } }
          query.p = pv;
        }
      } else {
        qs.split('&').forEach((pair) => {
          if (!pair) return;
          const i = pair.indexOf('=');
          const k = safeDecode(i < 0 ? pair : pair.slice(0, i));
          const v = safeDecode(i < 0 ? '' : pair.slice(i + 1).replace(/\+/g, ' '));
          query[k] = v;
        });
      }
    }
    switch (head) {
      case 'inicio': case 'dashboard': return { name: 'dashboard', query };
      case 'servicos': return { name: 'jobs', query };
      case 'patio': return { name: 'patio', query };
      case 'orcamento':
        if (seg.length === 2 && seg[1] === 'novo') return { name: 'jobEditor', param: 'novo', query };
        if (seg.length === 3 && seg[2] === 'editar') return { name: 'jobEditor', param: seg[1], query };
        if (seg.length === 2) return { name: 'jobDetail', param: seg[1], query };
        return { name: 'jobs', query };
      case 'clientes': return { name: 'clients', query };
      case 'veiculos': return { name: 'vehicles', query };
      case 'estoque': return { name: 'stock', query };
      case 'catalogo': return { name: 'catalog', query };
      case 'financeiro': return { name: 'finance', query };
      case 'relatorios': return { name: 'reports', query };
      case 'agenda': return { name: 'agenda', query };
      case 'config': return { name: 'settings', query };
      case 'aprovar': return { name: 'approval', params: {}, query };
      default: return { name: 'dashboard', query };
    }
  }

  function pageTitle(res) {
    const s = LP.store.state;
    switch (res.name) {
      case 'dashboard': return 'Início';
      case 'jobs': return 'Orçamentos & OS';
      case 'patio': return 'Pátio';
      case 'jobDetail': {
        const j = C.jobOf(s, res.param);
        return j ? `${C.jobDocShort(j)} nº ${j.number}` : 'Registro não encontrado';
      }
      case 'jobEditor': {
        if (res.param === 'novo') return 'Novo orçamento';
        const j = (LP.editor && LP.editor.job) || C.jobOf(s, res.param);
        return j ? `Editar ${C.jobDocShort(j)} nº ${j.number}` : 'Editar orçamento';
      }
      case 'clients': return 'Clientes';
      case 'vehicles': return 'Veículos';
      case 'stock': return 'Estoque';
      case 'catalog': return 'Catálogo de serviços';
      case 'finance': return 'Financeiro';
      case 'reports': return 'Relatórios';
      case 'agenda': return 'Agenda';
      case 'settings': return 'Configurações';
      default: return 'Início';
    }
  }

  /* ============================================================
   *  SHELL: SIDEBAR / TOPBAR / BOTTOM NAV / FAB
   * ============================================================ */
  function brandLogo(comp, cls) {
    const logo = comp && comp.logo;
    if (logo) return `<span class="${cls} has-img"><img src="${e(logo)}" alt=""></span>`;
    return `<span class="${cls}">${e(U.initials(C.companyName({ settings: { company: comp || {} } })))}<i></i></span>`;
  }

  function sidebarHTML(active, s) {
    const comp = s.settings.company || {};
    const awaiting = (s.jobs || []).filter((j) => j.status === 'enviado').length;
    const low = C.lowStock(s).length;
    const lic = LP.store.licenseStatus(s);
    const licTone = lic.blocked ? 'expired' : lic.status === 'trial' ? 'trial' : 'active';
    const licIcon = lic.kind === 'vitalicia' ? 'crown' : lic.blocked ? 'lock' : lic.status === 'trial' ? 'clock' : 'shield';
    const licSub = lic.blocked
      ? 'Criação de novos orçamentos bloqueada'
      : lic.status === 'trial'
        ? (lic.daysLeft === 1 ? '1 dia restante · ative em Configurações' : `${lic.daysLeft} dias restantes · ative em Configurações`)
        : lic.kind === 'vitalicia'
          ? 'Todos os recursos liberados'
          : `Recursos liberados até ${lic.until}`;
    const groups = [
      { title: 'Principal', items: [
        { id: 'inicio', label: 'Início', icon: 'home', route: '#/inicio' },
        { id: 'servicos', label: 'Orçamentos & OS', icon: 'file', route: '#/servicos', badge: awaiting, cls: 'amber' },
        { id: 'patio', label: 'Pátio', icon: 'kanban', route: '#/patio' },
        { id: 'agenda', label: 'Agenda', icon: 'calendar', route: '#/agenda' }
      ] },
      { title: 'Gestão', items: [
        { id: 'clientes', label: 'Clientes', icon: 'users', route: '#/clientes' },
        { id: 'veiculos', label: 'Veículos', icon: 'car', route: '#/veiculos' },
        { id: 'estoque', label: 'Estoque', icon: 'package', route: '#/estoque', badge: low, cls: 'red' },
        { id: 'catalogo', label: 'Catálogo', icon: 'sparkles', route: '#/catalogo' },
        { id: 'financeiro', label: 'Financeiro', icon: 'wallet', route: '#/financeiro' },
        { id: 'relatorios', label: 'Relatórios', icon: 'chart', route: '#/relatorios' }
      ] },
      { title: 'Sistema', items: [
        { id: 'config', label: 'Configurações', icon: 'settings', route: '#/config' }
      ] }
    ];
    return `
      <button type="button" class="side-brand" onclick="LP.app.go('#/inicio')" title="Ir para o início">
        ${brandLogo(comp, 'brand-logo')}
        <span class="brand-txt"><b>${e(C.companyName(s))}</b><small>${e(C.companyTagline(s))}</small></span>
      </button>
      <button type="button" class="btn btn-primary btn-block side-new" onclick="LP.app.go('#/orcamento/novo')">${ico('plus', 17)} Novo orçamento</button>
      <nav class="side-nav" aria-label="Seções do app">
        ${groups.map((g) => `
          <div class="side-group">
            <div class="side-group-title">${g.title}</div>
            ${g.items.map((it) => `
              <button type="button" class="side-item ${active === it.id ? 'on' : ''}" onclick="LP.app.go('${it.route}')" ${active === it.id ? 'aria-current="page"' : ''}>
                <span class="side-ic">${ico(it.icon, 18)}</span><span class="side-lb">${e(it.label)}</span>
                ${it.badge ? `<em class="side-badge ${it.cls || ''}">${it.badge}</em>` : ''}
              </button>`).join('')}
          </div>`).join('')}
      </nav>
      <div class="side-foot">
        <button type="button" class="side-pro ${licTone}" onclick="LP.app.go('#/config')" title="Ver licença em Configurações">
          <span class="side-pro-ic">${ico(licIcon, 15)}</span>
          <span><b>${e(lic.label)}</b><small>${e(licSub)}</small></span>
        </button>
        <div class="side-ver">v1.1 · funciona offline</div>
      </div>`;
  }

  function topbarHTML(title, s) {
    const comp = s.settings.company || {};
    const compName = C.companyName(s);
    const alerts = C.alerts(s);
    const dark = U.isDark();
    const hasPin = !!s.settings.pin;
    const logo = comp.logo ? `<span class="topbar-avatar has-img"><img src="${e(comp.logo)}" alt=""></span>` : `<span class="topbar-avatar">${e(U.initials(compName))}</span>`;
    return `
      <div class="topbar-lead">
        <button type="button" class="avatar-btn" onclick="LP.app.openMoreSheet()" aria-label="Abrir menu" title="Menu">${logo}</button>
        <div class="topbar-title"><small>${e(compName)}</small><b>${e(title)}</b></div>
      </div>
      <button type="button" class="topbar-search" onclick="LP.app.openSearch()" aria-label="Busca rápida">
        ${ico('search', 16)}<span class="ts-ph">Buscar cliente, placa, OS, insumo...</span><kbd>Ctrl K</kbd>
      </button>
      <div class="topbar-actions">
        <button type="button" class="icon-btn topbar-only-mobile" onclick="LP.app.openSearch()" aria-label="Buscar" title="Buscar (Ctrl K)">${ico('search', 19)}</button>
        <button type="button" class="icon-btn ${alerts.length ? 'has-alert' : ''}" onclick="LP.app.toggleAlerts()" aria-label="Alertas da oficina" title="Alertas da oficina">${ico('bell', 19)}${alerts.length ? `<span class="bell-badge">${alerts.length}</span>` : ''}</button>
        <button type="button" class="icon-btn hide-xs" onclick="LP.app.toggleTheme()" aria-label="Alternar tema" title="${dark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}">${ico(dark ? 'sun' : 'moon', 19)}</button>
        <button type="button" class="icon-btn hide-sm" onclick="LP.app.installApp()" aria-label="Instalar aplicativo" title="Instalar aplicativo">${ico('download', 19)}</button>
        ${hasPin ? `<button type="button" class="icon-btn hide-sm" onclick="LP.actions.lockApp()" aria-label="Bloquear aplicativo" title="Bloquear aplicativo">${ico('lock', 18)}</button>` : ''}
        <button type="button" class="icon-btn topbar-more" onclick="LP.app.openMoreSheet()" aria-label="Mais opções" title="Mais">${ico('more', 20)}</button>
      </div>`;
  }

  function bottomNavHTML(active) {
    const moreOn = ['clientes', 'veiculos', 'estoque', 'catalogo', 'agenda', 'relatorios', 'config'].includes(active);
    return `
      <button type="button" class="bn-item ${active === 'inicio' ? 'on' : ''}" onclick="LP.app.go('#/inicio')"><span class="bn-ic">${ico('home', 21)}</span><small>Início</small></button>
      <button type="button" class="bn-item ${active === 'servicos' ? 'on' : ''}" onclick="LP.app.go('#/servicos')"><span class="bn-ic">${ico('file', 21)}</span><small>Orçam.</small></button>
      <span class="bn-gap" aria-hidden="true"></span>
      <button type="button" class="bn-item ${active === 'patio' ? 'on' : ''}" onclick="LP.app.go('#/patio')"><span class="bn-ic">${ico('kanban', 21)}</span><small>Pátio</small></button>
      <button type="button" class="bn-item ${active === 'financeiro' ? 'on' : ''}" onclick="LP.app.go('#/financeiro')"><span class="bn-ic">${ico('wallet', 21)}</span><small>Financeiro</small></button>
      <button type="button" class="bn-item ${moreOn ? 'on' : ''}" onclick="LP.app.openMoreSheet()"><span class="bn-ic">${ico('grid', 21)}</span><small>Mais</small></button>`;
  }

  function renderShell(res) {
    if (!res || res.name === 'approval') return;
    const s = LP.store.state;
    const active = ACTIVE_MAP[res.name] || 'inicio';
    const title = pageTitle(res);
    const side = byId('sidebar');
    if (side) side.innerHTML = sidebarHTML(active, s);
    const top = byId('topbar');
    if (top) top.innerHTML = topbarHTML(title, s);
    const bn = byId('bottom-nav');
    if (bn) bn.innerHTML = bottomNavHTML(active);
    document.title = `${title} · ${C.companyName(s)}`;
  }

  /* ============================================================
   *  TEMA / ONLINE
   * ============================================================ */
  app.applyTheme = function () {
    const st = LP.store.state;
    const pref = (st && st.settings && st.settings.theme) || 'auto';
    let dark = pref === 'dark';
    if (pref === 'auto') {
      try { dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (err) { dark = false; }
    }
    const resolved = dark ? 'dark' : 'light';
    app.resolvedTheme = resolved;
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0f151c' : '#ffffff');
  };

  app.toggleTheme = function () {
    const cur = app.resolvedTheme || (U.isDark() ? 'dark' : 'light');
    LP.actions.setTheme(cur === 'dark' ? 'light' : 'dark');
  };

  function themeLabel(s) {
    const t = (s.settings && s.settings.theme) || 'auto';
    return t === 'light' ? 'Claro' : t === 'dark' ? 'Escuro' : 'Automático (segue o aparelho)';
  }

  function updateOnline(notify) {
    const online = navigator.onLine !== false;
    document.body.classList.toggle('is-offline', !online);
    const bar = byId('offline-bar');
    if (bar) bar.classList.toggle('show', !online);
    if (notify) {
      toast(online ? 'Conexão restabelecida.' : 'Você está offline — tudo continua funcionando normalmente.', online ? 'ok' : 'info', 3000);
    }
  }

  /* ============================================================
   *  RENDER / REFRESH / NAVEGAÇÃO
   * ============================================================ */
  function captureFocus() {
    const el = document.activeElement;
    if (!el || !el.id) return null;
    const out = { id: el.id, start: null, end: null };
    try {
      if (typeof el.selectionStart === 'number') { out.start = el.selectionStart; out.end = el.selectionEnd; }
    } catch (err) { /* ignora */ }
    return out;
  }

  function restoreFocus(f) {
    if (!f || !f.id) return;
    const el = byId(f.id);
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch (err) { try { el.focus(); } catch (e2) { /* ignora */ } }
    if (f.start != null) {
      try { el.setSelectionRange(f.start, f.end == null ? f.start : f.end); } catch (err) { /* ignora */ }
    }
  }

  function closeOverlays() {
    try { LP.ui.closeLightbox(); } catch (err) { /* ignora */ }
    if (LP.ui._confirmResolve) { try { LP.ui._confirmAnswer(false); } catch (err) { /* ignora */ } }
    try { if (LP.ui._sheetOpts) LP.ui.closeSheet(); } catch (err) { /* ignora */ }
    const mr = byId('modal-root');
    if (mr) mr.innerHTML = '';
    document.body.classList.remove('no-scroll');
  }

  function missingJobHTML() {
    return `<div class="page"><div class="empty">
      <div class="empty-ic">${ico('alert', 26)}</div>
      <h4>Registro não encontrado</h4>
      <p>O orçamento/OS que você tentou abrir não existe mais neste aparelho.</p>
      <button type="button" class="btn btn-primary" onclick="LP.app.go('#/servicos')">${ico('chevronLeft', 16)} Voltar para Orçamentos</button>
    </div></div>`;
  }

  function errorHTML(err) {
    return `<div class="page"><div class="empty">
      <div class="empty-ic">${ico('alert', 26)}</div>
      <h4>Não foi possível abrir esta tela</h4>
      <p>${e(err && err.message ? err.message : 'Erro inesperado.')}</p>
      <button type="button" class="btn btn-primary" onclick="LP.app.go('#/inicio')">${ico('home', 16)} Ir para o início</button>
    </div></div>`;
  }

  app.render = function (opts) {
    opts = opts || {};
    const res = routeFromHash();
    app.route = res;
    const view = byId('view');
    if (res.name === 'approval') {
      document.body.classList.add('public-mode');
      document.body.classList.remove('route-editor');
      if (opts.closeOverlays) closeOverlays();
      LP.views.approval(res.params || {}, res.query || {});
      if (!opts.keepScroll) window.scrollTo(0, 0);
      return;
    }
    document.body.classList.remove('public-mode');
    const ar = byId('approval-root');
    if (ar && ar.children.length) ar.innerHTML = '';
    document.body.dataset.route = res.name;
    document.body.classList.toggle('route-editor', res.name === 'jobEditor');
    if (opts.closeOverlays) closeOverlays();

    if (res.name === 'jobs') {
      const f = res.query && res.query.f;
      const valid = f && (LP.views.JOB_FILTERS || []).some((x) => x.id === f);
      if (valid) app.ui.jobsFilter = f;
      else if (opts.closeOverlays) app.ui.jobsFilter = 'todos';
    }

    let missing = false;
    let licenseBlocked = false;
    if (res.name === 'jobEditor') {
      const key = res.param === 'novo' ? 'novo' : res.param;
      if (key === 'novo' && LP.store && typeof LP.store.isCreationBlocked === 'function' && LP.store.isCreationBlocked()) {
        // Bloqueio suave: novo orçamento/OS fica indisponível, mas a navegação e os registros antigos seguem livres.
        licenseBlocked = true;
        LP.editor = null;
        LP.editorKey = null;
        if (LP.pendingEditor) LP.pendingEditor = null;
        document.body.classList.remove('route-editor');
      } else if (!LP.editor || LP.editorKey !== key) {
        try { if (!LP.actions.initEditor(key)) missing = true; } catch (err) { console.error(err); missing = true; }
      }
    }

    if (!view) return;
    try {
      if (!opts.keepShell) renderShell(res);
      switch (res.name) {
        case 'dashboard': LP.views.dashboard(); break;
        case 'jobs': LP.views.jobs(); break;
        case 'patio': LP.views.patio(); break;
        case 'jobDetail': LP.views.jobDetail(res.param); break;
        case 'jobEditor':
          if (licenseBlocked) view.innerHTML = LP.views.licenseBlocked();
          else if (missing) view.innerHTML = missingJobHTML();
          else LP.views.jobEditor(res.param === 'novo' ? 'novo' : res.param);
          break;
        case 'clients': LP.views.clients(); break;
        case 'vehicles': LP.views.vehicles(); break;
        case 'stock': LP.views.stock(); break;
        case 'catalog': LP.views.catalog(); break;
        case 'finance': LP.views.finance(); break;
        case 'reports': LP.views.reports(); break;
        case 'agenda': LP.views.agenda(); break;
        case 'settings': LP.views.settings(); break;
        default: LP.views.dashboard(); break;
      }
    } catch (err) {
      console.error('Erro ao renderizar a tela', err);
      view.innerHTML = errorHTML(err);
    }
    if (LP.actions && LP.actions.refreshBackupAlert) LP.actions.refreshBackupAlert();
    if (!opts.keepScroll) window.scrollTo(0, 0);
    if (opts.focus) restoreFocus(opts.focus);
  };

  app.refresh = function (opts) {
    if (opts && typeof opts !== 'object') opts = { keepScroll: true };
    opts = opts || { keepScroll: true };
    const keepScroll = opts.keepScroll !== false;
    const sy = window.scrollY || document.documentElement.scrollTop || window.pageYOffset || 0;
    const focus = opts.keepFocus === false ? null : captureFocus();
    app.render({
      keepScroll: true,
      keepShell: !!opts.keepShell,
      focus,
      closeOverlays: false
    });
    if (keepScroll) window.scrollTo(0, sy);
    else window.scrollTo(0, 0);
  };

  app.go = function (hash) {
    if (!hash) return;
    let h = String(hash);
    if (h.charAt(0) !== '#') h = '#' + h;
    // Bloqueio suave da licença: criar novo orçamento/OS é interceptado sem sair da tela atual.
    if (/#\/orcamento\/novo\/?(?:\?|$)/.test(h) && LP.store && typeof LP.store.isCreationBlocked === 'function' && LP.store.isCreationBlocked()) {
      if (location.hash === h && app.ready) app.render({ closeOverlays: true, keepScroll: false });
      app.showLicenseBlock();
      return;
    }
    if (location.hash === h) {
      if (app.ready) app.render({ closeOverlays: true, keepScroll: false });
      return;
    }
    location.hash = h;
  };

  // Módulo 3 — alterna o filtro rápido "Aguardando Peça / Aprovação" do painel inicial.
  app.toggleGargalo = function (force) {
    if (!app.ui) app.ui = {};
    const cur = !!app.ui.dashboardGargalo;
    app.ui.dashboardGargalo = typeof force === 'boolean' ? force : !cur;
    if (app.route && app.route.name === 'dashboard') app.refresh({ keepScroll: false });
    else app.go('#/inicio');
  };

  // Licença expirada: janela com orientação + ativação + backup, sem tirar o acesso aos dados.
  app.showLicenseBlock = function () {
    const s = LP.store.state;
    const lic = LP.store.licenseStatus(s);
    const deviceId = LP.store.getDeviceId();
    const body = `
      <div class="lb-sheet">
        <div class="lb-sheet-head">
          <span class="lb-sheet-ic">${ico(lic.kind === 'vitalicia' ? 'crown' : 'lock', 22)}</span>
          <div>
            <b>${e(lic.label)}</b>
            <small>${e(lic.detail)}</small>
          </div>
        </div>
        <div class="lb-device">
          <span>Código deste Aparelho: <b>${e(deviceId)}</b></span>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.copyDeviceId()" title="Copiar código deste aparelho" aria-label="Copiar código deste aparelho">${ico('copy', 14)} Copiar</button>
        </div>
        <div class="lb-note">
          <b>${ico('info', 15)} O que continua liberado</b>
          <ul>
            <li>Consultar orçamentos, OS, clientes, veículos, pátio, estoque e financeiro;</li>
            <li>Imprimir e baixar PDFs e recibos dos registros existentes;</li>
            <li>Exportar o backup completo em <b>.json</b> e importar backups.</li>
          </ul>
        </div>
        <div class="lb-form">
          <div class="field">
            <label for="license-block-key">Chave de ativação</label>
            <div class="license-input-row">
              <input class="input license-input" id="license-block-key" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="OFICINA-AAAA-MM-${e(deviceId)}-HASH" value="${e(lic.key || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();LP.actions.activateLicense('license-block-key');}">
              <button type="button" class="btn btn-primary" onclick="LP.actions.activateLicense('license-block-key')">${ico('shield', 16)} Ativar licença</button>
            </div>
            <small class="field-hint">Cole a chave gerada para este aparelho: OFICINA-AAAA-MM-${e(deviceId)}-HASH (mensal, vale até o fim do mês indicado) ou OFICINA-VITALICIA-${e(deviceId)}-HASH (vitalícia, não expira). Chaves de outro aparelho são recusadas.</small>
          </div>
        </div>
      </div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.actions.backupExport()">${ico('download', 15)} Exportar backup (.json)</button>
      <button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet();LP.app.go('#/config')">${ico('settings', 15)} Configurações</button>`;
    LP.ui.sheet({ title: 'Criação de novos orçamentos bloqueada', subtitle: 'Modo consulta liberado · seus dados estão seguros', body, footer, className: 'sheet-license-block' });
  };

  app.afterDataChange = function () {
    try { closeOverlays(); } catch (err) { /* ignora */ }
    LP.editor = null;
    LP.editorKey = null;
    LP.pendingEditor = null;
    app.ui.detailJobId = '';
    app.approval = LP.app.approval = { key: '', payload: null, step: 'view', result: null };
    app.applyTheme();
    app.render({ closeOverlays: false, keepScroll: false });
  };

  function onRouteChange() {
    if (!app.ready) return;
    app.render({ closeOverlays: true, keepScroll: false });
  }

  /* Filtros com debounce preservando foco e posição do cursor */
  app.onFilterInput = function (key, value, inputId) {
    if (!app.ui.q) app.ui.q = {};
    app.ui.q[key] = String(value == null ? '' : value);
    clearTimeout(app._filterTimer);
    const apply = () => {
      app.refresh({ keepScroll: true, keepShell: true, keepFocus: true });
      if (inputId) {
        const el = byId(inputId);
        if (el && document.activeElement !== el) {
          try { el.focus({ preventScroll: true }); } catch (err) { /* ignora */ }
        }
      }
    };
    app._filterTimer = setTimeout(apply, 170);
  };

  /* ============================================================
   *  BUSCA GLOBAL
   * ============================================================ */
  app.openSearch = function () {
    app._searchQ = '';
    const body = `
      <div class="gsearch-field">
        ${ico('search', 18)}
        <input id="global-search" type="search" inputmode="search" autocomplete="off" spellcheck="false"
          placeholder="Nome, placa, telefone, nº da OS, insumo, serviço..." oninput="LP.app.searchInput(this.value)">
      </div>
      <div id="gsearch-results" class="gsearch-results"></div>`;
    LP.ui.sheet({
      title: 'Busca rápida', subtitle: 'Clientes, veículos, orçamentos/OS, insumos e serviços',
      className: 'sheet-search', body,
      onOpen() {
        app.renderSearchResults('');
        const el = byId('global-search');
        if (el) el.focus();
      }
    });
  };

  app.searchInput = function (v) {
    app._searchQ = String(v == null ? '' : v);
    app.renderSearchResults(app._searchQ);
  };

  app.renderSearchResults = function (q) {
    const box = byId('gsearch-results');
    if (!box) return;
    const s = LP.store.state;
    const qi = String(q == null ? '' : q).trim();

    const jobRow = (j) => {
      const c = C.clientOf(s, j.clientId);
      const v = C.vehicleOf(s, j.vehicleId);
      const total = C.jobTotals(j).total;
      const sub = [v.model, v.plate ? U.fmtPlate(v.plate) : '', C.statusMeta(j.status).label].filter(Boolean).join(' · ');
      return `<button type="button" class="gs-item" onclick="LP.actions.searchOpen('job','${e(j.id)}')">
        <span class="gs-ic">${ico(C.isShopStatus(j.status) ? 'wrench' : 'file', 17)}</span>
        <span class="gs-tx"><b>${e(C.jobDocShort(j))} nº ${e(j.number)} · ${e(c.name || 'Sem cliente')}</b><small>${e(sub)}</small></span>
        <span class="gs-end">${U.BRL(total)}</span>
      </button>`;
    };

    if (!qi) {
      const recent = U.sortBy(s.jobs || [], (j) => -Number(j.number || 0)).slice(0, 4);
      box.innerHTML = `
        <div class="gs-quick">
          <button type="button" class="gs-quick-btn" onclick="LP.ui.closeSheet();LP.app.go('#/orcamento/novo')">${ico('plus', 16)}<span>Novo orçamento</span></button>
          <button type="button" class="gs-quick-btn" onclick="LP.ui.closeSheet();LP.actions.clientForm(null,'')">${ico('userPlus', 16)}<span>Novo cliente</span></button>
          <button type="button" class="gs-quick-btn" onclick="LP.ui.closeSheet();LP.actions.vehicleForm(null,'')">${ico('car', 16)}<span>Novo veículo</span></button>
          <button type="button" class="gs-quick-btn" onclick="LP.ui.closeSheet();LP.actions.productForm(null)">${ico('package', 16)}<span>Novo insumo</span></button>
        </div>
        ${recent.length ? `<div class="gs-group"><div class="gs-head">${ico('history', 13)} Últimos registros</div>${recent.map(jobRow).join('')}</div>` : ''}
        <p class="gs-tip">${ico('info', 13)} Digite para buscar por nome, telefone, placa, nº da OS, serviço ou insumo.</p>`;
      return;
    }

    const match = (parts) => U.matches(parts.filter((x) => x != null && x !== '').join(' '), qi);
    const qDig = U.digits(qi);
    const jobs = (s.jobs || []).filter((j) => {
      const c = C.clientOf(s, j.clientId);
      const v = C.vehicleOf(s, j.vehicleId);
      return match([j.number, 'os ' + j.number, 'orcamento ' + j.number, c.name, c.phone, U.digits(c.phone), v.brand, v.model, v.plate, U.fmtPlate(v.plate), v.color, j.complaint, j.notes, C.statusMeta(j.status).label, C.jobDocTitle(j)])
        || (qDig.length >= 3 && U.digits(c.phone).includes(qDig));
    }).sort((a, b) => Number(b.number) - Number(a.number)).slice(0, 5);

    const clients = (s.clients || []).filter((c) => {
      return match([c.name, c.phone, U.digits(c.phone), c.email, c.doc, c.city, c.notes]) || (qDig.length >= 3 && U.digits(c.phone).includes(qDig));
    }).slice(0, 4);

    const vehicles = (s.vehicles || []).filter((v) => {
      const c = C.clientOf(s, v.clientId);
      return match([v.brand, v.model, v.plate, U.fmtPlate(v.plate), v.color, v.year, c.name]);
    }).slice(0, 4);

    const products = (s.products || []).filter((p) => p.active !== false && match([p.name, p.category, p.supplier, p.sku, p.location])).slice(0, 4);
    const services = (s.catalog || []).filter((sv) => sv.active !== false && match([sv.name, sv.category, sv.description])).slice(0, 4);

    let html = '';
    if (jobs.length) html += `<div class="gs-group"><div class="gs-head">${ico('file', 13)} Orçamentos e OS</div>${jobs.map(jobRow).join('')}</div>`;
    if (clients.length) html += `<div class="gs-group"><div class="gs-head">${ico('users', 13)} Clientes</div>${clients.map((c) => `
      <button type="button" class="gs-item" onclick="LP.actions.searchOpen('client','${e(c.id)}')">
        ${LP.ui.avatar(c.name, 30)}
        <span class="gs-tx"><b>${e(c.name)}</b><small>${e([c.phone, c.city].filter(Boolean).join(' · ') || 'Sem telefone cadastrado')}</small></span>
        ${ico('chevronRight', 15)}
      </button>`).join('')}</div>`;
    if (vehicles.length) html += `<div class="gs-group"><div class="gs-head">${ico('car', 13)} Veículos</div>${vehicles.map((v) => {
      const c = C.clientOf(s, v.clientId);
      return `<button type="button" class="gs-item" onclick="LP.actions.searchOpen('vehicle','${e(v.id)}')">
        <span class="gs-ic">${ico('car', 17)}</span>
        <span class="gs-tx"><b>${e(((v.brand ? v.brand + ' ' : '') + (v.model || 'Veículo')).trim())} ${e(v.year || '')}</b><small>${e(c.name || 'Sem proprietário')}${v.color ? ' · ' + e(v.color) : ''}</small></span>
        <span class="gs-end">${LP.ui.plateChip(v.plate)}</span>
      </button>`;
    }).join('')}</div>`;
    if (products.length) html += `<div class="gs-group"><div class="gs-head">${ico('package', 13)} Insumos e produtos</div>${products.map((p) => {
      const low = U.num(p.qty) <= U.num(p.min);
      return `<button type="button" class="gs-item" onclick="LP.actions.searchOpen('product','${e(p.id)}')">
        <span class="gs-ic">${ico('box', 17)}</span>
        <span class="gs-tx"><b>${e(p.name)}</b><small>${U.n1(p.qty)} ${e(p.unit || 'un')} em estoque${low ? ' · estoque baixo' : ''}</small></span>
        <span class="gs-end">${U.BRL(p.price)}</span>
      </button>`;
    }).join('')}</div>`;
    if (services.length) html += `<div class="gs-group"><div class="gs-head">${ico('sparkles', 13)} Serviços do catálogo</div>${services.map((sv) => `
      <button type="button" class="gs-item" onclick="LP.actions.searchOpen('service','${e(sv.id)}')">
        <span class="gs-ic">${ico('wrench', 17)}</span>
        <span class="gs-tx"><b>${e(sv.name)}</b><small>${e(sv.category || 'Serviço')} · ${e(sv.description || '')}</small></span>
        <span class="gs-end">${U.BRL(sv.price)}</span>
      </button>`).join('')}</div>`;

    box.innerHTML = html || `<div class="gs-empty">${ico('search', 26)}<b>Nada encontrado</b><p>Tente outro nome, placa, telefone ou número de OS.</p></div>`;
  };

  /* ============================================================
   *  ALERTAS / MENU "MAIS"
   * ============================================================ */
  app.toggleAlerts = function () {
    const s = LP.store.state;
    const alerts = C.alerts(s);
    let body;
    if (!alerts.length) {
      body = `<div class="alerts-empty"><div class="al-ok">${ico('checkCircle', 30)}</div>
        <b>Tudo em ordem por aqui</b><p>Nenhum orçamento aguardando, entrega atrasada, estoque baixo ou pagamento em aberto.</p></div>`;
    } else {
      body = `<div class="alert-list">${alerts.map((a) => `
        <button type="button" class="alert-row tone-${e(a.tone)}" onclick="LP.ui.closeSheet();LP.app.go('${e(a.go)}')">
          <span class="al-ic">${ico(a.icon, 19)}</span>
          <span class="al-tx"><b>${e(a.title)}</b><small>${e(a.sub)}</small></span>
          <span class="al-count">${a.count}</span>
        </button>`).join('')}</div>`;
    }
    LP.ui.sheet({ title: 'Alertas da oficina', subtitle: alerts.length ? `${alerts.length} ponto${alerts.length > 1 ? 's' : ''} de atenção` : 'Nenhum ponto de atenção', body, className: 'sheet-alerts' });
  };

  app.openMoreSheet = function () {
    const s = LP.store.state;
    const comp = s.settings.company || {};
    const compName = C.companyName(s);
    const hasPin = !!s.settings.pin;
    const standalone = isStandalone();
    const lic = LP.store.licenseStatus(s);
    const licSub = lic.blocked
      ? 'Criação de novos orçamentos bloqueada'
      : lic.status === 'trial'
        ? `Modo Avaliação · ${lic.daysLeft} ${lic.daysLeft === 1 ? 'dia restante' : 'dias restantes'}`
        : lic.kind === 'vitalicia'
          ? 'Todos os recursos liberados para sempre'
          : 'Todos os recursos liberados até o fim do mês';
    const logo = comp.logo ? `<img src="${e(comp.logo)}" alt="">` : e(U.initials(compName));
    const tiles = [
      ['#/clientes', 'Clientes', 'users'], ['#/veiculos', 'Veículos', 'car'],
      ['#/estoque', 'Estoque', 'package'], ['#/catalogo', 'Catálogo', 'sparkles'],
      ['#/agenda', 'Agenda', 'calendar'], ['#/financeiro', 'Financeiro', 'wallet'],
      ['#/relatorios', 'Relatórios', 'chart'], ['#/config', 'Config.', 'settings']
    ];
    const row = (iconName, title, sub, action) => `<button type="button" class="menu-row" onclick="${action}">
      <span class="menu-ic">${ico(iconName, 18)}</span>
      <span class="menu-tx"><b>${e(title)}</b><small>${e(sub)}</small></span>
      ${ico('chevronRight', 16)}
    </button>`;
    const dark = U.isDark();
    const body = `
      <div class="more-profile">
        <span class="more-av ${comp.logo ? 'has-img' : ''}">${logo}</span>
        <div class="more-id"><b>${e(compName)}</b><small>${ico(lic.kind === 'vitalicia' ? 'crown' : lic.blocked ? 'lock' : 'shield', 12)} ${e(licSub)}</small></div>
      </div>
      <div class="more-grid">
        ${tiles.map(([h, label, ic]) => `<button type="button" class="more-tile" onclick="LP.ui.closeSheet();LP.app.go('${h}')"><span>${ico(ic, 20)}</span><small>${label}</small></button>`).join('')}
      </div>
      <div class="menu-list">
        ${row('search', 'Busca rápida', 'Clientes, veículos, OS, insumos e serviços', 'LP.ui.closeSheet();LP.app.openSearch()')}
        ${row(lic.blocked ? 'lock' : 'shield', lic.label, licSub, "LP.ui.closeSheet();LP.app.go('#/config')")}
        ${row(dark ? 'sun' : 'moon', dark ? 'Tema claro' : 'Tema escuro', `Tema atual: ${themeLabel(s)}`, 'LP.ui.closeSheet();LP.app.toggleTheme()')}
        ${!standalone ? row('download', 'Instalar aplicativo', 'Ícone na tela inicial e uso offline', 'LP.ui.closeSheet();LP.app.installApp()') : ''}
        ${hasPin
          ? row('lock', 'Bloquear aplicativo', 'Pedir o PIN de 4 dígitos para entrar', 'LP.ui.closeSheet();LP.actions.lockApp()')
          : row('shield', 'Proteger com PIN', 'Configure em Configurações → Segurança', "LP.ui.closeSheet();LP.app.go('#/config')")}
      </div>
      <p class="more-foot">${e(compName)} · os dados ficam somente neste aparelho.</p>`;
    LP.ui.sheet({ title: 'Menu', subtitle: 'Todas as áreas do aplicativo', body, className: 'sheet-more' });
  };

  /* ============================================================
   *  INSTALAÇÃO (PWA)
   * ============================================================ */
  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    } catch (err) { return false; }
  }

  app.openInstallHelp = function () {
    const online = navigator.onLine !== false;
    const swReady = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const standalone = isStandalone();
    const st = LP.store.state || {};
    const comp = (st.settings && st.settings.company) || {};
    const compName = C.companyName(st);
    const body = `
      <div class="install-help">
        <div class="ih-hero">
          <span class="ih-icon ${comp.logo ? 'has-img' : ''}">${comp.logo ? `<img src="${e(comp.logo)}" alt="">` : e(U.initials(compName))}</span>
          <div><b>Leve ${e(compName)} no bolso</b><p>Instalado, o app abre em tela cheia, com ícone próprio, e continua funcionando sem internet.</p></div>
        </div>
        <div class="ih-status">
          <span class="pill ${online ? 'paid' : 'unpaid'}">${online ? 'Online' : 'Offline'}</span>
          <span class="pill ${swReady ? 'paid' : 'neutral'}">${swReady ? 'Pronto para uso offline' : 'Offline ativa no 1º acesso'}</span>
          ${standalone ? '<span class="pill paid">App instalado</span>' : ''}
        </div>
        <div class="ih-steps">
          <div class="ih-item">
            <div class="ih-os">${ico('phone', 18)} Android · Chrome / Edge</div>
            <ol>
              <li>Abra o menu <b>⋮</b> do navegador.</li>
              <li>Toque em <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</li>
              <li>Confirme <b>Instalar</b>. O aplicativo vira um app.</li>
            </ol>
          </div>
          <div class="ih-item">
            <div class="ih-os">${ico('share', 18)} iPhone / iPad · Safari</div>
            <ol>
              <li>Toque em <b>Compartilhar</b> (quadrado com a seta).</li>
              <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
              <li>Toque em <b>Adicionar</b>. Pronto!</li>
            </ol>
          </div>
          <div class="ih-item">
            <div class="ih-os">${ico('download', 18)} Computador · Chrome / Edge</div>
            <ol>
              <li>Clique no ícone de instalação na barra de endereço (ou menu <b>⋮ → Salvar e compartilhar → Instalar página como app</b>).</li>
              <li>O app abre em janela própria e fica no menu Iniciar / Dock.</li>
            </ol>
          </div>
        </div>
        <div class="hint-line">${ico('info', 14)} O modo offline é ativado no primeiro acesso pela internet: o service worker guarda o app no aparelho. Se publicar o app num endereço público (ex.: GitHub Pages), os links de aprovação e o QR Code passam a funcionar em qualquer celular.</div>
      </div>`;
    const footer = `<button type="button" class="btn btn-soft" onclick="LP.ui.closeSheet()">Fechar</button>
      ${app.deferredPrompt && !standalone ? `<button type="button" class="btn btn-primary" onclick="LP.ui.closeSheet();LP.app.installApp()">${ico('download', 16)} Instalar agora</button>` : ''}`;
    LP.ui.sheet({ title: 'Instalar aplicativo', subtitle: 'No celular ou no computador', body, footer, className: 'sheet-install' });
  };

  app.installApp = async function () {
    if (isStandalone()) { toast('Você já está usando o aplicativo instalado. Tudo certo!', 'ok', 3400); return; }
    const ev = app.deferredPrompt;
    if (ev) {
      app.deferredPrompt = null;
      try {
        ev.prompt();
        const choice = await ev.userChoice;
        if (choice && choice.outcome === 'accepted') toast('Instalando o aplicativo... O ícone aparece na tela inicial.', 'ok', 4200);
        else toast('Instalação cancelada. Você pode instalar depois pelo menu do navegador.', 'info', 3600);
      } catch (err) {
        console.warn(err);
        app.openInstallHelp();
      }
      return;
    }
    app.openInstallHelp();
  };

  /* ============================================================
   *  TELA DE BLOQUEIO (PIN)
   * ============================================================ */
  app.updateLockDots = function () {
    const box = byId('lock-dots');
    if (!box) return;
    const n = (app._lockInput || '').length;
    box.classList.remove('err');
    box.innerHTML = [0, 1, 2, 3].map((i) => `<span class="lock-dot ${i < n ? 'on' : ''}"></span>`).join('');
  };

  app.lockKey = function (k) {
    if (!app.lockVisible) return;
    if (app._lockChecking) return;
    const cur = app._lockInput || '';
    if (k === 'c' || k === 'clear') app._lockInput = '';
    else if (k === 'del' || k === 'back') app._lockInput = cur.slice(0, -1);
    else if (/^\d$/.test(String(k)) && cur.length < 4) app._lockInput = cur + String(k);
    app.updateLockDots();
    if ((app._lockInput || '').length === 4) {
      app._lockChecking = true;
      setTimeout(() => { app.checkLock(); }, 130);
    }
  };

  app.checkLock = function () {
    app._lockChecking = false;
    if (!app.lockVisible) return;
    const s = LP.store.state;
    const stored = String((s && s.settings && s.settings.pin) || '');
    const input = app._lockInput || '';
    if (stored && input === stored) {
      app.hideLock();
      toast('Desbloqueado. Bom trabalho!', 'ok', 2200);
      return;
    }
    const dots = byId('lock-dots');
    if (dots) dots.classList.add('err');
    try { if (navigator.vibrate) navigator.vibrate(80); } catch (err) { /* ignora */ }
    toast('PIN incorreto. Tente novamente.', 'error', 2200);
    setTimeout(() => {
      app._lockInput = '';
      app._lockChecking = false;
      app.updateLockDots();
    }, 480);
  };

  app.showLock = function () {
    const s = LP.store.state;
    if (!s || !(s.settings && s.settings.pin)) return;
    const root = byId('lock-root');
    if (!root) return;
    const comp = s.settings.company || {};
    const compName = C.companyName(s);
    const logo = comp.logo ? `<span class="lock-logo has-img"><img src="${e(comp.logo)}" alt=""></span>` : `<span class="lock-logo">${e(U.initials(compName))}<i></i></span>`;
    app._lockInput = '';
    app._lockChecking = false;
    app.lockVisible = true;
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    root.innerHTML = `
      <div class="lock-screen" role="dialog" aria-modal="true" aria-label="Aplicativo bloqueado">
        <div class="lock-card">
          ${logo}
          <div class="lock-company">${e(compName)}</div>
          <div class="lock-badge">${ico('lock', 13)} App bloqueado</div>
          <div class="lock-dots" id="lock-dots" aria-live="polite"></div>
          <p class="lock-hint">Digite seu PIN de 4 dígitos</p>
          <div class="lock-pad">
            ${digits.map((n) => `<button type="button" class="lock-key" onclick="LP.app.lockKey('${n}')">${n}</button>`).join('')}
            <button type="button" class="lock-key ghost" onclick="LP.app.lockKey('c')" aria-label="Limpar">C</button>
            <button type="button" class="lock-key" onclick="LP.app.lockKey('0')">0</button>
            <button type="button" class="lock-key ghost" onclick="LP.app.lockKey('del')" aria-label="Apagar último dígito">⌫</button>
          </div>
          <p class="lock-forgot">${ico('info', 13)} Esqueceu o PIN? Por segurança ele não tem recuperação: os dados só podem ser acessados limpando os dados do navegador. Mantenha backups!</p>
        </div>
      </div>`;
    document.body.classList.add('locked');
    app.updateLockDots();
  };

  app.hideLock = function () {
    const root = byId('lock-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('locked');
    app.lockVisible = false;
    app._lockInput = '';
    app._lockChecking = false;
  };

  /* ============================================================
   *  EVENTOS GLOBAIS / BOOT
   * ============================================================ */
  function onKeydown(ev) {
    if (app.lockVisible) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (/^\d$/.test(ev.key)) { ev.preventDefault(); app.lockKey(ev.key); }
      else if (ev.key === 'Backspace') { ev.preventDefault(); app.lockKey('del'); }
      else if (ev.key === 'Escape') { ev.preventDefault(); }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault();
      app.openSearch();
      return;
    }
    if (ev.key === 'Escape') {
      const lb = byId('lightbox-root');
      if (lb && lb.children.length) { LP.ui.closeLightbox(); ev.preventDefault(); return; }
      if (LP.ui._confirmResolve) { LP.ui._confirmAnswer(false); ev.preventDefault(); return; }
      if (LP.ui._sheetOpts) { LP.ui.closeSheet(); ev.preventDefault(); return; }
    }
  }

  function bindMedia() {
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => {
        const st = LP.store.state;
        const pref = (st && st.settings && st.settings.theme) || 'auto';
        if (pref !== 'auto') return;
        app.applyTheme();
        if (app.ready) app.refresh({ keepScroll: true });
      };
      if (mq.addEventListener) mq.addEventListener('change', handler);
      else if (mq.addListener) mq.addListener(handler);
    } catch (err) { /* ignora */ }
  }

  function bindGlobalEvents() {
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('online', () => updateOnline(true));
    window.addEventListener('offline', () => updateOnline(true));
    window.addEventListener('beforeinstallprompt', (ev) => {
      try { ev.preventDefault(); } catch (err) { /* ignora */ }
      app.deferredPrompt = ev;
    });
    window.addEventListener('appinstalled', () => {
      app.deferredPrompt = null;
      toast('Aplicativo instalado! Procure o ícone na tela inicial.', 'ok', 4400);
    });
    bindMedia();
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    const doReg = () => {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        app.swReg = reg;
      }).catch((err) => { console.warn('Service worker não registrado:', err); });
    };
    if (document.readyState === 'complete') doReg();
    else window.addEventListener('load', doReg, { once: true });
  }

  async function boot() {
    app.ready = false;
    document.body.classList.remove('boot-pending');
    bindGlobalEvents();
    const fab = byId('fab');
    if (fab) fab.innerHTML = ico('plus', 26);

    // A interface aparece imediatamente; a leitura persistente ocorre em seguida.
    // Assim, uma operação lenta do navegador nunca mantém o splash sobre o app.
    if (!LP.store.state) {
      try { LP.store.state = LP.store.normalize({ settings: LP.defaults.defaultSettings() }); }
      catch (err) { console.error('Falha ao preparar estado temporário', err); }
    }
    const splash = byId('boot');
    if (splash) splash.remove();

    try {
      app.applyTheme();
      app.render({ closeOverlays: false, keepScroll: false });
      app.ready = true;
    } catch (err) {
      console.error('Falha na primeira renderização', err);
      const view = byId('view');
      if (view) view.innerHTML = errorHTML(err);
    }

    // A carga do banco é isolada e limitada. O app já não depende dela para mostrar a tela.
    try {
      await Promise.race([
        LP.store.load(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Tempo limite ao ler os dados locais. O aplicativo iniciou em modo temporário.')), 2600))
      ]);
      app.applyTheme();
      app.render({ closeOverlays: false, keepScroll: false });
      app.ready = true;
      document.body.classList.remove('boot-pending');
      if (LP.store.lastError) toast(LP.store.lastError, 'warn', 6500);
      if (LP.store.state.settings && LP.store.state.settings.pin) app.showLock();
    } catch (err) {
      console.error('Falha ao carregar os dados persistidos', err);
      LP.store.lastError = err && err.message ? err.message : 'Não foi possível ler os dados locais.';
      const view = byId('view');
      if (view && !app.ready) view.innerHTML = errorHTML(err);
      else toast('O aplicativo abriu sem conseguir ler o banco local. Não feche esta aba antes de verificar seus dados.', 'warn', 9000);
      app.ready = true;
      document.body.classList.remove('boot-pending');
    }

    if (typeof window.__LS_BOOT_FINISH__ === 'function') window.__LS_BOOT_FINISH__();
    updateOnline(false);
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
