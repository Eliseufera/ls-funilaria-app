/* LS — clientes e veículos (listas) */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const C = LP.calc;
  LP.views = LP.views || {};

  function sizeLabel(id) {
    const s = (LP.defaults.SIZES || []).find((x) => x.id === id);
    return s ? s.label : 'Hatch';
  }

  LP.views.clients = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const q = ui.q.clients || '';
    const clients = U.sortBy(state.clients || [], (c) => c.name || '');
    const list = clients.filter((c) => {
      const cars = (state.vehicles || []).filter((v) => v.clientId === c.id);
      const hay = [c.name, c.phone, c.email, c.doc, c.city, c.address, c.notes].concat(cars.map((v) => `${v.brand} ${v.model} ${v.plate} ${U.fmtPlate(v.plate)}`)).join(' ');
      return U.matches(hay, q);
    });
    const rows = list.map((c) => {
      const st = C.clientStats(state, c.id);
      return `<div class="person-card">
        ${LP.ui.avatar(c.name, 44)}
        <button type="button" class="person-main as-btn" onclick="LP.actions.clientDetail('${e(c.id)}')">
          <span class="person-name">${e(c.name)}</span>
          <span class="person-sub">${e(c.phone || 'Sem telefone')}${c.email ? ' · ' + e(c.email) : ''}</span>
          <span class="person-tags">
            <span class="tag">${ico('car', 11)} ${st.vehicles.length} ${st.vehicles.length === 1 ? 'veículo' : 'veículos'}</span>
            <span class="tag">${ico('file', 11)} ${st.jobs.length} ${st.jobs.length === 1 ? 'orçamento/OS' : 'orçamentos/OS'}</span>
            ${st.totalSpent > 0 ? `<span class="tag money">${U.BRL(st.totalSpent)} em serviços entregues</span>` : ''}
          </span>
        </button>
        <div class="person-actions">
          ${c.phone ? `<a class="icon-btn sm" href="${U.waLink(c.phone)}" target="_blank" rel="noopener" title="WhatsApp">${ico('whatsapp', 16)}</a>` : ''}
          <button type="button" class="icon-btn sm" title="Novo orçamento para este cliente" onclick="LP.actions.startQuoteFor('${e(c.id)}','')">${ico('plus', 17)}</button>
          <button type="button" class="icon-btn sm" title="Ver ficha" onclick="LP.actions.clientDetail('${e(c.id)}')">${ico('chevronRight', 17)}</button>
        </div>
      </div>`;
    }).join('');

    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Clientes</h2>
            <p>${clients.length} ${clients.length === 1 ? 'cliente cadastrado' : 'clientes cadastrados'} · histórico, veículos e contato rápido</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-primary" onclick="LP.actions.clientForm(null)">${ico('userPlus', 16)} Novo cliente</button>
          </div>
        </div>
        <div class="card card-flush list-card">
          <div class="list-tools">
            <div class="search-field">${ico('search', 17)}<input id="q-clients" type="search" placeholder="Buscar por nome, telefone, e-mail, placa..." value="${e(q)}" autocomplete="off" oninput="LP.app.onFilterInput('clients', this.value, 'q-clients')"></div>
            <span class="list-count">${list.length} de ${clients.length}</span>
          </div>
          <div class="person-list">
            ${rows || (clients.length
              ? LP.ui.empty({ icon: 'search', title: 'Nenhum cliente encontrado', text: 'Tente buscar por outro nome, telefone ou placa.' })
              : LP.ui.empty({ icon: 'users', title: 'Nenhum cliente ainda', text: 'Cadastre o primeiro cliente para começar a criar orçamentos.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.clientForm(null)">${ico('userPlus', 15)} Cadastrar cliente</button>` }))}
          </div>
        </div>
      </div>`;
  };

  LP.views.vehicles = function () {
    const state = LP.store.state;
    const view = document.getElementById('view');
    const ui = LP.app.ui;
    const q = ui.q.vehicles || '';
    const vehicles = (state.vehicles || []).slice().sort((a, b) => String(a.plate || '').localeCompare(String(b.plate || '')));
    const list = vehicles.filter((v) => {
      const c = C.clientOf(state, v.clientId);
      const hay = [v.plate, U.fmtPlate(v.plate), v.brand, v.model, v.year, v.color, v.fuel, v.type === 'motorcycle' ? 'moto motocicleta' : 'carro', sizeLabel(v.size), c.name].join(' ');
      return U.matches(hay, q);
    });
    const rows = list.map((v) => {
      const c = C.clientOf(state, v.clientId);
      const jobsCount = (state.jobs || []).filter((j) => j.vehicleId === v.id).length;
      return `<div class="person-card veh-card">
        <div class="veh-plate-wrap">${LP.ui.plateChip(v.plate)}</div>
        <button type="button" class="person-main as-btn" onclick="LP.actions.vehicleDetail('${e(v.id)}')">
          <span class="person-name">${v.type === 'motorcycle' ? 'Moto · ' : ''}${e((v.brand ? v.brand + ' ' : '') + (v.model || 'Veículo'))}</span>
          <span class="person-sub">${e(c.name || 'Sem proprietário')} · ${e(v.year || '—')} · ${e(v.color || '—')}${v.type === 'motorcycle' ? '' : ` · ${U.n0(v.km || 0)} km`}</span>
          <span class="person-tags">
            <span class="tag">${ico('car', 11)} ${v.type === 'motorcycle' ? 'Moto' : e(sizeLabel(v.size))}</span>
            ${v.type === 'motorcycle' ? '' : `<span class="tag">${ico('droplet', 11)} ${e(v.fuel || '—')}</span>`}
            <span class="tag">${ico('file', 11)} ${jobsCount} ${jobsCount === 1 ? 'registro' : 'registros'}</span>
            ${(v.paintCode || v.paintManufacturer) ? `<span class="tag">${ico('droplet', 11)} Tinta${v.paintCode ? ' ' + e(v.paintCode) : ''}</span>` : ''}
          </span>
        </button>
        <div class="person-actions">
          <button type="button" class="btn btn-soft btn-xs" title="Novo orçamento para este veículo" onclick="LP.actions.startQuoteFor('${e(v.clientId)}','${e(v.id)}')">${ico('plus', 14)} Orçamento</button>
          <button type="button" class="icon-btn sm" title="Editar veículo" onclick="LP.actions.vehicleForm('${e(v.id)}')">${ico('edit', 16)}</button>
          <button type="button" class="icon-btn sm" title="Ver detalhes" onclick="LP.actions.vehicleDetail('${e(v.id)}')">${ico('chevronRight', 17)}</button>
        </div>
      </div>`;
    }).join('');

    view.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h2>Veículos</h2>
            <p>${vehicles.length} ${vehicles.length === 1 ? 'veículo cadastrado' : 'veículos cadastrados'} · ficha por placa, porte e histórico</p>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-primary" onclick="LP.actions.vehicleForm(null)">${ico('car', 16)} Novo veículo</button>
          </div>
        </div>
        <div class="card card-flush list-card">
          <div class="list-tools">
            <div class="search-field">${ico('search', 17)}<input id="q-vehicles" type="search" placeholder="Buscar por placa, modelo, cliente, cor..." value="${e(q)}" autocomplete="off" oninput="LP.app.onFilterInput('vehicles', this.value, 'q-vehicles')"></div>
            <span class="list-count">${list.length} de ${vehicles.length}</span>
          </div>
          <div class="person-list">
            ${rows || (vehicles.length
              ? LP.ui.empty({ icon: 'search', title: 'Nenhum veículo encontrado', text: 'Tente outro termo ou cadastre um novo veículo.' })
              : LP.ui.empty({ icon: 'car', title: 'Nenhum veículo ainda', text: 'Cadastre o carro do cliente para montar orçamentos no diagrama.', action: `<button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.vehicleForm(null)">${ico('car', 15)} Cadastrar veículo</button>` }))}
          </div>
        </div>
      </div>`;
  };
})();
