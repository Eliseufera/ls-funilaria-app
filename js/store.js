/* ============================================================================
 * LICENÇA OFFLINE — CHAVES VINCULADAS AO APARELHO (CÓDIGO DE 4 CARACTERES)
 * ----------------------------------------------------------------------------
 * Tudo roda em JavaScript puro, sem servidor e sem internet.
 *
 * 1. Segredo fixo: constante LICENSE.SECRET (logo abaixo). Valor padrão:
 *    'LS-ELISEU-2026'. Troque antes de vender e use o mesmo valor no gerador
 *    (ferramentas/gerar-chaves.html).
 * 2. CÓDIGO DO APARELHO (Device ID): 4 letras/números maiúsculos únicos deste
 *    navegador (ex.: A8F2). É gerado automaticamente na primeira execução e
 *    salvo no localStorage em LICENSE.DEVICE_KEY. Aparece em Configurações >
 *    Licença como "Código deste Aparelho: A8F2" e pode ser copiado.
 * 3. Base da chave (tudo antes do hash), usando o CÓDIGO DO APARELHO:
 *      - mensal:    OFICINA-AAAA-MM-APARELHO
 *      - vitalícia: OFICINA-VITALICIA-APARELHO
 * 4. Hash = 6 primeiros caracteres de h.toString(36).toUpperCase().padStart(6, '0'),
 *    com h calculado em 32 bits sem sinal (djb2 com XOR) sobre SECRET + ':' + base:
 *      let h = 5381;
 *      for (const ch of (SECRET + ':' + base)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
 *      HASH = h.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
 * 5. Chave final = base + '-' + HASH:
 *      - mensal:    OFICINA-AAAA-MM-APARELHO-HASH   (vale até o último dia do mês AAAA-MM)
 *      - vitalícia: OFICINA-VITALICIA-APARELHO-HASH (nunca expira)
 *    A chave é aceita somente no aparelho cujo Código deste Aparelho seja
 *    exatamente o trecho APARELHO. Chaves geradas para outro código são recusadas.
 *
 * Exemplos com o SECRET padrão 'LS-ELISEU-2026' e aparelho A8F2:
 *      OFICINA-2026-12-A8F2-11P09H        (mês 2026-12)
 *      OFICINA-2027-01-A8F2-1C335G        (mês 2027-01)
 *      OFICINA-VITALICIA-A8F2-1C25J6      (vitalícia)
 *
 * Como gerar:
 *   - Console do navegador (com o app aberto):
 *       LP.store.getDeviceId()                         // ex.: "A8F2"
 *       LP.store.generateLicenseKey('2026-12', 'A8F2')
 *       LP.store.generateLicenseKey('VITALICIA', 'A8F2')
 *   - Ou abra ferramentas/gerar-chaves.html (gerador offline que acompanha o produto).
 *
 * Regras:
 *   - validarChave(chave) exige formato, hash e código do aparelho atual; retorna
 *     { valida, tipo, ano, mes }.
 *   - Sem chave válida: Modo Avaliação por LICENSE.TRIAL_DAYS dias (7), contados
 *     a partir de settings.license.trialStartedAt (gravado no primeiro uso).
 *   - Chave mensal expirada ou avaliação encerrada, com LICENSE.enforced = true:
 *     bloqueio suave — bloqueia APENAS criar novos orçamentos/OS (e duplicar).
 *     Consulta de orçamentos/OS antigos, PDFs, recibos e backup .json seguem liberados.
 *   - A chave ativada fica em settings.license.key; backups antigos sem licença
 *     preservam a licença já ativada neste aparelho ao serem importados. Chaves de
 *     outro aparelho não ativam este aparelho, mesmo vindas de um backup.
 * ========================================================================== */
