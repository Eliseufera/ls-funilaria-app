/* LS — padrões e dados de demonstração */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;

  const SIZES = [
    { id: 'hatch', label: 'Hatch' },
    { id: 'sedan', label: 'Sedan' },
    { id: 'suv', label: 'SUV' },
    { id: 'picape', label: 'Picape' },
    { id: 'van', label: 'Van' }
  ];
  const FUELS = ['Flex', 'Gasolina', 'Diesel', 'Etanol', 'Elétrico', 'Híbrido', 'GNV'];
  const ROLES = ['Funileiro', 'Pintor', 'Preparador', 'Montador', 'Polidor', 'Mecânico', 'Eletricista', 'Lavador', 'Recepcionista', 'Outro'];
  const PAY_METHODS = ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Transferência', 'Boleto', 'A combinar'];
  const EXPENSE_CATS = ['Insumos', 'Peças', 'Aluguel', 'Energia e água', 'Salários', 'Comissões', 'Ferramentas', 'Impostos', 'Marketing', 'Outros'];
  const INCOME_CATS = ['Serviço', 'Receita avulsa', 'Outros'];
  const SERVICE_CATS = ['Funilaria', 'Pintura', 'Estética', 'Mecânica', 'Elétrica', 'Serviços', 'Outros'];
  const PRODUCT_CATS = ['Tintas', 'Químicos', 'Funilaria', 'Abrasivos', 'Estética', 'EPI', 'Peças', 'Outros'];
  const BELONGINGS = ['Documento do veículo', 'Chave reserva', 'Som / multimídia', 'Estepe', 'Macaco e chave de roda', 'Triângulo', 'Tapetes', 'Carregador / cabos'];
  const APPLIANCE_TYPES = ['Orçamento', 'Início de serviço', 'Entrega', 'Retorno', 'Pagamento', 'Outro'];
  const PRIORITIES = { baixa: { label: 'Baixa', color: '#64748b' }, normal: { label: 'Normal', color: '#2f6fec' }, alta: { label: 'Alta', color: '#e07a1f' }, urgente: { label: 'Urgente', color: '#d64545' } };

  const stepsFunilaria = ['Desmontagem dos acessórios', 'Funilaria', 'Preparação', 'Pintura', 'Remontagem e polimento'];
  const stepsPintura = ['Desmontagem dos acessórios', 'Preparação e lixamento', 'Pintura', 'Remontagem dos acessórios', 'Polimento final'];

  function defaultCatalog() {
    const c = (id, name, category, price, cost, hours, steps, description) => ({ id, name, category, price, cost, hours, steps, description: description || '', active: true });
    return [
      c('s-amassado-p', 'Amassado pequeno', 'Funilaria', 300, 45, 3, ['Desmontagem dos acessórios', 'Funilaria', 'Preparação', 'Pintura', 'Polimento final']),
      c('s-amassado-m', 'Amassado médio', 'Funilaria', 450, 60, 5, stepsFunilaria),
      c('s-amassado-g', 'Amassado grande', 'Funilaria', 650, 90, 8, stepsFunilaria),
      c('s-martelinho-p', 'Martelinho pequeno', 'Funilaria', 200, 20, 1.5, ['Martelinho de ouro', 'Polimento final']),
      c('s-martelinho-m', 'Martelinho médio', 'Funilaria', 300, 30, 2.5, ['Martelinho de ouro', 'Polimento final']),
      c('s-martelinho-g', 'Martelinho grande', 'Funilaria', 420, 45, 4, ['Martelinho de ouro', 'Polimento final']),
      c('s-estrutural', 'Recuperação estrutural', 'Funilaria', 800, 120, 10, ['Desmontagem dos acessórios', 'Recuperação estrutural', 'Alinhamento', 'Funilaria', 'Preparação', 'Pintura', 'Remontagem']),
      c('s-troca', 'Troca de peça (mão de obra)', 'Funilaria', 350, 30, 4, ['Desmontagem dos acessórios', 'Substituição da peça', 'Alinhamento', 'Remontagem e testes']),
      c('s-solda', 'Solda plástica', 'Funilaria', 150, 25, 1.5, ['Solda plástica', 'Preparação', 'Pintura']),
      c('s-ferrugem', 'Tratamento de ferrugem', 'Funilaria', 220, 35, 2.5, ['Remoção da ferrugem', 'Tratamento', 'Preparação', 'Pintura']),
      c('s-pintura', 'Pintura completa da peça', 'Pintura', 450, 90, 5, stepsPintura),
      c('s-esfumado', 'Esfumado / alongamento de pintura', 'Pintura', 250, 45, 2.5, ['Preparação', 'Esfumado', 'Polimento final']),
      c('s-retoque', 'Retoque de pintura', 'Pintura', 150, 25, 1.5, ['Preparação', 'Retoque de pintura', 'Polimento final']),
      c('s-polimento', 'Polimento de peça', 'Estética', 180, 25, 1.5, ['Lavagem técnica', 'Polimento']),
      c('s-vitrificacao', 'Vitrificação (carro todo)', 'Estética', 900, 180, 8, ['Lavagem técnica', 'Descontaminação', 'Polimento', 'Vitrificação']),
      c('s-higienizacao', 'Higienização interna', 'Estética', 200, 35, 2, ['Aspiração', 'Higienização de bancos e teto', 'Finalização']),
      c('s-cristalizacao', 'Cristalização de faróis (par)', 'Estética', 120, 15, 1, ['Lixamento', 'Cristalização', 'Proteção UV']),
      c('s-lavagem', 'Lavagem técnica', 'Estética', 80, 15, 1, ['Pré-lavagem', 'Lavagem', 'Secagem']),
      c('s-desmontagem', 'Desmontagem e montagem de acessórios', 'Serviços', 150, 0, 2, ['Desmontagem dos acessórios', 'Remontagem dos acessórios']),
      c('s-eletrica', 'Revisão elétrica', 'Elétrica', 180, 0, 1.5, ['Diagnóstico', 'Revisão elétrica', 'Testes']),
      c('s-guincho', 'Guincho / reboque (até 20 km)', 'Serviços', 200, 120, 1, ['Guincho / reboque'])
    ];
  }

  function defaultProducts() {
    const p = (id, name, category, unit, qty, min, cost, price, supplier, location) => ({ id, name, category, unit, qty, min, cost, price, supplier: supplier || '', location: location || '', active: true });
    return [
      p('p-tinta-branca', 'Tinta automotiva branca 900ml', 'Tintas', 'L', 14, 4, 95, 160, 'Casa das Tintas', 'A1'),
      p('p-tinta-preta', 'Tinta automotiva preta 900ml', 'Tintas', 'L', 9, 4, 95, 160, 'Casa das Tintas', 'A2'),
      p('p-tinta-prata', 'Tinta automotiva prata 900ml', 'Tintas', 'L', 11, 3, 105, 175, 'Casa das Tintas', 'A3'),
      p('p-tinta-vermelha', 'Tinta automotiva vermelha 900ml', 'Tintas', 'L', 9, 3, 105, 175, 'Casa das Tintas', 'A4'),
      p('p-tinta-azul', 'Tinta automotiva azul 900ml', 'Tintas', 'L', 5, 2, 105, 175, 'Casa das Tintas', 'A5'),
      p('p-verniz', 'Verniz PU HS 900ml', 'Tintas', 'L', 50, 10, 110, 180, 'Casa das Tintas', 'B1'),
      p('p-endurecedor', 'Catalisador PU 250ml', 'Tintas', 'un', 18, 5, 38, 65, 'Casa das Tintas', 'B2'),
      p('p-primer', 'Primer PU 900ml', 'Tintas', 'un', 2, 3, 75, 130, 'Casa das Tintas', 'B3'),
      p('p-thinner', 'Thinner premium 5L', 'Químicos', 'galão', 8, 3, 55, 90, 'Química Auto', 'C1'),
      p('p-solvente', 'Solvente 5L', 'Químicos', 'galão', 9, 3, 42, 70, 'Química Auto', 'C2'),
      p('p-desengraxante', 'Desengraxante 5L', 'Químicos', 'galão', 5, 2, 48, 80, 'Química Auto', 'C3'),
      p('p-massa', 'Massa poliéster 1kg', 'Funilaria', 'kg', 22, 5, 32, 58, 'Distribuidora Funilaria', 'D1'),
      p('p-solda', 'Solda plástica (kit)', 'Funilaria', 'kit', 4, 2, 65, 110, 'Distribuidora Funilaria', 'D2'),
      p('p-lixa320', 'Lixa d’água 320', 'Abrasivos', 'un', 44, 15, 2.5, 5, 'Abrasivos BR', 'E1'),
      p('p-lixa600', 'Lixa d’água 600', 'Abrasivos', 'un', 30, 15, 2.8, 5.5, 'Abrasivos BR', 'E2'),
      p('p-lixa1200', 'Lixa d’água 1200', 'Abrasivos', 'un', 26, 10, 3, 6, 'Abrasivos BR', 'E3'),
      p('p-fita', 'Fita crepe 18mm', 'Abrasivos', 'rolo', 12, 10, 6.5, 12, 'Abrasivos BR', 'E4'),
      p('p-jornal', 'Papel jornal (kg)', 'Abrasivos', 'kg', 12, 5, 4, 8, 'Abrasivos BR', 'E5'),
      p('p-estopa', 'Estopa', 'Abrasivos', 'kg', 6, 2, 9, 16, 'Abrasivos BR', 'E6'),
      p('p-cera', 'Cera de polimento 500ml', 'Estética', 'un', 6, 2, 34, 60, 'Estética Supply', 'F1'),
      p('p-luva', 'Luvas nitrílicas (par)', 'EPI', 'par', 22, 10, 7, 14, 'EPI Center', 'G1'),
      p('p-mascara', 'Máscara respiratória PFF2', 'EPI', 'un', 30, 20, 4, 9, 'EPI Center', 'G2')
    ];
  }

  function defaultSettings() {
    return {
      company: { name: '', tagline: '', doc: '', phone: '', whatsapp: '', email: '', address: '', city: '', instagram: '', logo: '' },
      publicSite: { enabled: true, tagline: 'Cuidado e qualidade em cada detalhe.', about: 'Trabalhamos para devolver a melhor aparência ao seu veículo, com atenção aos detalhes e compromisso com o serviço.', services: 'Funilaria\nPintura\nPolimento\nReparos automotivos' },
      quote: {
        validityDays: 7, warrantyDays: 90, defaultMargin: 30,
        defaultTerms: 'Sinal de 50% na aprovação e 50% na entrega do veículo.',
        pdfTemplate: 'moderno', pdfColor: '#f2c230', showWhatsapp: true, showInstagram: true,
        footer: 'Obrigado pela preferência! Qualidade e garantia em cada detalhe.'
      },
      pricing: { sizeFactors: { hatch: 1, sedan: 1.05, suv: 1.15, picape: 1.18, van: 1.25 } },
      pro: { enabled: true, plan: 'Vitalício', key: '', activatedAt: '' },
      license: { key: '', trialStartedAt: '', activatedAt: '' },
      pin: '', theme: 'auto', demo: false, seeded: false,
      seq: { job: 1000, client: 0, vehicle: 0, service: 0, product: 0, tech: 0, appt: 0 },
      ui: {}
    };
  }

  /* ---------- Fotos de demonstração (geradas no canvas) ---------- */
  function makePhoto(kind, sub) {
    if (typeof document === 'undefined') return '';
    try {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 440;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 640, 440);
      if (kind === 'before') { g.addColorStop(0, '#5f6b78'); g.addColorStop(1, '#2c343d'); }
      else { g.addColorStop(0, '#1d2833'); g.addColorStop(1, '#0d1218'); }
      x.fillStyle = g; x.fillRect(0, 0, 640, 440);
      // painel do carro
      x.save();
      x.translate(320, 206); x.rotate(-0.07);
      x.fillStyle = kind === 'before' ? '#9aa6b3' : '#22303f';
      x.beginPath();
      const rr = 34, x0 = -230, y0 = -112, w = 460, h = 224;
      x.moveTo(x0 + rr, y0); x.lineTo(x0 + w - rr, y0); x.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rr);
      x.lineTo(x0 + w, y0 + h - rr); x.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rr, y0 + h);
      x.lineTo(x0 + rr, y0 + h); x.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rr);
      x.lineTo(x0, y0 + rr); x.quadraticCurveTo(x0, y0, x0 + rr, y0); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; x.stroke();
      if (kind === 'before') {
        // amassados
        for (const [dx, dy, r] of [[-70, -24, 58], [84, 30, 42], [20, 48, 24]]) {
          const rg = x.createRadialGradient(dx - r * 0.25, dy - r * 0.25, 4, dx, dy, r);
          rg.addColorStop(0, 'rgba(30,38,48,.65)'); rg.addColorStop(0.65, 'rgba(45,55,66,.3)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = rg; x.beginPath(); x.arc(dx, dy, r, 0, Math.PI * 2); x.fill();
          x.strokeStyle = 'rgba(30,36,44,.55)'; x.lineWidth = 4;
          x.beginPath(); x.arc(dx, dy, r * 0.62, 0.2, 1.6); x.stroke();
        }
        // riscos
        x.strokeStyle = 'rgba(240,244,248,.7)'; x.lineWidth = 5; x.lineCap = 'round';
        x.beginPath(); x.moveTo(72, -66); x.quadraticCurveTo(120, -28, 160, 22); x.stroke();
        x.lineWidth = 3; x.beginPath(); x.moveTo(96, -74); x.quadraticCurveTo(138, -34, 172, 4); x.stroke();
      } else {
        // brilho
        x.save();
        x.beginPath();
        x.moveTo(-70, -130); x.lineTo(80, -130); x.lineTo(-90, 130); x.lineTo(-240, 130); x.closePath(); x.clip();
        const sh = x.createLinearGradient(-240, -130, 80, 130);
        sh.addColorStop(0, 'rgba(255,255,255,.30)'); sh.addColorStop(0.5, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = sh; x.fillRect(-260, -140, 500, 280);
        x.restore();
        x.fillStyle = 'rgba(126,226,168,.9)';
        for (const [sx, sy, s] of [[140, -58, 13], [-160, 54, 9], [62, 62, 7], [-126, -68, 10]]) {
          x.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI / 4) * i, rad = i % 2 ? s * 0.38 : s;
            const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
            i ? x.lineTo(px, py) : x.moveTo(px, py);
          }
          x.closePath(); x.fill();
        }
      }
      x.restore();
      // faixa do rótulo
      x.fillStyle = 'rgba(0,0,0,.62)'; x.fillRect(0, 348, 640, 92);
      x.fillStyle = kind === 'before' ? '#ff9b78' : '#7ee2a8';
      x.font = '800 36px Arial Narrow, Arial, sans-serif';
      x.fillText(kind === 'before' ? 'ANTES' : 'DEPOIS', 26, 394);
      x.fillStyle = '#ffffff'; x.font = '600 20px Arial, sans-serif';
      x.fillText(String(sub || '').slice(0, 34), 26, 424);
      x.fillStyle = 'rgba(255,255,255,.45)'; x.font = '600 14px Arial, sans-serif';
      x.fillText('Foto ilustrativa', 418, 26);
      return c.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }

  /* ---------- Demo ---------- */
  function seed(state) {
    const s = state.settings;
    s.company = {
      name: 'Anacleto Auto Tintas', tagline: 'Funilaria e Pintura', doc: '12.345.678/0001-90', phone: '(11) 99999-0000', whatsapp: '(11) 99999-0000',
      email: 'contato@anacletoautotintas.com.br', address: 'Av. das Oficinas, 120 — Centro', city: 'São Paulo - SP',
      instagram: '@anacletoautotintas', logo: ''
    };
    s.quote = Object.assign(s.quote, {
      validityDays: 7, warrantyDays: 90, defaultMargin: 30,
      defaultTerms: 'Sinal de 50% na aprovação e 50% na entrega do veículo.',
      pdfTemplate: 'moderno', pdfColor: '#f2c230', showWhatsapp: true, showInstagram: true,
      footer: 'Obrigado pela preferência! Qualidade e garantia em cada detalhe.'
    });
    s.pro = { enabled: true, plan: 'Vitalício', key: 'LP-PRO-2026-0001', activatedAt: U.todayISO() };
    s.demo = true; s.seeded = true;
    s.pin = '';
    s.seq = { job: 1000, client: 0, vehicle: 0, service: 0, product: 0, tech: 0, appt: 0 };

    state.catalog = defaultCatalog();
    state.products = defaultProducts();
    state.transactions = [];
    state.stockMoves = [];
    state.appointments = [];
    state.clients = [];
    state.vehicles = [];
    state.jobs = [];

    const today = U.todayISO();
    const now = new Date();
    const dRel = (n) => U.addDays(today, n);
    const isoAt = (dateISO, h = 10, m = 0) => {
      const d = U.dateFromISO(dateISO) || new Date();
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0).toISOString();
    };
    const monthDate = (monthsBack, day) => {
      const dt = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
      const dim = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      let dd = Math.min(day, dim);
      if (monthsBack === 0) dd = Math.min(dd, now.getDate());
      return U.toISO(new Date(dt.getFullYear(), dt.getMonth(), dd));
    };

    // equipe
    state.technicians = [
      { id: 't1', name: 'Marcos Silva', phone: '(11) 98888-1010', active: true },
      { id: 't2', name: 'João Pereira', phone: '(11) 98888-2020', active: true },
      { id: 't3', name: 'Rafael Souza', phone: '(11) 98888-3030', active: true },
      { id: 't4', name: 'Ana Costa', phone: '(11) 98888-4040', active: true }
    ];

    // clientes e veículos
    const clientSeed = [
      ['c1', 'Carlos Eduardo Mendes', '(11) 98877-1001', '123.456.789-01', 'carlos.mendes@email.com', 'Rua das Acácias, 210', 'São Paulo - SP', 'Cliente prefere contato por WhatsApp.'],
      ['c2', 'Fernanda Oliveira', '(11) 98877-1002', '234.567.890-12', 'fernanda.oliveira@email.com', 'Rua Girassol, 45 — Apto 32', 'São Paulo - SP', ''],
      ['c3', 'Roberto Almeida', '(11) 98877-1003', '345.678.901-23', 'roberto.almeida@email.com', 'Av. Paulista, 1500 — Cj 81', 'São Paulo - SP', 'Tem dois carros na família.'],
      ['c4', 'Juliana Santos', '(11) 98877-1004', '456.789.012-34', 'juliana.santos@email.com', 'Rua dos Ipês, 88', 'São Paulo - SP', ''],
      ['c5', 'Marcos Vinícius Pereira', '(11) 98877-1005', '567.890.123-45', 'marcos.pereira@email.com', 'Rua do Comércio, 301', 'São Paulo - SP', 'Usa a Strada para trabalho.'],
      ['c6', 'Patrícia Lima', '(11) 98877-1006', '678.901.234-56', 'patricia.lima@email.com', 'Alameda Santos, 77 — Apto 54', 'São Paulo - SP', ''],
      ['c7', 'Antônio José da Silva', '(11) 98877-1007', '789.012.345-67', 'antonio.silva@email.com', 'Rua das Palmeiras, 19', 'São Paulo - SP', '']
    ];
    clientSeed.forEach(([id, name, phone, doc, email, address, city, notes], i) => {
      state.clients.push({ id, name, phone, doc, email, address, city, notes, createdAt: isoAt(dRel(-120 + i * 5)), tags: [] });
    });
    const vehicleSeed = [
      ['v1', 'c1', 'ABC1D23', 'Onix LT 1.4', 'Chevrolet', 2019, 'Prata', 68400, 'Flex', 'hatch', ''],
      ['v2', 'c2', 'DEF4E56', 'HB20 Comfort', 'Hyundai', 2021, 'Branco', 41250, 'Flex', 'hatch', ''],
      ['v3', 'c3', 'GHI7J89', 'Corolla XEi', 'Toyota', 2020, 'Cinza', 53900, 'Flex', 'sedan', ''],
      ['v4', 'c4', 'JKL0M12', 'Renegade Longitude', 'Jeep', 2022, 'Vermelho', 29870, 'Flex', 'suv', ''],
      ['v5', 'c5', 'MNO3P45', 'Strada Freedom', 'Fiat', 2021, 'Branco', 77600, 'Flex', 'picape', ''],
      ['v6', 'c6', 'PQR6S78', 'Polo Highline', 'Volkswagen', 2022, 'Azul', 22140, 'Flex', 'hatch', ''],
      ['v7', 'c7', 'STU9V01', 'Argo Drive', 'Fiat', 2020, 'Prata', 61300, 'Flex', 'hatch', ''],
      ['v8', 'c3', 'VWX2Y34', 'Civic EXL', 'Honda', 2018, 'Preto', 82100, 'Flex', 'sedan', '']
    ];
    vehicleSeed.forEach(([id, clientId, plate, model, brand, year, color, km, fuel, size, notes]) => {
      state.vehicles.push({ id, clientId, plate, model, brand, year, color, km, fuel, size, vin: '', notes, createdAt: isoAt(dRel(-120)) });
    });

    const cli = (id) => state.clients.find((x) => x.id === id);
    const veh = (id) => state.vehicles.find((x) => x.id === id);
    const svc = (id) => state.catalog.find((x) => x.id === id);
    const prod = (id) => state.products.find((x) => x.id === id);
    const factor = (size) => U.num(s.quote ? (s.pricing.sizeFactors[size] || 1) : 1);

    function panelItem(vehicle, panelId, serviceId) {
      const c = svc(serviceId); const p = LP.diagram.byId[panelId];
      if (!c || !p) return null;
      const price = Math.round(c.price * factor(vehicle.size));
      return { id: U.uid('it'), kind: 'panel', panelId, serviceId, name: c.name, qty: 1, price, cost: c.cost };
    }
    function extraItem(vehicle, serviceId) {
      const c = svc(serviceId); if (!c) return null;
      return { id: U.uid('it'), kind: 'service', serviceId, name: c.name, qty: 1, price: Math.round(c.price * factor(vehicle.size)), cost: c.cost };
    }

    function addTx(state, job, payment) {
      state.transactions.push({
        id: U.uid('tx'), date: payment.date, type: 'in', category: 'Serviço',
        description: `Recebimento da OS ${job.number} — ${(cli(job.clientId) || {}).name || ''}`,
        amount: payment.amount, method: payment.method, jobId: job.id, paymentId: payment.id, manual: false, createdAt: isoAt(payment.date, 11)
      });
    }
    function addPay(job, amount, date, method, note) {
      const p = { id: U.uid('pay'), date, amount: Math.round(amount * 100) / 100, method: method || 'Pix', note: note || '' };
      job.payments.push(p);
      addTx(state, job, p);
      return p;
    }

    function buildJob(cfg) {
      const v = veh(cfg.vehicleId), c = cli(cfg.clientId);
      const job = {
        id: 'j-' + cfg.number, number: cfg.number, clientId: cfg.clientId, vehicleId: cfg.vehicleId,
        status: cfg.status || 'orcamento', priority: cfg.priority || 'normal',
        createdDate: cfg.created || today, promisedDate: cfg.promised || '', deliveredDate: cfg.delivered || '',
        approvedAt: cfg.approvedAt || '', technicianId: cfg.techId || '',
        kmIn: cfg.kmIn != null ? cfg.kmIn : (v.km || ''), fuelIn: cfg.fuelIn || '1/2',
        complaint: cfg.complaint || '', diagnosis: cfg.diagnosis || '',
        notes: cfg.notes || '', internalNotes: cfg.internalNotes || '',
        inspection: { belongings: cfg.belongings || ['Documento do veículo'], notes: cfg.inspectionNotes || '' },
        items: [], photos: { before: cfg.photosBefore || [], after: cfg.photosAfter || [] },
        steps: [], discount: cfg.discount || 0, payments: [],
        stockDeducted: false, paymentMethod: cfg.paymentMethod || 'Pix',
        payTerms: cfg.payTerms || s.quote.defaultTerms,
        warrantyDays: cfg.warrantyDays != null ? cfg.warrantyDays : s.quote.warrantyDays,
        validityDays: s.quote.validityDays,
        approval: cfg.approval || { sentAt: cfg.sentAt || '', approvedAt: cfg.approvedAt || '', approverName: cfg.approverName || '', code: cfg.approvalCode || '' },
        followUp: cfg.followUp || null,
        createdAt: isoAt(cfg.created || today, 9), updatedAt: isoAt(cfg.created || today, 9),
        history: []
      };
      (cfg.panels || []).forEach(([panelId, ids]) => ids.forEach((sid) => { const it = panelItem(v, panelId, sid); if (it) job.items.push(it); }));
      (cfg.extras || []).forEach((sid) => { const it = extraItem(v, sid); if (it) job.items.push(it); });
      (cfg.parts || []).forEach(([name, qty, cost, price]) => job.items.push({ id: U.uid('it'), kind: 'part', name, qty: qty || 1, cost: cost || 0, price: price || 0 }));
      (cfg.products || []).forEach(([pid, qty]) => { const pr = prod(pid); if (pr) job.items.push({ id: U.uid('it'), kind: 'product', productId: pid, name: pr.name, qty: qty || 1, cost: pr.cost, price: pr.price, unit: pr.unit }); });
      (cfg.fees || []).forEach(([name, cost, price]) => job.items.push({ id: U.uid('it'), kind: 'fee', name, qty: 1, cost: cost || 0, price: price || 0 }));

      LP.calc.syncSteps(job, state);
      if (cfg.stepsDone === true) job.steps.forEach((st) => { st.done = true; });
      else if (typeof cfg.stepsDone === 'number') {
        const n = Math.floor(job.steps.length * cfg.stepsDone);
        job.steps.forEach((st, i) => { st.done = i < n; });
      }

      job.history.push({ id: U.uid('h'), at: isoAt(job.createdDate, 9, 10), text: `Orçamento nº ${job.number} criado` });

      const total = LP.calc.jobTotals(job).total;
      const payments = cfg.payments || [];
      payments.forEach((p) => {
        let amount;
        if (p[0] === 'full') amount = total;
        else if (p[0] === 'balance') amount = Math.max(0, total - LP.calc.jobTotals(job).paid);
        else if (p[0] === 'half') amount = Math.round(total * 50) / 100;
        else amount = p[0];
        addPay(job, amount, p[1], p[2], p[3] || '');
      });

      if (job.approval.approvedAt) {
        job.history.push({ id: U.uid('h'), at: job.approval.approvedAt, text: `Orçamento aprovado por ${job.approval.approverName || c.name}` + (job.approval.code ? ` · código ${job.approval.code}` : '') });
      }
      (cfg.history || []).forEach((h) => job.history.push({ id: U.uid('h'), at: isoAt(h[0], h[2] != null ? h[2] : 14), text: h[1] }));
      if (cfg.delivered) job.history.push({ id: U.uid('h'), at: isoAt(cfg.delivered, 17), text: 'Veículo entregue ao cliente' });
      job.history.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      state.jobs.push(job);
      return job;
    }

    // fotos demo (poucas e reutilizadas)
    const ph = {};
    const photo = (kind, sub) => {
      const key = kind + '|' + sub;
      if (!ph[key]) ph[key] = makePhoto(kind, sub);
      return ph[key];
    };

    // ===== Jobs entregues (meses anteriores e atuais) =====
    let num = 1000;
    const dt = (m, day) => monthDate(m, day);
    const phot = (kind, sub) => { const d = photo(kind, sub); return d ? [d] : []; };

    // m5
    buildJob({
      number: ++num, clientId: 'c2', vehicleId: 'v2', status: 'entregue', techId: 't2',
      created: dt(5, 6), promised: dt(5, 13), delivered: dt(5, 12),
      complaint: 'Batida leve na frente e capô riscado.', diagnosis: 'Para-choque dianteiro amassado e capô com riscos profundos.',
      panels: [['paradiante', ['s-amassado-m']], ['capo', ['s-pintura', 's-martelinho-p']]], extras: ['s-higienizacao'],
      products: [['p-tinta-branca', 1], ['p-verniz', 1], ['p-lixa600', 3]],
      stepsDone: true, payments: [['full', dt(5, 12), 'Pix']],
      approvedAt: isoAt(dt(5, 7), 10), approverName: 'Fernanda Oliveira', approvalCode: 'DEMO-A1B2C3',
      sentAt: isoAt(dt(5, 6), 11), followUp: { doneAt: isoAt(dt(5, 16), 10), channel: 'WhatsApp' },
      history: [['' + dt(5, 7), 'Orçamento aprovado pelo cliente'], [dt(5, 8), 'Serviço iniciado — funilaria'], [dt(5, 11), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c5', vehicleId: 'v5', status: 'entregue', techId: 't1',
      created: dt(5, 15), promised: dt(5, 24), delivered: dt(5, 23),
      complaint: 'Portas amassadas na garagem e para-choque traseiro batido.', diagnosis: 'Amassado médio nas duas portas dianteiras; pintura e reparo no para-choque traseiro.',
      panels: [['porta-d-e', ['s-amassado-m']], ['porta-d-d', ['s-pintura']], ['paratraseiro', ['s-amassado-p']], ['tampa', ['s-pintura']]],
      parts: [['Kit de reparo para-choque', 1, 80, 180]], fees: [['Guincho', 120, 180]],
      products: [['p-tinta-branca', 1], ['p-verniz', 1], ['p-massa', 1], ['p-fita', 2]],
      discount: 50, stepsDone: true, payments: [['half', dt(5, 16), 'Pix'], ['balance', dt(5, 23), 'Cartão de débito']],
      approvedAt: isoAt(dt(5, 16), 9), approverName: 'Marcos Vinícius Pereira', sentAt: isoAt(dt(5, 15), 16),
      followUp: { doneAt: isoAt(dt(5, 27), 10), channel: 'WhatsApp' },
      history: [[dt(5, 17), 'Serviço iniciado'], [dt(5, 22), 'Veículo pronto para entrega']]
    });
    // m4
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v3', status: 'entregue', techId: 't2',
      created: dt(4, 3), promised: dt(4, 15), delivered: dt(4, 14),
      complaint: 'Carro estava com pintura queimada no teto e capô.', diagnosis: 'Repintura de capô, teto, tampa e porta dianteira esquerda; pequeno amassado no paralama.',
      panels: [['capo', ['s-pintura']], ['teto', ['s-pintura']], ['tampa', ['s-pintura']], ['porta-d-e', ['s-amassado-p', 's-pintura']], ['paralama-d-e', ['s-pintura']], ['lateral-t-e', ['s-polimento']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 2], ['p-lixa1200', 4], ['p-fita', 2]], discount: 100,
      stepsDone: true, payments: [['half', dt(4, 4), 'Transferência'], ['balance', dt(4, 14), 'Pix']],
      approvedAt: isoAt(dt(4, 4), 9), approverName: 'Roberto Almeida', sentAt: isoAt(dt(4, 3), 15),
      followUp: { doneAt: isoAt(dt(4, 18), 10), channel: 'WhatsApp' },
      history: [[dt(4, 5), 'Serviço iniciado — preparação'], [dt(4, 13), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c6', vehicleId: 'v6', status: 'entregue', techId: 't4',
      created: dt(4, 17), promised: dt(4, 24), delivered: dt(4, 23),
      complaint: 'Quer renovar o brilho da pintura e reparar para-choque.', diagnosis: 'Amassado pequeno no para-choque dianteiro e paralama direito; vitrificação completa.',
      panels: [['paradiante', ['s-amassado-p']], ['paralama-d-d', ['s-pintura']]], extras: ['s-vitrificacao'],
      products: [['p-tinta-azul', 1], ['p-verniz', 2], ['p-cera', 1], ['p-lixa1200', 2]],
      stepsDone: true, payments: [['full', dt(4, 23), 'Cartão de crédito']],
      approvedAt: isoAt(dt(4, 18), 10), approverName: 'Patrícia Lima', sentAt: isoAt(dt(4, 17), 17),
      followUp: { doneAt: isoAt(dt(4, 27), 10), channel: 'WhatsApp' },
      history: [[dt(4, 19), 'Serviço iniciado'], [dt(4, 22), 'Veículo pronto para entrega']]
    });
    // m3
    buildJob({
      number: ++num, clientId: 'c4', vehicleId: 'v4', status: 'entregue', techId: 't1',
      created: dt(3, 5), promised: dt(3, 16), delivered: dt(3, 15),
      complaint: 'Batida na traseira na saída do mercado.', diagnosis: 'Para-choque traseiro amassado, tampa traseira e lanterna direita danificadas.',
      panels: [['paratraseiro', ['s-amassado-g']], ['tampa', ['s-pintura']], ['lanterna-d', ['s-troca']]],
      parts: [['Lanterna traseira direita', 1, 280, 480]], fees: [['Guincho', 120, 180]],
      products: [['p-tinta-vermelha', 1], ['p-verniz', 1], ['p-fita', 2]],
      stepsDone: true, payments: [['half', dt(3, 6), 'Pix'], ['balance', dt(3, 15), 'Pix']],
      approvedAt: isoAt(dt(3, 6), 9), approverName: 'Juliana Santos', sentAt: isoAt(dt(3, 5), 18),
      followUp: { doneAt: isoAt(dt(3, 19), 10), channel: 'WhatsApp' },
      history: [[dt(3, 7), 'Peça encomendada'], [dt(3, 9), 'Serviço iniciado'], [dt(3, 14), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c1', vehicleId: 'v1', status: 'entregue', techId: 't1',
      created: dt(3, 11), promised: dt(3, 19), delivered: dt(3, 18),
      complaint: 'Amassados nas portas traseiras.', diagnosis: 'Amassado médio nas portas traseiras e pintura na lateral traseira esquerda.',
      panels: [['porta-t-e', ['s-amassado-m']], ['porta-t-d', ['s-amassado-m']], ['lateral-t-e', ['s-pintura']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 2], ['p-lixa600', 4], ['p-massa', 1]], discount: 80,
      stepsDone: true, payments: [['full', dt(3, 18), 'Cartão de débito']],
      approvedAt: isoAt(dt(3, 12), 10), approverName: 'Carlos Eduardo Mendes', sentAt: isoAt(dt(3, 11), 15),
      followUp: { doneAt: isoAt(dt(3, 22), 10), channel: 'WhatsApp' },
      history: [[dt(3, 13), 'Serviço iniciado'], [dt(3, 17), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c7', vehicleId: 'v7', status: 'entregue', techId: 't2',
      created: dt(3, 22), promised: dt(3, 28), delivered: dt(3, 27),
      complaint: 'Capô com pedras de estrada e faróis amarelados.', diagnosis: 'Pintura do capô e cristalização dos faróis.',
      panels: [['capo', ['s-pintura']]], extras: ['s-cristalizacao', 's-lavagem'],
      products: [['p-tinta-prata', 1], ['p-verniz', 1]],
      stepsDone: true, payments: [['full', dt(3, 27), 'Pix']],
      approvedAt: isoAt(dt(3, 23), 9), approverName: 'Antônio José da Silva', sentAt: isoAt(dt(3, 22), 17),
      followUp: { doneAt: isoAt(dt(3, 30), 10), channel: 'WhatsApp' },
      history: [[dt(3, 24), 'Serviço iniciado'], [dt(3, 26), 'Veículo pronto para entrega']]
    });
    // m2
    buildJob({
      number: ++num, clientId: 'c2', vehicleId: 'v2', status: 'entregue', techId: 't1',
      created: dt(2, 4), promised: dt(2, 12), delivered: dt(2, 11),
      complaint: 'Batida na traseira.', diagnosis: 'Para-choque traseiro amassado e tampa traseira com pintura danificada.',
      panels: [['paratraseiro', ['s-amassado-m', 's-pintura']], ['tampa', ['s-pintura']]],
      products: [['p-tinta-branca', 1], ['p-verniz', 2], ['p-lixa600', 4], ['p-fita', 2]],
      stepsDone: true, payments: [['full', dt(2, 11), 'Pix']],
      approvedAt: isoAt(dt(2, 5), 10), approverName: 'Fernanda Oliveira', sentAt: isoAt(dt(2, 4), 16),
      followUp: { doneAt: isoAt(dt(2, 15), 10), channel: 'WhatsApp' },
      history: [[dt(2, 6), 'Serviço iniciado'], [dt(2, 10), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v8', status: 'entregue', techId: 't2',
      created: dt(2, 12), promised: dt(2, 22), delivered: dt(2, 21),
      complaint: 'Pintura do capô e teto desgastada; quer vitrificação.', diagnosis: 'Pintura de capô e teto; vitrificação completa.',
      panels: [['capo', ['s-pintura']], ['teto', ['s-pintura']]], extras: ['s-vitrificacao'],
      products: [['p-tinta-preta', 1], ['p-verniz', 2], ['p-cera', 1], ['p-lixa1200', 3]],
      stepsDone: true, payments: [['half', dt(2, 13), 'Pix'], ['balance', dt(2, 21), 'Transferência']],
      approvedAt: isoAt(dt(2, 13), 9), approverName: 'Roberto Almeida', sentAt: isoAt(dt(2, 12), 15),
      followUp: { doneAt: isoAt(dt(2, 25), 10), channel: 'WhatsApp' },
      history: [[dt(2, 14), 'Serviço iniciado'], [dt(2, 20), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c5', vehicleId: 'v5', status: 'entregue', techId: 't1',
      created: dt(2, 18), promised: dt(2, 26), delivered: dt(2, 25),
      complaint: 'Retrovisor e porta do motorista danificados.', diagnosis: 'Troca da capa do retrovisor esquerdo e pintura da porta dianteira esquerda.',
      panels: [['retrovisor-e', ['s-troca']], ['porta-d-e', ['s-pintura']]],
      products: [['p-tinta-branca', 1], ['p-verniz', 1], ['p-lixa600', 3]],
      stepsDone: true, payments: [['full', dt(2, 25), 'Pix']],
      approvedAt: isoAt(dt(2, 19), 10), approverName: 'Marcos Vinícius Pereira', sentAt: isoAt(dt(2, 18), 17),
      followUp: { doneAt: isoAt(dt(2, 29), 10), channel: 'WhatsApp' },
      history: [[dt(2, 20), 'Serviço iniciado'], [dt(2, 24), 'Veículo pronto para entrega']]
    });
    // m1
    buildJob({
      number: ++num, clientId: 'c4', vehicleId: 'v4', status: 'entregue', techId: 't1',
      created: dt(1, 5), promised: dt(1, 17), delivered: dt(1, 16),
      complaint: 'Batida frontal e farol direito quebrado.', diagnosis: 'Para-choque dianteiro e capô amassados, paralama direito riscado, farol direito para troca.',
      panels: [['paradiante', ['s-amassado-m']], ['capo', ['s-pintura']], ['farol-d', ['s-troca']], ['paralama-d-d', ['s-amassado-p', 's-pintura']]],
      parts: [['Farol dianteiro direito', 1, 520, 890]], products: [['p-tinta-vermelha', 1], ['p-verniz', 2], ['p-lixa600', 4], ['p-massa', 2]],
      discount: 100, stepsDone: true, payments: [['half', dt(1, 6), 'Pix'], ['balance', dt(1, 16), 'Cartão de crédito']],
      approvedAt: isoAt(dt(1, 6), 10), approverName: 'Juliana Santos', sentAt: isoAt(dt(1, 5), 16),
      followUp: { doneAt: isoAt(dt(1, 20), 10), channel: 'WhatsApp' },
      history: [[dt(1, 7), 'Peça encomendada'], [dt(1, 9), 'Serviço iniciado'], [dt(1, 15), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c7', vehicleId: 'v7', status: 'entregue', techId: 't3',
      created: dt(1, 12), promised: dt(1, 20), delivered: dt(1, 19),
      complaint: 'Portas direitas riscadas e sem brilho.', diagnosis: 'Amassado médio na porta dianteira direita, pintura da porta traseira direita e polimento da lateral.',
      panels: [['porta-d-d', ['s-amassado-m']], ['porta-t-d', ['s-pintura']], ['lateral-t-d', ['s-polimento']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 1], ['p-lixa600', 3], ['p-cera', 1]],
      stepsDone: true, payments: [['full', dt(1, 19), 'Pix']],
      approvedAt: isoAt(dt(1, 13), 9), approverName: 'Antônio José da Silva', sentAt: isoAt(dt(1, 12), 15),
      followUp: { doneAt: isoAt(dt(1, 23), 10), channel: 'WhatsApp' },
      history: [[dt(1, 14), 'Serviço iniciado'], [dt(1, 18), 'Veículo pronto para entrega']]
    });
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v3', status: 'entregue', techId: 't2',
      created: dt(1, 20), promised: dt(1, 28), delivered: dt(1, 27),
      complaint: 'Riscos na lateral esquerda e para-choque.', diagnosis: 'Pintura do paralama e porta dianteira esquerda; amassado pequeno no para-choque dianteiro.',
      panels: [['paralama-d-e', ['s-pintura']], ['porta-d-e', ['s-pintura']], ['paradiante', ['s-amassado-p']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 2], ['p-lixa1200', 3], ['p-fita', 2]], discount: 50,
      stepsDone: true, payments: [['full', dt(1, 27), 'Transferência']],
      approvedAt: isoAt(dt(1, 21), 10), approverName: 'Roberto Almeida', sentAt: isoAt(dt(1, 20), 17),
      followUp: { doneAt: isoAt(dt(1, 31), 10), channel: 'WhatsApp' },
      history: [[dt(1, 22), 'Serviço iniciado'], [dt(1, 26), 'Veículo pronto para entrega']]
    });

    // ===== Mês atual — entregues =====
    const curDelivered1 = dRel(-5);
    buildJob({
      number: ++num, clientId: 'c2', vehicleId: 'v2', status: 'entregue', techId: 't1',
      created: dRel(-12), promised: curDelivered1, delivered: curDelivered1,
      complaint: 'Batidinha na traseira.', diagnosis: 'Amassado médio no para-choque traseiro e pintura da tampa traseira.',
      panels: [['paratraseiro', ['s-amassado-m']], ['tampa', ['s-pintura']]],
      products: [['p-tinta-branca', 1], ['p-verniz', 1], ['p-lixa600', 3]],
      photosBefore: phot('before', 'HB20 — para-choque traseiro'), photosAfter: phot('after', 'HB20 — após reparo'),
      stepsDone: true, payments: [['full', curDelivered1, 'Pix']],
      approvedAt: isoAt(U.addDays(curDelivered1, -6), 10), approverName: 'Fernanda Oliveira', sentAt: isoAt(U.addDays(curDelivered1, -7), 15),
      followUp: null, // fica pendente para mostrar o pós-venda no painel
      history: [[U.addDays(curDelivered1, -4), 'Serviço iniciado'], [U.addDays(curDelivered1, -1), 'Veículo pronto para entrega']]
    });
    const curDelivered2 = dRel(-8);
    buildJob({
      number: ++num, clientId: 'c5', vehicleId: 'v5', status: 'entregue', techId: 't2',
      created: dRel(-16), promised: curDelivered2, delivered: curDelivered2,
      complaint: 'Capô desbotado e pintura sem brilho.', diagnosis: 'Pintura do capô e vitrificação completa.',
      panels: [['capo', ['s-pintura']]], extras: ['s-vitrificacao'],
      products: [['p-tinta-branca', 1], ['p-verniz', 2], ['p-cera', 1]],
      stepsDone: true, payments: [['full', curDelivered2, 'Cartão de crédito']],
      approvedAt: isoAt(U.addDays(curDelivered2, -7), 10), approverName: 'Marcos Vinícius Pereira', sentAt: isoAt(U.addDays(curDelivered2, -8), 16),
      followUp: { doneAt: isoAt(U.addDays(curDelivered2, 4), 10), channel: 'WhatsApp' },
      history: [[U.addDays(curDelivered2, -5), 'Serviço iniciado'], [U.addDays(curDelivered2, -1), 'Veículo pronto para entrega']]
    });
    const curDelivered3 = dRel(-2);
    buildJob({
      number: ++num, clientId: 'c6', vehicleId: 'v6', status: 'entregue', techId: 't1',
      created: dRel(-10), promised: curDelivered3, delivered: curDelivered3,
      complaint: 'Portas arranhadas e sem brilho.', diagnosis: 'Amassado médio na porta dianteira esquerda, pintura da porta traseira esquerda e polimento da lateral.',
      panels: [['porta-d-e', ['s-amassado-m']], ['porta-t-e', ['s-pintura']], ['lateral-t-e', ['s-polimento']]],
      products: [['p-tinta-azul', 1], ['p-verniz', 1], ['p-lixa600', 3], ['p-cera', 1]],
      stepsDone: true, payments: [['full', curDelivered3, 'Pix']],
      approvedAt: isoAt(U.addDays(curDelivered3, -6), 10), approverName: 'Patrícia Lima', sentAt: isoAt(U.addDays(curDelivered3, -7), 17),
      followUp: { doneAt: isoAt(U.addDays(curDelivered3, 1), 10), channel: 'WhatsApp' },
      history: [[U.addDays(curDelivered3, -4), 'Serviço iniciado'], [U.addDays(curDelivered3, -1), 'Veículo pronto para entrega']]
    });
    const curDelivered4 = dRel(-1);
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v8', status: 'entregue', techId: 't2',
      created: dRel(-9), promised: curDelivered4, delivered: curDelivered4,
      complaint: 'Teto e capô com pintura queimada.', diagnosis: 'Pintura do teto e do capô; material incluso.',
      panels: [['teto', ['s-pintura']], ['capo', ['s-pintura']]],
      products: [['p-tinta-preta', 1], ['p-verniz', 2], ['p-lixa1200', 2]],
      photosBefore: phot('before', 'Civic — capô e teto'), photosAfter: phot('after', 'Civic — pintura nova'),
      stepsDone: true, payments: [['half', U.addDays(curDelivered4, -5), 'Pix']], // saldo em aberto
      approvedAt: isoAt(U.addDays(curDelivered4, -6), 10), approverName: 'Roberto Almeida', sentAt: isoAt(U.addDays(curDelivered4, -7), 14),
      followUp: null,
      history: [[U.addDays(curDelivered4, -3), 'Serviço iniciado'], [curDelivered4, 'Veículo entregue com saldo a receber']]
    });
    // entregue hoje, pago
    buildJob({
      number: ++num, clientId: 'c1', vehicleId: 'v1', status: 'entregue', techId: 't1',
      created: dRel(-4), promised: today, delivered: today,
      complaint: 'Risco no capô e para-choque.', diagnosis: 'Pintura do capô e reparo de amassado pequeno no para-choque dianteiro.',
      panels: [['capo', ['s-pintura']], ['paradiante', ['s-amassado-p']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 1], ['p-lixa600', 2]],
      photosBefore: phot('before', 'Onix — capô riscado'), photosAfter: phot('after', 'Onix — após pintura'),
      stepsDone: true, payments: [['full', today, 'Pix']],
      approvedAt: isoAt(dRel(-3), 10), approverName: 'Carlos Eduardo Mendes', sentAt: isoAt(dRel(-4), 15),
      followUp: null,
      history: [[dRel(-2), 'Serviço iniciado'], [today, 'Veículo pronto e entregue']]
    });

    // ===== Carros na oficina (pátio) =====
    // pintura
    buildJob({
      number: ++num, clientId: 'c4', vehicleId: 'v4', status: 'pintura', priority: 'alta', techId: 't2',
      created: dRel(-6), promised: dRel(2), kmIn: 30210, fuelIn: '1/2',
      complaint: 'Amassado na porta e paralama após manobra em vaga.', diagnosis: 'Amassado médio na porta dianteira esquerda; pintura das duas portas e do paralama dianteiro esquerdo.',
      panels: [['porta-d-e', ['s-amassado-m']], ['porta-d-d', ['s-pintura']], ['paralama-d-e', ['s-pintura', 's-amassado-p']]],
      products: [['p-tinta-vermelha', 1], ['p-verniz', 2], ['p-lixa600', 4], ['p-fita', 2]],
      photosBefore: [photo('before', 'Renegade — porta e paralama'), photo('before', 'Renegade — paralama dianteiro')],
      photosAfter: phot('after', 'Renegade — porta e paralama'),
      payments: [['1000', U.addDays(today, -5), 'Pix', 'Sinal']], stepsDone: 0.5,
      approvedAt: isoAt(dRel(-5), 10), approverName: 'Juliana Santos', sentAt: isoAt(dRel(-6), 16), approvalCode: 'DEMO-R4T5Y6',
      history: [[dRel(-5), 'Orçamento aprovado — sinal recebido'], [dRel(-4), 'Serviço iniciado — funilaria concluída'], [dRel(-1), 'Etapa de pintura iniciada']]
    });
    // funilaria
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v3', status: 'funilaria', techId: 't1',
      created: dRel(-4), promised: dRel(3), kmIn: 54120, fuelIn: '3/4',
      complaint: 'Amassado no capô e pintura do teto e tampa.', diagnosis: 'Amassado médio no capô; pintura do teto e da tampa traseira.',
      panels: [['capo', ['s-amassado-m']], ['teto', ['s-pintura']], ['tampa', ['s-pintura']]],
      products: [['p-tinta-prata', 1], ['p-verniz', 2], ['p-massa', 1], ['p-lixa320', 4], ['p-fita', 2]],
      photosBefore: phot('before', 'Corolla — capô amassado'),
      payments: [['800', dRel(-3), 'Transferência', 'Sinal']], stepsDone: 0.25,
      approvedAt: isoAt(dRel(-3), 9), approverName: 'Roberto Almeida', sentAt: isoAt(dRel(-4), 14),
      history: [[dRel(-3), 'Orçamento aprovado — sinal recebido'], [dRel(-2), 'Serviço iniciado — desmontagem']]
    });
    // montagem (atrasado)
    buildJob({
      number: ++num, clientId: 'c5', vehicleId: 'v5', status: 'montagem', priority: 'urgente', techId: 't3',
      created: dRel(-8), promised: dRel(-1), kmIn: 78150, fuelIn: '1/4',
      complaint: 'Batida traseira forte.', diagnosis: 'Para-choque traseiro amassado, tampa traseira, lateral esquerda e lanterna esquerda danificadas.',
      panels: [['paratraseiro', ['s-amassado-g']], ['tampa', ['s-pintura']], ['lanterna-e', ['s-troca']], ['lateral-t-e', ['s-pintura']]],
      parts: [['Lâmpada lanterna traseira', 1, 45, 95]], fees: [['Guincho', 120, 180]],
      products: [['p-tinta-branca', 1], ['p-verniz', 2], ['p-lixa600', 4], ['p-fita', 2]],
      photosBefore: [photo('before', 'Strada — traseira'), photo('before', 'Strada — lateral')],
      photosAfter: phot('after', 'Strada — montagem'),
      payments: [['1200', U.addDays(today, -8), 'Pix', 'Sinal']], stepsDone: 0.75,
      approvedAt: isoAt(dRel(-7), 10), approverName: 'Marcos Vinícius Pereira', sentAt: isoAt(dRel(-8), 15), approvalCode: 'DEMO-S7T8U9',
      history: [[dRel(-7), 'Orçamento aprovado'], [dRel(-6), 'Peça da lanterna encomendada'], [dRel(-3), 'Funilaria e pintura concluídas'], [dRel(-1), 'Montagem e polimento em andamento — prazo estourado']]
    });
    // pronto
    buildJob({
      number: ++num, clientId: 'c6', vehicleId: 'v6', status: 'pronto', priority: 'alta', techId: 't2',
      created: dRel(-9), promised: today, kmIn: 22510, fuelIn: '1/2',
      complaint: 'Batida na frente e farol esquerdo trincado.', diagnosis: 'Para-choque dianteiro amassado, capô com pintura danificada e farol esquerdo para troca.',
      panels: [['paradiante', ['s-amassado-p', 's-pintura']], ['capo', ['s-pintura']], ['farol-e', ['s-troca']]],
      parts: [['Farol dianteiro esquerdo', 1, 490, 860]],
      products: [['p-tinta-azul', 1], ['p-verniz', 2], ['p-lixa600', 3]],
      photosBefore: [photo('before', 'Polo — frente'), photo('before', 'Polo — farol')],
      photosAfter: [photo('after', 'Polo — pintura nova'), photo('after', 'Polo — farol novo')],
      payments: [['900', dRel(-8), 'Cartão de crédito', 'Sinal']], stepsDone: true,
      approvedAt: isoAt(dRel(-8), 10), approverName: 'Patrícia Lima', sentAt: isoAt(dRel(-9), 16), approvalCode: 'DEMO-P0L1O2',
      history: [[dRel(-8), 'Orçamento aprovado — peça encomendada'], [dRel(-7), 'Serviço iniciado'], [dRel(-1), 'Serviço concluído — pronto para entrega']]
    });
    // aguardando peça
    buildJob({
      number: ++num, clientId: 'c1', vehicleId: 'v1', status: 'peca', techId: 't1',
      created: dRel(-3), promised: dRel(4), kmIn: 68900, fuelIn: '1/2',
      complaint: 'Amassado na porta e paralama direito.', diagnosis: 'Paralama dianteiro direito para troca; porta dianteira direita amassada e pintura.',
      panels: [['paralama-d-d', ['s-troca']], ['porta-d-d', ['s-amassado-p', 's-pintura']]],
      parts: [['Paralama dianteiro direito (peça)', 1, 620, 890]],
      photosBefore: phot('before', 'Onix — paralama e porta'),
      payments: [], stepsDone: 0,
      approvedAt: isoAt(dRel(-2), 10), approverName: 'Carlos Eduardo Mendes', sentAt: isoAt(dRel(-3), 15), approvalCode: 'DEMO-O3N4X5',
      history: [[dRel(-2), 'Orçamento aprovado'], [dRel(-1), 'Peça encomendada no fornecedor — previsão 3 dias úteis']]
    });
    // aprovado (aguardando início)
    buildJob({
      number: ++num, clientId: 'c7', vehicleId: 'v7', status: 'aprovado', techId: 't1',
      created: dRel(-2), promised: dRel(6), kmIn: 62010, fuelIn: '3/4',
      complaint: 'Teto e capô com pintura queimada pelo sol.', diagnosis: 'Pintura do teto e do capô e higienização interna.',
      panels: [['teto', ['s-pintura']], ['capo', ['s-pintura']]], extras: ['s-higienizacao'],
      products: [],
      payments: [['300', dRel(-1), 'Pix', 'Sinal']], stepsDone: 0,
      approvedAt: isoAt(dRel(-1), 11), approverName: 'Antônio José da Silva', sentAt: isoAt(dRel(-2), 16), approvalCode: 'DEMO-A8G9O0',
      history: [[dRel(-1), 'Orçamento aprovado — cliente aguardando vaga na agenda']]
    });

    // ===== Orçamentos aguardando aprovação =====
    buildJob({
      number: ++num, clientId: 'c3', vehicleId: 'v8', status: 'enviado', priority: 'normal', techId: 't1',
      created: dRel(-2), promised: '', kmIn: 82400, fuelIn: '1/2',
      complaint: 'Riscos profundos nas portas do lado esquerdo.', diagnosis: 'Amassado médio na porta dianteira esquerda, pintura das portas e do lateral traseiro; polimento do paralama.',
      panels: [['porta-d-e', ['s-amassado-m']], ['porta-t-e', ['s-pintura']], ['lateral-t-e', ['s-pintura']], ['paralama-d-e', ['s-polimento']]],
      products: [['p-tinta-preta', 1], ['p-verniz', 1], ['p-lixa600', 3]],
      photosBefore: [photo('before', 'Civic — porta dianteira'), photo('before', 'Civic — lateral traseira')],
      sentAt: isoAt(dRel(-2), 17), stepsDone: 0,
      history: [[dRel(-2), 'Orçamento enviado ao cliente pelo WhatsApp']]
    });
    buildJob({
      number: ++num, clientId: 'c7', vehicleId: 'v7', status: 'enviado', priority: 'normal', techId: 't2',
      created: dRel(-1), promised: '', kmIn: 61500, fuelIn: '3/4',
      complaint: 'Quer deixar o carro com aparência de novo.', diagnosis: 'Amassado médio no para-choque dianteiro, pintura do capô e vitrificação completa.',
      panels: [['paradiante', ['s-amassado-m']], ['capo', ['s-pintura']]], extras: ['s-vitrificacao'],
      products: [['p-tinta-prata', 1], ['p-verniz', 2], ['p-cera', 1]],
      photosBefore: phot('before', 'Argo — frente'),
      sentAt: isoAt(dRel(-1), 15), stepsDone: 0,
      history: [[dRel(-1), 'Orçamento enviado ao cliente pelo WhatsApp']]
    });

    // ===== Rascunho =====
    buildJob({
      number: ++num, clientId: 'c4', vehicleId: 'v4', status: 'orcamento', priority: 'normal', techId: '',
      created: today, promised: '', kmIn: 30400, fuelIn: '1/2', complaint: 'Avaliação de pintura do capô e teto.', diagnosis: '',
      panels: [['capo', ['s-pintura']], ['teto', ['s-pintura']]], extras: ['s-higienizacao'],
      products: [], stepsDone: 0, history: []
    });

    // ===== Recusado =====
    buildJob({
      number: ++num, clientId: 'c5', vehicleId: 'v5', status: 'recusado', priority: 'baixa', techId: '',
      created: dRel(-10), promised: '', kmIn: 77900, fuelIn: '1/4',
      complaint: 'Orçamento para pintura de duas peças.', diagnosis: 'Pintura do paralama e porta direita; serviço adiado pelo cliente.',
      panels: [['paralama-d-d', ['s-pintura']], ['porta-d-d', ['s-amassado-m']]],
      products: [], payments: [], stepsDone: 0,
      history: [[dRel(-8), 'Cliente recusou o orçamento — vai adiar o serviço']]
    });

    s.seq.job = num;
    // ordena jobs por número
    state.jobs.sort((a, b) => a.number - b.number);

    // baixa de estoque para tudo que já está em produção/entregue
    state.jobs.forEach((job) => {
      if (LP.calc.isProductionStatus(job.status)) {
        const dtMove = job.deliveredDate || job.createdDate || today;
        LP.calc.deductStock(state, job, dtMove);
      }
    });

    // ===== Agenda =====
    let ai = 0;
    const appt = (title, date, time, type, clientId, jobId, dur, notes) => {
      state.appointments.push({ id: 'ap' + (++ai), title, date, time, durationMin: dur || 60, type, clientId: clientId || '', vehicleId: '', jobId: jobId || '', notes: notes || '', status: 'agendado' });
    };
    const jobByNum = (n) => state.jobs.find((j) => j.number === n) || {};
    appt('Entrega — Polo Highline', today, '09:00', 'Entrega', 'c6', jobByNum(num - 8) ? '' : '', 30, 'Conferir pagamento do saldo na entrega.');
    appt('Orçamento — Civic preto', today, '14:00', 'Orçamento', 'c3', '', 45, 'Cliente pediu para ver opções de parcelamento.');
    appt('Início — Corolla XEi', dRel(1), '08:30', 'Início de serviço', 'c3', '', 30, '');
    appt('Retorno — Renegade', dRel(2), '10:00', 'Retorno', 'c4', '', 30, 'Acompanhar etapa de pintura.');
    appt('Entrega prevista — Strada', dRel(3), '16:00', 'Entrega', 'c5', '', 30, '');
    appt('Orçamento — Argo', dRel(-1), '11:00', 'Orçamento', 'c7', '', 45, 'Enviado pelo WhatsApp.');
    // corrige vínculo do primeiro compromisso com a OS pronta (número encontrado pelo cliente/status)
    const prontoJob = state.jobs.find((j) => j.status === 'pronto');
    if (prontoJob) state.appointments[0].jobId = prontoJob.id;
    const envJob = state.jobs.find((j) => j.status === 'enviado' && j.number === num - 4);
    s.seq.appt = ai;

    // guarda referência da OS entregue de hoje para facilitar
    state.settings.demo = true;
    return state;
  }

  LP.defaults = {
    SIZES, FUELS, ROLES, PAY_METHODS, EXPENSE_CATS, INCOME_CATS, SERVICE_CATS, PRODUCT_CATS, BELONGINGS, APPLIANCE_TYPES, PRIORITIES,
    defaultCatalog, defaultProducts, defaultSettings
  };
  LP.demo = { seed, makePhoto };
})();
