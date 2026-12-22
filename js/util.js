/* LS — utilitários gerais */
(function () {
  const LP = window.LP = window.LP || {};
  const U = {};

  U.uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  U.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.attr = U.esc;

  U.num = (v) => {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    const s = String(v ?? '').replace(/\s/g, '').replace(/R\$/gi, '');
    let t = s;
    if (s.includes(',')) t = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(t);
    return isFinite(n) ? n : 0;
  };

  const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const num0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const num1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  U.BRL = (n) => brlFmt.format(U.num(n));
  U.n0 = (n) => num0.format(U.num(n));
  U.n1 = (n) => num1.format(U.num(n));
  U.BRLk = (n) => {
    n = U.num(n);
    const sign = n < 0 ? '-' : '';
    const a = Math.abs(n);
    if (a >= 1000000) return sign + 'R$ ' + num1.format(a / 1000000) + 'M';
    if (a >= 1000) return sign + 'R$ ' + num1.format(a / 1000) + 'k';
    return sign + 'R$ ' + num0.format(a);
  };
  U.pct = (n) => num1.format(U.num(n)) + '%';
  U.pad = (n, l = 2) => String(n).padStart(l, '0');

  U.dateFromISO = (iso) => {
    if (!iso) return null;
    const p = String(iso).slice(0, 10).split('-').map(Number);
    if (!p[0] || !p[1] || !p[2]) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  };
  U.toISO = (d) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  U.todayISO = () => U.toISO(new Date());
  U.currentYM = () => U.todayISO().slice(0, 7);
  U.ym = (v) => {
    if (!v) return '';
    if (typeof v === 'string' && /^\d{4}-\d{2}/.test(v)) return v.slice(0, 7);
    const d = v instanceof Date ? v : U.dateFromISO(v);
    return d ? `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}` : '';
  };
  const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  U.ymLabel = (ym) => {
    if (!ym) return '';
    const [y, m] = ym.split('-');
    return `${MONTHS_SHORT[+m - 1] || m}/${String(y).slice(2)}`;
  };
  U.ymLong = (ym) => {
    if (!ym) return '';
    const [y, m] = ym.split('-');
    return `${MONTHS_LONG[+m - 1] || m} de ${y}`;
  };
  U.addMonths = (ym, delta) => {
    const [y, m] = ym.split('-').map(Number);
    return U.ym(new Date(y, m - 1 + delta, 1));
  };
  U.daysInMonth = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  };
  U.lastMonths = (n, endYM) => {
    const end = endYM || U.currentYM();
    const arr = [];
    for (let i = n - 1; i >= 0; i--) arr.push(U.addMonths(end, -i));
    return arr;
  };

  U.fmtDate = (v) => {
    if (!v) return '—';
    const d = v instanceof Date ? v : (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? U.dateFromISO(v) : new Date(v));
    return d && !isNaN(d) ? `${U.pad(d.getDate())}/${U.pad(d.getMonth() + 1)}/${d.getFullYear()}` : '—';
  };
  U.fmtDateShort = (v) => {
    if (!v) return '—';
    const d = v instanceof Date ? v : (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? U.dateFromISO(v) : new Date(v));
    return d && !isNaN(d) ? `${U.pad(d.getDate())}/${U.pad(d.getMonth() + 1)}` : '—';
  };
  U.fmtDateTime = (v) => {
    if (!v) return '—';
    const d = v instanceof Date ? v : new Date(v);
    return d && !isNaN(d) ? `${U.pad(d.getDate())}/${U.pad(d.getMonth() + 1)}/${d.getFullYear()} ${U.pad(d.getHours())}:${U.pad(d.getMinutes())}` : '—';
  };
  U.fmtStamp = (s) => {
    if (!s) return '—';
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : U.fmtDate(s);
  };
  U.addDays = (iso, n) => {
    const d = U.dateFromISO(iso) || new Date();
    d.setDate(d.getDate() + n);
    return U.toISO(d);
  };
  U.diffDays = (a, b) => {
    const da = U.dateFromISO(a), db = U.dateFromISO(b);
    if (!da || !db) return 0;
    return Math.round((db - da) / 86400000);
  };
  U.daysUntil = (iso) => U.diffDays(U.todayISO(), iso);
  U.localStamp = (d = new Date()) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())} ${U.pad(d.getHours())}:${U.pad(d.getMinutes())}`;
  U.WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  U.WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  U.digits = (s) => String(s || '').replace(/\D/g, '');
  U.waLink = (phone, msg = '') => {
    let n = U.digits(phone);
    if (!n) return '';
    if (n.length <= 11) n = '55' + n;
    return `https://wa.me/${n}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
  };
  U.telLink = (phone) => 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
  U.initials = (name) => {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    const first = parts[0][0] || '';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase() || '?';
  };
  U.plate = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  U.fmtPlate = (s) => {
    const p = U.plate(s);
    if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(p)) return p;
    if (/^[A-Z]{3}\d{4}$/.test(p)) return p.slice(0, 3) + '-' + p.slice(3);
    return p;
  };

  U.sum = (arr, fn) => (arr || []).reduce((a, x) => a + U.num(fn ? fn(x) : x), 0);
  U.clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  U.groupBy = (arr, fn) => (arr || []).reduce((acc, x) => {
    const k = fn(x);
    (acc[k] = acc[k] || []).push(x);
    return acc;
  }, {});
  U.sortBy = (arr, fn, dir = 1) => [...(arr || [])].sort((a, b) => {
    const va = fn(a), vb = fn(b);
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === 'string') return va.localeCompare(vb, 'pt-BR') * dir;
    return (va - vb) * dir;
  });
  U.debounce = (fn, ms = 200) => {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  };
  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  U.onlyDigits = U.digits;

  U.hashCode = (str) => {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).toUpperCase().padStart(12, '0').slice(-10);
  };

  U.csv = (rows) => rows.map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');

  U.download = (name, content, type = 'application/octet-stream') => {
    try {
      const blob = content instanceof Blob ? content : new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1200);
      return true;
    } catch (e) { return false; }
  };

  U.stripAccents = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  U.matches = (haystack, needle) => {
    if (!needle) return true;
    const h = U.stripAccents(String(haystack || '').toLowerCase());
    const n = U.stripAccents(String(needle).toLowerCase()).trim();
    return n.split(/\s+/).every((part) => h.includes(part));
  };

  U.copy = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* tenta fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  };

  U.isDark = () => {
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  };

  U.avatarColor = (str) => {
    const palette = ['#2f6fec', '#0e8a9a', '#7c3aed', '#c2410c', '#15803d', '#b83280', '#b45309', '#475569'];
    let h = 0;
    for (const ch of String(str || 'x')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return palette[h % palette.length];
  };

  U.bytes = (n) => {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  };

  LP.U = U;
})();