/* LS — persistência (IndexedDB com fallback em localStorage) */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const DB_NAME = 'latariaprime';
  const DB_STORE = 'kv';
  const DB_KEY = 'state';
  const LS_KEY = 'latariaprime_state_v1';

  /* ---------- Licença offline (constantes e funções determinísticas) ---------- */
  const LICENSE = {
    enforced: true,                       // true = bloqueio suave quando avaliação/licença expira
    TRIAL_DAYS: 7,                        // dias de avaliação a partir do primeiro uso
    SECRET: 'LS-ELISEU-2026',             // segredo fixo — troque antes de vender (mantenha o gerador em sincronia)
    PREFIX: 'OFICINA',
    DEVICE_KEY: 'latariaprime_device_id'  // localStorage: código único de 4 caracteres deste navegador
  };

  let memoryDeviceId = '';

  function normalizeKey(key) {
    return String(key == null ? '' : key).trim().toUpperCase().replace(/\s+/g, '');
  }

  function normalizeDeviceId(code) {
    const s = String(code == null ? '' : code).trim().toUpperCase().replace(/\s+/g, '');
    return /^[A-Z0-9]{4}$/.test(s) ? s : '';
  }

  function readDeviceStorage() {
    try {
      if (typeof localStorage === 'undefined') return { ok: false, value: '' };
      return { ok: true, value: String(localStorage.getItem(LICENSE.DEVICE_KEY) || '') };
    } catch (e) { return { ok: false, value: '' }; }
  }

  function writeDeviceStorage(code) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LICENSE.DEVICE_KEY, code);
    } catch (e) { /* armazenamento indisponível: mantém o código em memória nesta sessão */ }
  }

  function makeDeviceId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const out = [];
    try {
      if (typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(4);
        crypto.getRandomValues(bytes);
        for (let i = 0; i < 4; i++) out.push(chars.charAt(bytes[i] % chars.length));
        return out.join('');
      }
    } catch (e) { /* usa Math.random como reserva */ }
    for (let i = 0; i < 4; i++) out.push(chars.charAt(Math.floor(Math.random() * chars.length)));
    return out.join('');
  }

  // Código único deste navegador (4 letras/números). Gera e salva no localStorage na primeira vez.
  function getDeviceId() {
    const stored = readDeviceStorage();
    const valid = normalizeDeviceId(stored.value);
    if (valid) {
      memoryDeviceId = valid;
      if (stored.value !== valid) writeDeviceStorage(valid);
      return valid;
    }
    if (!stored.ok && memoryDeviceId) return memoryDeviceId;
    if (!stored.value && memoryDeviceId) {
      if (stored.ok) writeDeviceStorage(memoryDeviceId);
      return memoryDeviceId;
    }
    const id = makeDeviceId();
    memoryDeviceId = id;
    if (stored.ok) writeDeviceStorage(id);
    return id;
  }

  // Hash djb2 com XOR (32 bits sem sinal): 6 caracteres em base 36 maiúsculo.
  function licenseHash(base) {
    let h = 5381;
    for (const ch of (LICENSE.SECRET + ':' + base)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
    return h.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  }

  function ymMonthYear(ym) {
    const p = String(ym || '').split('-');
    return p.length === 2 ? p[1] + '/' + p[0] : String(ym || '');
  }

  // Gera chave vinculada ao código do aparelho (4 letras/números):
  //   generateLicenseKey('2026-12', 'A8F2')   -> OFICINA-2026-12-A8F2-11P09H
  //   generateLicenseKey('VITALICIA', 'A8F2') -> OFICINA-VITALICIA-A8F2-1C25J6
  function generateLicenseKey(ymOrKind, device) {
    const raw = String(ymOrKind == null ? '' : ymOrKind).trim().toUpperCase();
    const dev = normalizeDeviceId(device);
    if (!dev) return '';
    if (['VITALICIA', 'VITALÍCIA', 'VITALICIO', 'VITALÍCIO'].includes(raw)) {
      const base = LICENSE.PREFIX + '-VITALICIA-' + dev;
      return base + '-' + licenseHash(base);
    }
    const m = raw.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
    if (!m) return '';
    const base = LICENSE.PREFIX + '-' + m[1] + '-' + m[2] + '-' + dev;
    return base + '-' + licenseHash(base);
  }

  // Confere estrutura + hash, sem ainda comparar com o aparelho atual.
  function inspectLicenseKey(chave) {
    const k = normalizeKey(chave);
    if (!k) return null;
    const parts = k.split('-');
    if (parts[0] !== LICENSE.PREFIX) return null;
    if (parts.some((p) => !/^[A-Z0-9]+$/.test(p))) return null;
    const base = parts.slice(0, -1).join('-');
    const hashRecebido = parts[parts.length - 1];
    const hashOk = hashRecebido === licenseHash(base);
    if (parts[1] === 'VITALICIA') {
      if (parts.length !== 4 || !/^[A-Z0-9]{4}$/.test(parts[2] || '')) return { hashOk, shapeOk: false };
      return { hashOk, shapeOk: true, kind: 'vitalicia', ym: '', device: parts[2], key: k };
    }
    if (parts.length !== 5 || !/^\d{4}$/.test(parts[1] || '') || !/^(0[1-9]|1[0-2])$/.test(parts[2] || '') || !/^[A-Z0-9]{4}$/.test(parts[3] || '')) {
      return { hashOk, shapeOk: false };
    }
    return { hashOk, shapeOk: true, kind: 'mensal', ym: parts[1] + '-' + parts[2], device: parts[3], key: k };
  }

  // Confere formato + hash + vínculo com o aparelho atual (não olha o calendário).
  // Retorno igual ao da função de referência: { valida, tipo, ano, mes } ou { valida: false }.
  function validarChave(chave) {
    const info = inspectLicenseKey(chave);
    if (!info || !info.shapeOk || !info.hashOk) return { valida: false };
    if (info.device !== getDeviceId()) return { valida: false };
    if (info.kind === 'vitalicia') return { valida: true, tipo: 'vitalicia' };
    return { valida: true, tipo: 'mensal', ano: Number(info.ym.slice(0, 4)), mes: Number(info.ym.slice(5, 7)) };
  }

  // Confere formato, hash e vínculo com o aparelho. Inclui o aparelho extraído da chave.
  function parseLicenseKey(key) {
    const r = validarChave(key);
    if (!r.valida) return null;
    const info = inspectLicenseKey(key);
    return { valid: true, kind: r.tipo, ym: info.ym, key: info.key, device: info.device, deviceId: info.device };
  }

  // Valida para ativação: formato, hash, aparelho atual e, se mensal, mês atual ou futuro.
  function validateLicenseKey(key) {
    const k = normalizeKey(key);
    if (!k) return { ok: false, reason: 'Informe a chave de ativação.' };
    if (!new RegExp('^' + LICENSE.PREFIX + '-(?:VITALICIA|\\d{4}-(?:0[1-9]|1[0-2]))-[A-Z0-9]{4}-[A-Z0-9]{6}$').test(k)) {
      return { ok: false, reason: 'Formato inválido. Use ' + LICENSE.PREFIX + '-AAAA-MM-APARELHO-HASH ou ' + LICENSE.PREFIX + '-VITALICIA-APARELHO-HASH (APARELHO = 4 letras/números, ex.: A8F2).' };
    }
    const info = inspectLicenseKey(k);
    if (!info || !info.shapeOk || !info.hashOk) return { ok: false, reason: 'Código de verificação incorreto. Confira a chave digitada.' };
    const currentDevice = getDeviceId();
    if (info.device !== currentDevice) {
      return { ok: false, reason: 'Esta chave foi gerada para o aparelho ' + info.device + ', mas o Código deste Aparelho é ' + currentDevice + '. Peça uma chave vinculada ao seu código.' };
    }
    if (info.kind === 'mensal' && info.ym < U.currentYM()) {
      return { ok: false, reason: 'Esta chave é de ' + U.ymLong(info.ym) + ', que já passou. Use uma chave do mês atual ou vitalícia.' };
    }
    return { ok: true, kind: info.kind, ym: info.ym, key: info.key, device: info.device, deviceId: info.device, monthLabel: info.ym ? U.ymLong(info.ym) : '' };
  }

  // Garante que o Código deste Aparelho já exista no localStorage assim que o app carrega.
  try { getDeviceId(); } catch (e) { /* nunca impede o app de abrir */ }

  // Situação atual da licença (não altera nada; pode ser chamada a qualquer momento).
  function licenseStatus(state) {
    const st = state || LP.store.state || {};
    const lic = (st.settings && st.settings.license) || {};
    const today = U.todayISO();
    const enforced = !!LICENSE.enforced;
    const monthLabel = ymMonthYear;
    const parsed = parseLicenseKey(lic.key);
    if (parsed && parsed.kind === 'vitalicia') {
      return {
        status: 'lifetime', active: true, blocked: false, label: 'Licença Vitalícia', badge: 'VITALÍCIA',
        detail: 'Licença vitalícia ativa neste aparelho. Todos os recursos estão liberados, sem mensalidade.',
        key: parsed.key, kind: 'vitalicia', ym: '', device: parsed.device, deviceId: parsed.device
      };
    }
    if (parsed && parsed.kind === 'mensal') {
      if (parsed.ym >= U.currentYM()) {
        return {
          status: 'active', active: true, blocked: false, label: 'Licença Ativa até ' + monthLabel(parsed.ym), badge: 'ATIVA',
          detail: 'Licença mensal ativa até o fim de ' + U.ymLong(parsed.ym) + ' (' + monthLabel(parsed.ym) + '). Todos os recursos estão liberados.',
          key: parsed.key, kind: 'mensal', ym: parsed.ym, until: monthLabel(parsed.ym), device: parsed.device, deviceId: parsed.device
        };
      }
      return {
        status: 'expired', active: false, blocked: enforced, label: 'Licença expirada', badge: 'EXPIRADA',
        detail: 'A licença mensal de ' + U.ymLong(parsed.ym) + ' expirou em ' + monthLabel(parsed.ym) + '. A criação de novos orçamentos e OS está bloqueada; consulta, PDFs e backup continuam liberados.',
        key: parsed.key, kind: 'mensal', ym: parsed.ym, device: parsed.device, deviceId: parsed.device
      };
    }
    // Sem chave válida: período de avaliação (trial) contado a partir do primeiro uso.
    const trialStart = /^\d{4}-\d{2}-\d{2}/.test(String(lic.trialStartedAt || '')) ? String(lic.trialStartedAt).slice(0, 10) : today;
    const used = Math.max(0, U.diffDays(trialStart, today));
    const daysLeft = Math.max(0, LICENSE.TRIAL_DAYS - used);
    const endsAt = U.addDays(trialStart, LICENSE.TRIAL_DAYS);
    if (daysLeft > 0) {
      return {
        status: 'trial', active: true, blocked: false, label: 'Modo Avaliação', badge: 'AVALIAÇÃO',
        detail: 'Período de avaliação: ' + daysLeft + (daysLeft === 1 ? ' dia restante' : ' dias restantes') + ' (válido até ' + U.fmtDate(endsAt) + ').',
        daysLeft, trialStartedAt: trialStart, endsAt, key: '', kind: '', device: '', deviceId: ''
      };
    }
    return {
      status: 'trial_expired', active: false, blocked: enforced, label: 'Avaliação encerrada', badge: 'EXPIRADA',
      detail: 'O período de avaliação de ' + LICENSE.TRIAL_DAYS + ' dias terminou em ' + U.fmtDate(endsAt) + '. A criação de novos orçamentos e OS está bloqueada; consulta, PDFs e backup continuam liberados.',
      daysLeft: 0, trialStartedAt: trialStart, endsAt, key: '', kind: '', device: '', deviceId: ''
    };
  }

  // Bloqueio suave: true apenas quando a licença/avaliação expirou e a trava está ligada.
  function isCreationBlocked(state) {
    if (!LICENSE.enforced) return false;
    return !!licenseStatus(state).blocked;
  }

  let dbPromise = null;
  let saveChain = Promise.resolve();
  let mode = 'idb';
  let knownRecordIds = null;
  let idbUnavailable = false;

  // Evita que um IndexedDB bloqueado deixe a tela de inicialização presa para sempre.
  function withTimeout(promise, ms, message) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message || 'tempo esgotado')), ms); })])
      .finally(() => clearTimeout(timer));
  }

  function recordIds(st) {
    const groups = ['jobs', 'clients', 'transactions'];
    const ids = new Set();
    groups.forEach((key) => (st && Array.isArray(st[key]) ? st[key] : []).forEach((item, i) => {
      const id = item && (item.id || item.number) || key + '-' + i;
      ids.add(key + ':' + id);
    }));
    return ids;
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        if (typeof indexedDB === 'undefined') return reject(new Error('sem indexedDB'));
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('erro abrindo banco'));
        req.onblocked = () => reject(new Error('banco bloqueado'));
      } catch (e) { reject(e); }
    });
    return dbPromise;
  }

  async function idbGet() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(DB_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbSet(value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, DB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('erro ao gravar'));
      tx.onabort = () => reject(tx.error || new Error('gravação abortada'));
    });
  }

  function normalize(raw) {
    const base = LP.defaults.defaultSettings();
    const s = Object.assign(base, raw && raw.settings ? raw.settings : {});
    s.company = Object.assign(base.company, (raw && raw.settings && raw.settings.company) || {});
    s.publicSite = Object.assign(base.publicSite || {}, (raw && raw.settings && raw.settings.publicSite) || {});
    s.quote = Object.assign(base.quote, (raw && raw.settings && raw.settings.quote) || {});
    s.pricing = Object.assign(base.pricing, (raw && raw.settings && raw.settings.pricing) || {});
    s.pricing.sizeFactors = Object.assign(base.pricing.sizeFactors, (raw && raw.settings && raw.settings.pricing && raw.settings.pricing.sizeFactors) || {});
    s.pro = Object.assign(base.pro, (raw && raw.settings && raw.settings.pro) || {});
    // Licença offline: retrocompatível — estados/backups antigos sem `license` ganham os defaults seguros.
    s.license = Object.assign({ key: '', trialStartedAt: '', activatedAt: '' }, base.license || {}, (raw && raw.settings && raw.settings.license) || {});
    s.license.key = normalizeKey(s.license.key);
    s.license.trialStartedAt = /^\d{4}-\d{2}-\d{2}/.test(String(s.license.trialStartedAt || '')) ? String(s.license.trialStartedAt).slice(0, 10) : U.todayISO();
    s.license.activatedAt = String(s.license.activatedAt || '');
    s.seq = Object.assign(base.seq, (raw && raw.settings && raw.settings.seq) || {});
    s.ui = Object.assign(base.ui, (raw && raw.settings && raw.settings.ui) || {});
    s.backupMeta = Object.assign({ lastBackupAt: '', unsavedCount: 0, whatsapp: '' }, (raw && raw.settings && raw.settings.backupMeta) || {});
    s.backupMeta.lastBackupAt = s.backupMeta.lastBackupAt || '';
    s.backupMeta.unsavedCount = Math.max(0, Number(s.backupMeta.unsavedCount) || 0);
    s.backupMeta.whatsapp = s.backupMeta.whatsapp || '';
    const st = {
      version: 1,
      settings: s,
      clients: Array.isArray(raw && raw.clients) ? raw.clients : [],
      vehicles: Array.isArray(raw && raw.vehicles) ? raw.vehicles : [],
      catalog: Array.isArray(raw && raw.catalog) && raw.catalog.length ? raw.catalog : LP.defaults.defaultCatalog(),
      products: Array.isArray(raw && raw.products) ? raw.products : [],
      technicians: Array.isArray(raw && raw.technicians) ? raw.technicians : [],
      jobs: Array.isArray(raw && raw.jobs) ? raw.jobs : [],
      transactions: Array.isArray(raw && raw.transactions) ? raw.transactions : [],
      appointments: Array.isArray(raw && raw.appointments) ? raw.appointments : [],
      stockMoves: Array.isArray(raw && raw.stockMoves) ? raw.stockMoves : []
    };
    // normaliza campos essenciais dos jobs
    st.jobs.forEach((j) => {
      j.items = Array.isArray(j.items) ? j.items : [];
      j.payments = Array.isArray(j.payments) ? j.payments : [];
      j.photos = j.photos && typeof j.photos === 'object' ? { before: j.photos.before || [], after: j.photos.after || [] } : { before: [], after: [] };
      j.steps = Array.isArray(j.steps) ? j.steps : [];
      j.history = Array.isArray(j.history) ? j.history : [];
      j.approval = Object.assign({ sentAt: '', approvedAt: '', approverName: '', code: '' }, j.approval || {});
      j.inspection = Object.assign({ belongings: [], notes: '' }, j.inspection || {});
      j.stockDeducted = !!j.stockDeducted;
      if (!j.number) j.number = ++s.seq.job;
      if (!j.id) j.id = 'j-' + j.number;
      if (!j.createdAt) j.createdAt = new Date().toISOString();
      if (!j.updatedAt) j.updatedAt = j.createdAt;
      if (!j.priority) j.priority = 'normal';
    });
    return st;
  }

  async function load() {
    let raw = null;
    try {
      const v = await withTimeout(idbGet(), 1800, 'IndexedDB demorou para responder');
      if (v) { raw = typeof v === 'string' ? JSON.parse(v) : v; mode = 'idb'; }
    } catch (e) { idbUnavailable = true; LP.store.lastError = 'O IndexedDB não respondeu a tempo. O aplicativo abriu pelo armazenamento reserva deste navegador.'; /* usa o armazenamento reserva */ }
    if (!raw) {
      try {
        const ls = localStorage.getItem(LS_KEY);
        if (ls) { raw = JSON.parse(ls); mode = 'local'; }
      } catch (e) { /* ignora */ }
    }
    if (raw && raw.settings) {
      LP.store.state = normalize(raw);
      knownRecordIds = recordIds(LP.store.state);
    } else {
      // primeira execução: cria catálogo padrão + dados de demonstração
      let st = normalize({ settings: LP.defaults.defaultSettings() });
      st.settings.seeded = true;
      LP.store.state = st;
      knownRecordIds = recordIds(st);
      save();
    }
    return LP.store.state;
  }

  function save() {
    if (!LP.store.state) return Promise.resolve();
    let snapshot;
    try {
      const currentIds = recordIds(LP.store.state);
      if (knownRecordIds) {
        let added = 0;
        currentIds.forEach((id) => { if (!knownRecordIds.has(id)) added += 1; });
        if (added) {
          const meta = LP.store.state.settings.backupMeta = LP.store.state.settings.backupMeta || { lastBackupAt: '', unsavedCount: 0, whatsapp: '' };
          meta.unsavedCount = Math.max(0, Number(meta.unsavedCount) || 0) + added;
        }
      }
      knownRecordIds = currentIds;
      snapshot = JSON.stringify(LP.store.state);
    } catch (e) { console.warn('Não foi possível serializar', e); return Promise.resolve(); }
    saveChain = saveChain.then(async () => {
      try {
        if (idbUnavailable) throw new Error('IndexedDB indisponível nesta sessão');
        await withTimeout(idbSet(snapshot), 1800, 'IndexedDB demorou para gravar');
        mode = 'idb';
        LP.store.lastError = '';
      } catch (e) {
        idbUnavailable = true;
        try {
          localStorage.setItem(LS_KEY, snapshot);
          mode = 'local';
          LP.store.lastError = idbUnavailable ? 'O IndexedDB não respondeu. O aplicativo está usando o armazenamento reserva deste navegador.' : '';
        } catch (e2) {
          mode = 'memory';
          LP.store.lastError = 'Armazenamento cheio. Exporte um backup e remova fotos antigas.';
        }
      }
    }).catch(() => {});
    return saveChain;
  }

  async function wipeStorage() {
    try { await idbSet(''); } catch (e) { /* ignora */ }
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignora */ }
  }

  LP.store = {
    state: null, lastError: '',
    get mode() { return mode; },
    get deviceId() { return getDeviceId(); },
    load, save, normalize, wipeStorage,
    LICENSE, getDeviceId, validarChave, generateLicenseKey, parseLicenseKey, validateLicenseKey, licenseStatus, isCreationBlocked,
    exportString() { return JSON.stringify(LP.store.state, null, 1); },
    importString(text) {
      const parsed = JSON.parse(text);
      const raw = parsed && parsed.state && parsed.state.settings ? parsed.state : parsed;
      if (!raw || typeof raw !== 'object' || !raw.settings || typeof raw.settings !== 'object') throw new Error('Backup inválido');
      // Retrocompatibilidade: backups antigos sem chave (ou com chave inválida/ de outro aparelho)
      // preservam a licença/avaliação já registrada neste aparelho. Uma chave só é aceita do
      // backup quando foi gerada para o Código deste Aparelho.
      const curLic = LP.store.state && LP.store.state.settings && LP.store.state.settings.license;
      const inLic = raw.settings.license;
      const inKey = normalizeKey(inLic && inLic.key);
      const inKeyValid = !!inKey && validarChave(inKey).valida;
      if (!inKeyValid) {
        if (curLic) {
          raw.settings.license = Object.assign({}, inLic || {}, curLic, {
            key: curLic.key || '',
            trialStartedAt: curLic.trialStartedAt || (inLic && inLic.trialStartedAt) || U.todayISO(),
            activatedAt: curLic.activatedAt || (inLic && inLic.activatedAt) || ''
          });
        } else if (inLic && inKey) {
          raw.settings.license = Object.assign({}, inLic, { key: '' });
        }
      }
      LP.store.state = normalize(raw);
      knownRecordIds = recordIds(LP.store.state);
      save();
      return LP.store.state;
    },
    async storageInfo() {
      try {
        if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate();
      } catch (e) { /* ignora */ }
      return null;
    }
  };
})();
