/* LS — configurações e página pública de aprovação */
(function () {
  const LP = window.LP = window.LP || {};
  const U = LP.U;
  const e = U.esc;
  const ico = LP.icon;
  const C = LP.calc;
  LP.views = LP.views || {};

  /* ============================================================
   *  CONFIGURAÇÕES
   * ============================================================ */
  LP.views.settings = function () {
    const state = LP.store.state;
    const s = state.settings;
    const view = document.getElementById('view');
    const c = s.company || {};
    const q = s.quote || {};
    const pf = (s.pricing && s.pricing.sizeFactors) || {};
    const techs = U.sortBy(state.technicians || [], (t) => t.name || '');
    const ini = (c.name || 'Minha Oficina').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const theme = s.theme || 'auto';
    const hasPin = !!s.pin;
    const colorPresets = ['#f2c230', '#e05a4f', '#2f6fec', '#1f9d63', '#7c3aed', '#1a2129'];
    const curColor = (q.pdfColor || '#f2c230').toLowerCase();
    const lic = LP.store.licenseStatus(state);
    const deviceId = LP.store.getDeviceId();
    const licPct = lic.status === 'trial' ? Math.max(8, Math.round((lic.daysLeft / LP.store.LICENSE.TRIAL_DAYS) * 100)) : 0;

    const techRows = techs.length ? techs.map((t) => `<div class="tech-row">
        ${LP.ui.avatar(t.name, 38)}
        <div class="mini-main">
          <div class="mini-title">${e(t.name)} ${t.active === false ? '<span class="pill neutral">Inativo</span>' : ''}</div>
          <div class="mini-sub">${t.phone ? e(t.phone) : 'Membro da equipe'}</div>
        </div>
        <div class="tech-actions">
          <button type="button" class="icon-btn sm" title="Editar técnico" aria-label="Editar" onclick="LP.actions.techForm('${e(t.id)}')">${ico('edit', 15)}</button>
          <button type="button" class="icon-btn sm danger" title="Excluir técnico" aria-label="Excluir" onclick="LP.actions.deleteTech('${e(t.id)}')">${ico('trash', 15)}</button>
        </div>
      </div>`).join('') : `<div class="mini-ok dim">${ico('users', 15)} Nenhum membro cadastrado. Adicione as pessoas que trabalham na oficina.</div>`;

    view.innerHTML = `
      <div class="page config-page">
        <div class="page-head">
          <div>
            <h2>Configurações</h2>
            <p>Empresa, documentos, preços, equipe, segurança e backup</p>
          </div>
        </div>

        ${s.demo ? `<div class="banner demo-banner">
          <span class="bb-ic">${ico('sparkles', 18)}</span>
          <div><b>Você está explorando dados de demonstração</b><small>Uma oficina fictícia com 6 meses de histórico para você testar tudo. Quando quiser, comece do zero em “Dados e backup”.</small></div>
          <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.restoreDemoInfo()">${ico('help', 14)} Como funciona</button>
        </div>` : ''}

        <div class="config-grid">
          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('settings', 17)} Perfil da empresa</h3>
                <p class="section-sub">Aparece no PDF, no link de aprovação e nas mensagens do WhatsApp</p>
              </div>
            </div>
            <div class="logo-row">
              <div class="logo-preview" id="logo-preview">${c.logo ? `<img src="${c.logo}" alt="Logotipo da empresa">` : `<span>${e(ini)}</span>`}</div>
              <div class="logo-actions">
                <b>Logotipo</b>
                <small>PNG ou JPG, redimensionado via canvas para no máximo 200 × 200 px (arquivo leve) antes de salvar.</small>
                <div class="row-btns">
                  <label class="btn btn-soft btn-sm">${ico('upload', 15)} Enviar logo<input type="file" accept="image/png,image/jpeg,image/webp,image/*" hidden onchange="LP.actions.uploadLogo(this)"></label>
                  ${c.logo ? `<button type="button" class="btn btn-ghost btn-sm" onclick="LP.actions.removeLogo()">${ico('trash', 14)} Remover</button>` : ''}
                </div>
              </div>
            </div>
            <div class="form-grid">
              <div class="field"><label for="set-co-name">Nome da oficina *</label><input class="input" id="set-co-name" value="${e(c.name || '')}" placeholder="Ex.: Auto Center Silva" maxlength="80"></div>
              <div class="field"><label for="set-co-tagline">Subtítulo / Slogan</label><input class="input" id="set-co-tagline" value="${e(c.tagline || '')}" placeholder="Ex.: Funilaria e Pintura" maxlength="80"></div>
              <div class="field"><label for="set-co-doc">CNPJ / CPF</label><input class="input" id="set-co-doc" value="${e(c.doc || '')}" placeholder="00.000.000/0001-00"></div>
              <div class="field"><label for="set-co-phone">Telefone / WhatsApp comercial</label><input class="input" id="set-co-phone" value="${e(c.phone || '')}" placeholder="(11) 99999-0000" inputmode="tel"></div>
              <div class="field"><label for="set-co-whatsapp">WhatsApp (links e mensagens)</label><input class="input" id="set-co-whatsapp" value="${e(c.whatsapp || '')}" placeholder="(11) 99999-0000" inputmode="tel"></div>
              <div class="field"><label for="set-co-email">E-mail</label><input class="input" id="set-co-email" type="email" value="${e(c.email || '')}" placeholder="contato@oficina.com.br"></div>
              <div class="field"><label for="set-co-instagram">Instagram</label><input class="input" id="set-co-instagram" value="${e(c.instagram || '')}" placeholder="@suaoficina"></div>
              <div class="field full"><label for="set-co-address">Endereço completo</label><input class="input" id="set-co-address" value="${e(c.address || '')}" placeholder="Rua, número, bairro, complemento"></div>
              <div class="field"><label for="set-co-city">Cidade / UF</label><input class="input" id="set-co-city" value="${e(c.city || '')}" placeholder="São Paulo - SP"></div>
            </div>
            <div class="card-foot-row">
              <button type="button" class="btn btn-primary" onclick="LP.actions.saveCompany()">${ico('save', 16)} Salvar empresa</button>
            </div>
          </section>

          <section class="card cfg-card lsweb-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('share', 17)} Site da oficina</h3>
                <p class="section-sub">Monte uma página pública com apresentação, serviços e contato. Os dados da empresa acima serão reutilizados.</p>
              </div>
              <span class="pill partial">NOVO</span>
            </div>
            <div class="form-grid">
              <div class="field full"><label for="set-web-tagline">Frase principal</label><input class="input" id="set-web-tagline" maxlength="120" value="${e((s.publicSite || {}).tagline || '')}" placeholder="Ex.: Cuidado e qualidade em cada detalhe."></div>
              <div class="field full"><label for="set-web-about">Sobre a oficina</label><textarea class="textarea" id="set-web-about" rows="3" maxlength="700" placeholder="Conte brevemente sobre a oficina, o atendimento e o cuidado com os veículos.">${e((s.publicSite || {}).about || '')}</textarea></div>
              <div class="field full"><label for="set-web-services">Serviços oferecidos (um por linha)</label><textarea class="textarea" id="set-web-services" rows="4" maxlength="600" placeholder="Funilaria\nPintura\nPolimento">${e((s.publicSite || {}).services || '')}</textarea><small class="field-hint">Use uma linha para cada serviço. Evite incluir preços que mudam conforme o veículo.</small></div>
            </div>
            <div class="hint-line">${ico('info', 14)} O site usa nome, slogan, logo, telefone, WhatsApp, Instagram e endereço do Perfil da empresa. Primeiro salve o perfil e os textos do site.</div>
            <div class="card-foot-row row-btns">
              <button type="button" class="btn btn-primary" onclick="LP.actions.savePublicSite()">${ico('save', 16)} Salvar conteúdo</button>
              <button type="button" class="btn btn-soft" onclick="LP.actions.previewPublicSite()">${ico('eye', 15)} Visualizar site</button>
              <button type="button" class="btn btn-soft" onclick="LP.actions.exportPublicSite()">${ico('download', 15)} Exportar site HTML</button>
            </div>
            <p class="cfg-p">Importante: exportar cria o arquivo do site, mas não o publica automaticamente. Para qualquer pessoa acessar, será necessário hospedar o HTML em um endereço público.</p>
          </section>

          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('file', 17)} Orçamentos e PDF</h3>
                <p class="section-sub">Modelo do documento, prazos e textos padrão</p>
              </div>
            </div>
            <div class="form-grid">
              <div class="field"><label>Modelo do PDF</label>
                <select class="select" id="set-q-template">
                  <option value="moderno" ${q.pdfTemplate !== 'classico' ? 'selected' : ''}>Moderno — faixa colorida e blocos</option>
                  <option value="classico" ${q.pdfTemplate === 'classico' ? 'selected' : ''}>Clássico — sóbrio e compacto</option>
                </select>
              </div>
              <div class="field"><label>Cor de destaque do documento</label>
                <div class="color-row">
                  <input type="color" id="set-q-color" value="${e(q.pdfColor || '#f2c230')}" aria-label="Cor de destaque">
                  ${colorPresets.map((col) => `<button type="button" class="swatch ${curColor === col ? 'on' : ''}" style="background:${col}" title="${col}" aria-label="Cor ${col}" onclick="LP.actions.pickQuoteColor('${col}', this)"></button>`).join('')}
                </div>
              </div>
              <div class="field"><label>Validade padrão (dias)</label><input class="input" id="set-q-validity" type="number" min="1" inputmode="numeric" value="${e(q.validityDays)}"></div>
              <div class="field"><label>Garantia padrão (dias)</label><input class="input" id="set-q-warranty" type="number" min="0" inputmode="numeric" value="${e(q.warrantyDays)}"></div>
              <div class="field"><label>Margem sugerida para custos (%)</label><input class="input" id="set-q-margin" type="number" min="0" step="1" inputmode="decimal" value="${e(q.defaultMargin != null ? q.defaultMargin : 30)}"></div>
              <div class="field"><label>Mensagem de rodapé</label><input class="input" id="set-q-footer" value="${e(q.footer || '')}" maxlength="140"></div>
              <div class="field full"><label>Condições de pagamento padrão</label><textarea class="textarea" id="set-q-terms" rows="2">${e(q.defaultTerms || '')}</textarea></div>
            </div>
            <div class="card-foot-row">
              <button type="button" class="btn btn-primary" onclick="LP.actions.saveQuoteSettings()">${ico('save', 16)} Salvar preferências</button>
              <button type="button" class="btn btn-soft" onclick="LP.actions.printBlankQuote()">${ico('printer', 16)} Testar impressão</button>
            </div>
          </section>

          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('car', 17)} Fatores de porte do veículo</h3>
                <p class="section-sub">Multiplicam o preço dos serviços adicionados ao diagrama conforme o porte do carro</p>
              </div>
              <button type="button" class="link-btn" onclick="LP.actions.resetPricing()">Restaurar padrão</button>
            </div>
            <div class="price-factors">
              ${LP.defaults.SIZES.map((sz) => `<div class="pf-item">
                <label for="set-pf-${sz.id}">${e(sz.label)}</label>
                <div class="pf-input"><input class="input" id="set-pf-${sz.id}" type="number" step="0.01" min="0.1" inputmode="decimal" value="${U.num(pf[sz.id] != null ? pf[sz.id] : 1)}"><span>×</span></div>
              </div>`).join('')}
            </div>
            <div class="hint-line">${ico('info', 14)} Exemplo: serviço de R$ 400 em um SUV (× 1,15) entra no orçamento por R$ 460. Alterações valem para novos itens; itens já lançados mantêm o preço.</div>
            <div class="card-foot-row">
              <button type="button" class="btn btn-primary" onclick="LP.actions.savePricing()">${ico('save', 16)} Salvar fatores</button>
            </div>
          </section>

          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('users', 17)} Equipe</h3>
                <p class="section-sub">Cadastre quem trabalha na oficina e escolha o responsável em cada OS</p>
              </div>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.techForm(null)">${ico('plus', 15)} Novo técnico</button>
            </div>
            <div class="tech-list">${techRows}</div>
          </section>

          <section class="card cfg-card pro-card license-card ${lic.blocked ? 'is-blocked' : lic.status === 'trial' ? 'is-trial' : 'is-active'}">
            <div class="pro-top">
              <span class="pro-crown">${ico(lic.kind === 'vitalicia' || lic.status === 'active' ? 'crown' : lic.blocked ? 'lock' : 'clock', 26)}</span>
              <div>
                <div class="eyebrow">Licença do sistema</div>
                <h3>${e(lic.label)}</h3>
                <p>${e(lic.detail)}</p>
              </div>
              <span class="pro-badge">${e(lic.badge)}</span>
            </div>
            ${lic.status === 'trial' ? `<div class="license-meter" aria-hidden="true"><i style="width:${licPct}%"></i></div>` : ''}
            <p class="pro-desc">${lic.blocked
              ? 'A criação de novos orçamentos e OS está bloqueada. Seus dados continuam disponíveis: consulte orçamentos/OS antigos, emita PDFs e exporte o backup .json normalmente.'
              : 'Todos os recursos estão liberados neste aparelho: orçamentos e OS ilimitados, diagrama completo do carro, PDF e recibo com sua marca, aprovação por link e QR Code, pátio em kanban, financeiro, estoque, backup, CSV e PIN.'}</p>
            <div class="license-form">
              <div class="license-device">
                <span class="license-device-label">${ico('shield', 14)} Código deste Aparelho: <b id="set-device-code">${e(deviceId)}</b></span>
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.copyDeviceId()" title="Copiar código deste aparelho" aria-label="Copiar código deste aparelho">${ico('copy', 14)} Copiar</button>
              </div>
              <div class="field">
                <label for="set-license-key">Chave de ativação</label>
                <div class="license-input-row">
                  <input class="input license-input" id="set-license-key" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="OFICINA-AAAA-MM-APARELHO-HASH" value="${e(lic.key || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();LP.actions.activateLicense();}">
                  <button type="button" class="btn btn-primary" onclick="LP.actions.activateLicense()">${ico('shield', 16)} ${lic.key ? 'Aplicar chave' : 'Ativar licença'}</button>
                </div>
                <small class="field-hint">${lic.key
                  ? `Chave ativada neste aparelho vinculada ao código ${e(deviceId)}${s.license && s.license.activatedAt ? ' em ' + e(U.fmtDate(new Date(s.license.activatedAt))) : ''}. Para trocar, informe outra chave e toque em Aplicar chave.`
                  : lic.status === 'trial'
                    ? `Durante a avaliação todos os recursos ficam liberados. Ative quando quiser com uma chave vinculada a este aparelho: OFICINA-AAAA-MM-${e(deviceId)}-HASH (mensal) ou OFICINA-VITALICIA-${e(deviceId)}-HASH (vitalícia).`
                    : `Informe a chave fornecida pelo responsável pelo sistema, sempre com o código ${e(deviceId)}: OFICINA-AAAA-MM-${e(deviceId)}-HASH (mensal, vale até o fim do mês) ou OFICINA-VITALICIA-${e(deviceId)}-HASH (vitalícia, não expira). Chaves de outro aparelho são recusadas.`}</small>
              </div>
              <div class="row-btns">
                ${lic.key ? `<button type="button" class="btn btn-ghost btn-sm" onclick="LP.actions.removeLicense()">${ico('trash', 14)} Remover licença deste aparelho</button>` : ''}
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.backupExport()">${ico('download', 15)} Exportar backup (.json)</button>
              </div>
            </div>
            ${lic.blocked ? `<div class="hint-line warn">${ico('alert', 14)} <span><b>Modo consulta:</b> criar novos orçamentos e OS está bloqueado, mas consultar registros, imprimir PDFs e exportar o backup continuam liberados.</span></div>` : ''}
            <div class="pro-feats">
              ${['Orçamentos e OS ilimitados', 'Diagrama completo do carro', 'PDF e recibo com sua marca', 'Aprovação por link e QR Code', 'Pátio em kanban', 'Financeiro e comissões', 'Estoque com baixa automática', 'Backup, CSV e PIN'].map((f) => `<span class="tag check">${ico('check', 11)} ${e(f)}</span>`).join('')}
            </div>
          </section>

          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('shield', 17)} Segurança e aparência</h3>
                <p class="section-sub">Tema visual e bloqueio por PIN neste aparelho</p>
              </div>
            </div>
            <div class="cfg-sub">
              <div class="cfg-sub-title">Tema do aplicativo</div>
              <div class="seg-control wide" role="group" aria-label="Tema">
                <button type="button" class="seg-btn ${theme === 'light' ? 'on' : ''}" onclick="LP.actions.setTheme('light')">${ico('sun', 14)} Claro</button>
                <button type="button" class="seg-btn ${theme === 'dark' ? 'on' : ''}" onclick="LP.actions.setTheme('dark')">${ico('moon', 14)} Escuro</button>
                <button type="button" class="seg-btn ${theme === 'auto' ? 'on' : ''}" onclick="LP.actions.setTheme('auto')">${ico('refresh', 14)} Automático</button>
              </div>
            </div>
            <div class="cfg-sub">
              <div class="cfg-sub-title">PIN de acesso</div>
              ${hasPin
                ? `<div class="pin-status"><span class="pill paid">${ico('lock', 12)} PIN ativo</span><span class="mut small">O app pede o PIN de 4 dígitos ao abrir.</span></div>
                   <div class="row-btns">
                     <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.setPinSheet()">Alterar PIN</button>
                     <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.lockApp()">${ico('lock', 14)} Bloquear agora</button>
                     <button type="button" class="btn btn-ghost btn-sm" onclick="LP.actions.clearPinSheet()">Remover PIN</button>
                   </div>`
                : `<p class="cfg-p">Nenhum PIN configurado. Crie um PIN de 4 dígitos para bloquear o acesso ao app neste aparelho.</p>
                   <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.setPinSheet()">${ico('lock', 15)} Criar PIN de acesso</button>`}
              <div class="hint-line">${ico('info', 14)} O PIN é uma trava local simples. Ele não criptografa os dados — faça backups com frequência.</div>
            </div>
          </section>

          <section class="card cfg-card">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('download', 17)} Dados e backup</h3>
                <p class="section-sub">Os dados ficam somente neste aparelho. Exporte backups regularmente para não perder informações.</p>
              </div>
            </div>
            <div class="storage-info" id="storage-info">${ico('info', 14)} Calculando armazenamento...</div>
            <div class="field" style="margin:10px 0 12px;max-width:420px"><label for="set-backup-whatsapp">WhatsApp para enviar backup (opcional)</label><input class="input" id="set-backup-whatsapp" inputmode="tel" placeholder="Ex.: 5588999999999" value="${e((s.backupMeta && s.backupMeta.whatsapp) || '')}" onchange="LP.actions.saveBackupWhatsApp()"><small class="field-hint">Informe DDD + número. Depois de baixar, o app oferece um atalho para abrir a conversa.</small></div>
            <div class="row-btns">
              <button type="button" class="btn btn-primary btn-sm" onclick="LP.actions.backupExport()">${ico('download', 15)} Backup inteligente (1 clique)</button>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.backupImportClick()">${ico('upload', 15)} Importar backup</button>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('os')">${ico('list', 15)} Exportar OS (CSV)</button>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.exportCSV('clientes')">${ico('users', 15)} Clientes (CSV)</button>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.archiveOldJobs()">${ico('box', 15)} Arquivar entregues há mais de 6 meses</button>
            </div>
            <div id="backup-wa-action" class="backup-wa-action" hidden></div>
            <div class="danger-zone">
              <div class="dz-title">${ico('alert', 15)} Zona de risco</div>
              <p>Restaurar os dados de exemplo substitui tudo pela oficina fictícia. Apagar e começar do zero remove clientes, veículos, OS, estoque, financeiro e equipe deste aparelho.</p>
              <div class="row-btns">
                <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.restoreDemo()">${ico('refresh', 14)} Restaurar dados de exemplo</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="LP.actions.wipeAll()">${ico('trash', 14)} Apagar tudo e começar do zero</button>
              </div>
            </div>
          </section>

          <section class="card cfg-card cfg-help">
            <div class="card-head">
              <div>
                <h3 class="section-title">${ico('help', 17)} Ajuda e sobre</h3>
                <p class="section-sub">${e(C.companyName(state))} · ${e(C.companyTagline(state))} · versão 1.1</p>
              </div>
              <button type="button" class="btn btn-soft btn-sm" onclick="LP.actions.installApp()">${ico('download', 15)} Instalar app</button>
            </div>
            <details class="help-item" open>
              <summary>Como funciona a aprovação online do orçamento?</summary>
              <p>No detalhe do orçamento, toque em <b>Copiar link</b> ou <b>Enviar link</b> pelo WhatsApp. O link carrega os dados do orçamento dentro dele mesmo e abre numa página de aprovação, onde o cliente confirma o nome e gera um código <b>LP1-…</b>. Depois, registre a aprovação no app colando esse código. Para o link abrir em outro celular, publique esta pasta num endereço público (ex.: GitHub Pages, Netlify ou Vercel). Com o app aberto só neste aparelho ou em localhost, use o PDF + código manual.</p>
            </details>
            <details class="help-item">
              <summary>Como instalar no celular ou computador?</summary>
              <p>No <b>Android (Chrome)</b>: menu ⋮ → “Instalar aplicativo” ou “Adicionar à tela inicial”. No <b>iPhone (Safari)</b>: botão Compartilhar → “Adicionar à Tela de Início”. No <b>computador (Chrome/Edge)</b>: ícone de instalar na barra de endereço. O app funciona offline depois de aberto uma vez. O botão “Instalar app” acima também mostra as instruções.</p>
            </details>
            <details class="help-item">
              <summary>Meus dados ficam salvos onde?</summary>
              <p>Os dados ficam somente neste aparelho, no armazenamento do navegador (IndexedDB, com cópia em localStorage quando disponível). O aplicativo não usa conta nem envia dados para servidores. Cada dispositivo mantém seus próprios dados. Para transferir informações entre aparelhos, exporte um backup JSON em “Dados e backup” e importe o arquivo no outro dispositivo. Limpar os dados do navegador pode apagar tudo; mantenha cópias de segurança em local seguro.</p>
            </details>
            <details class="help-item">
              <summary>Como funciona a licença e o modo de avaliação?</summary>
              <p>Sem uma chave ativada, o sistema funciona em <b>Modo Avaliação</b> por ${LP.store.LICENSE.TRIAL_DAYS} dias com todos os recursos liberados. Depois desse período (ou quando uma licença mensal expira), a criação de <b>novos orçamentos e OS</b> fica bloqueada — mas consultar orçamentos/OS antigos, emitir PDFs e exportar o backup <b>.json</b> continuam liberados. Para ativar, copie o <b>Código deste Aparelho</b> exibido acima (4 letras/números, ex.: A8F2) e informe a chave gerada para ele no campo <b>Chave de ativação</b>: <b>OFICINA-AAAA-MM-APARELHO-HASH</b> (mensal, vale até o fim do mês indicado) ou <b>OFICINA-VITALICIA-APARELHO-HASH</b> (vitalícia, nunca expira). A mesma chave não ativa outro celular/computador; a licença fica salva somente neste aparelho e é preservada ao importar backups antigos.</p>
            </details>
            <details class="help-item">
              <summary>Como funcionam o estoque e o custo dos serviços?</summary>
              <p>Insumos cadastrados em <b>Estoque</b> podem ser adicionados aos itens de um orçamento. Quando o veículo entra em produção (funilaria, pintura, montagem, pronto ou entregue), o app dá baixa automática na quantidade usada. Se a OS voltar para aprovação, o estoque é estornado. O lucro de cada OS é a soma dos preços de venda menos os custos dos itens.</p>
            </details>
            <div class="about-line">Feito para oficinas de funilaria, pintura e estética automotiva. Funciona offline e pode ser publicado como site estático.</div>
          </section>
        </div>
      </div>`;
    setTimeout(() => { if (LP.actions.loadStorageInfo) LP.actions.loadStorageInfo(); }, 30);
  };

  /* ============================================================
   *  PÁGINA PÚBLICA DE APROVAÇÃO DO ORÇAMENTO
   * ============================================================ */
  LP.views.approvalKey = function (p) { return 'lp1_appr_' + (p.id || 'x') + '_' + p.n; };

  function invalidApprovalHTML() {
    return `<div class="apr-invalid">
      <div class="apr-invalid-ic">${ico('alert', 30)}</div>
      <h1>Link de aprovação inválido</h1>
      <p>Este link parece estar incompleto ou corrompido. Peça à oficina para enviar o orçamento novamente.</p>
    </div>`;
  }

  LP.views.approval = function (params, query) {
    const root = document.getElementById('approval-root');
    if (!root) return;
    const raw = (query && query.p) || '';
    let p = null;
    try { p = raw ? LP.doc.decodeApprovalParam(raw) : null; } catch (err) { p = null; }
    if (!p || !p.n || !p.cl || !Array.isArray(p.it)) {
      document.title = 'Link inválido · Orçamento';
      root.innerHTML = invalidApprovalHTML();
      return;
    }
    const n = p.n;
    const accent = /^#[0-9a-fA-F]{6}$/.test(p.co || '') ? p.co : '#f2c230';
    const ink = LP.doc.accentInk(accent);
    const tpl = p.tpl === 'c' ? 'classic' : 'modern';
    const A = LP.app.approval = LP.app.approval || { key: '', payload: null, step: 'view', result: null };
    const key = `${p.id || ''}|${p.n}|${p.t}`;
    if (A.key !== key) {
      A.key = key;
      A.payload = p;
      A.step = 'view';
      A.result = null;
      try {
        const saved = sessionStorage.getItem(LP.views.approvalKey(p));
        if (saved) {
          const r = JSON.parse(saved);
          if (r && r.code && r.name) { A.result = r; A.step = 'done'; }
        }
      } catch (err) { /* ignora */ }
    }
    const validUntil = U.fmtDate(U.addDays(p.cd || U.todayISO(), U.num(p.vl || 7)));
    const ini = String(p.cn || 'Oficina').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const items = (p.it || []).filter((it) => Array.isArray(it) && it[0]);
    const itemsHTML = items.map((it, i) => `<div class="apr-item">
        <span class="apr-item-n">${String(i + 1).padStart(2, '0')}</span>
        <span class="apr-item-name">${e(it[0])}</span>
        <span class="apr-item-qty">${U.n1(it[1] || 1)} × ${U.BRL(it[2])}</span>
        <b class="apr-item-total">${U.BRL(U.num(it[1] || 1) * U.num(it[2]))}</b>
      </div>`).join('') || `<div class="apr-item"><span class="apr-item-name">Serviços conforme descrição</span><b class="apr-item-total">${U.BRL(p.t)}</b></div>`;

    let actionHTML = '';
    if (A.step === 'done' && A.result) {
      const r = A.result;
      const msg = `Olá! Sou ${r.name} e aprovo o orçamento nº ${n} no valor de ${U.BRL(p.t)}. Código de aprovação: ${r.code}`;
      actionHTML = `<section class="apr-action apr-done">
        <div class="apr-done-ic">${ico('checkCircle', 40)}</div>
        <h3>Orçamento aprovado!</h3>
        <p>Obrigado, <b>${e(r.name)}</b>. Envie o código abaixo para <b>${e(p.cn)}</b> confirmar a aprovação.</p>
        <div class="apr-code-box"><small>Código de aprovação</small><code id="apr-code-text">${e(r.code)}</code></div>
        <div class="apr-cta">
          ${p.cp ? `<a class="btn apr-primary" href="${U.waLink(p.cp, msg)}" target="_blank" rel="noopener">${ico('whatsapp', 18)} Enviar no WhatsApp</a>` : ''}
          <button type="button" class="btn apr-ghost" onclick="LP.actions.apprCopyCode()">${ico('copy', 16)} Copiar código</button>
          <button type="button" class="btn apr-ghost" onclick="LP.actions.apprPrint()">${ico('printer', 16)} Imprimir comprovante</button>
        </div>
        <p class="apr-fine">Aprovado em ${e(U.fmtStamp(r.at))} · ${e(p.cn)}</p>
      </section>`;
    } else if (A.step === 'confirm') {
      actionHTML = `<section class="apr-action apr-form">
        <h3>Confirmar aprovação</h3>
        <p>Digite seu nome para registrar a aprovação do orçamento <b>nº ${e(n)}</b> no valor de <b>${U.BRL(p.t)}</b>.</p>
        <div class="field"><label for="apr-name">Seu nome completo *</label><input class="input apr-input" id="apr-name" maxlength="80" autocomplete="name" placeholder="Nome de quem está aprovando"></div>
        <label class="check-line"><input type="checkbox" id="apr-ok"> <span>Li e concordo com os itens, valores, prazo e condições deste orçamento.</span></label>
        <div class="apr-cta">
          <button type="button" class="btn apr-primary" onclick="LP.actions.apprConfirm()">${ico('checkCircle', 18)} Confirmar aprovação</button>
          <button type="button" class="btn apr-ghost" onclick="LP.actions.apprBack()">Voltar</button>
        </div>
        <p class="apr-fine">Esta confirmação gera um código de aprovação com data e hora. Nenhum pagamento é feito aqui.</p>
      </section>`;
    } else if (A.step === 'adjust') {
      actionHTML = `<section class="apr-action apr-form">
        <h3>Pedir um ajuste</h3>
        <p>Quer mudar algo neste orçamento? Escreva abaixo e envie para a oficina pelo WhatsApp.</p>
        <div class="field"><label for="apr-adjust">O que você gostaria de ajustar?</label><textarea class="textarea apr-input" id="apr-adjust" rows="3" placeholder="Ex.: incluir polimento no capô, mudar a forma de pagamento..."></textarea></div>
        <div class="apr-cta">
          <button type="button" class="btn apr-primary" onclick="LP.actions.apprSendAdjust()">${ico('whatsapp', 17)} Enviar pedido de ajuste</button>
          <button type="button" class="btn apr-ghost" onclick="LP.actions.apprBack()">Voltar</button>
        </div>
      </section>`;
    } else {
      actionHTML = `<section class="apr-action">
        <div class="apr-cta">
          <button type="button" class="btn apr-primary apr-btn-lg" onclick="LP.actions.apprStart()">${ico('checkCircle', 21)} Aprovar orçamento</button>
          <button type="button" class="btn apr-ghost" onclick="LP.actions.apprAdjustOpen()">${ico('message', 16)} Pedir um ajuste</button>
        </div>
        <p class="apr-fine">Ao aprovar, você recebe um código de aprovação para enviar à oficina. Esta página não faz cobranças nem pede dados bancários.</p>
      </section>`;
    }

    document.title = `Orçamento nº ${n} · ${p.cn}`;
    root.innerHTML = `
      <div class="apr-page tpl-${tpl}" style="--acc:${accent};--acc-ink:${ink}">
        <header class="apr-top">
          <div class="apr-brand">
            <div class="apr-logo">${e(ini)}</div>
            <div><b>${e(p.cn)}</b>${(p.ct || p.ci) ? `<small>${[p.ct, p.ci].filter(Boolean).map(e).join(' · ')}</small>` : ''}</div>
          </div>
          <span class="apr-badge">${ico('file', 14)} Orçamento nº ${e(n)}</span>
        </header>

        <main class="apr-card">
          <section class="apr-hero">
            <div class="apr-hero-l">
              <span class="apr-kicker">Proposta para</span>
              <h1>${e(p.cl)}</h1>
              <p>${ico('car', 16)} ${e(p.vh || 'Veículo')}${p.pl ? ` <span class="apr-plate">${e(p.pl)}</span>` : ''}</p>
            </div>
            <div class="apr-hero-r">
              <small>Valor total</small>
              <b>${U.BRL(p.t)}</b>
              ${U.num(p.d) > 0 ? `<small>desconto de ${U.BRL(p.d)} já incluído</small>` : `<small>à vista ou conforme condições</small>`}
            </div>
          </section>

          <div class="apr-meta">
            <div><small>Emitido em</small><b>${U.fmtDate(p.cd || U.todayISO())}</b></div>
            <div><small>Válido até</small><b>${validUntil}</b></div>
            ${p.pm ? `<div><small>Pagamento previsto</small><b>${e(p.pm)}</b></div>` : ''}
            <div><small>Garantia</small><b>${U.n0(p.wd || 90)} dias</b></div>
          </div>

          <section class="apr-section">
            <h2>Serviços e itens</h2>
            <div class="apr-items">${itemsHTML}</div>
            <div class="apr-sum">
              <div><span>Subtotal</span><b>${U.BRL(p.sub)}</b></div>
              ${U.num(p.d) > 0 ? `<div><span>Desconto</span><b>− ${U.BRL(p.d)}</b></div>` : ''}
              <div class="apr-sum-total"><span>Total</span><b>${U.BRL(p.t)}</b></div>
            </div>
          </section>

          ${(p.st && p.st.length) ? `<section class="apr-section">
            <h2>Etapas do serviço</h2>
            <div class="apr-steps">${p.st.map((st, i) => `<span><i>${i + 1}</i>${e(st)}</span>`).join('')}</div>
          </section>` : ''}

          ${p.pt ? `<section class="apr-section">
            <h2>Condições de pagamento</h2>
            <p class="apr-text">${e(p.pt)}</p>
          </section>` : ''}

          ${p.nt ? `<section class="apr-section">
            <h2>Observações</h2>
            <p class="apr-text">${e(p.nt)}</p>
          </section>` : ''}

          ${actionHTML}
        </main>

        <footer class="apr-footer">
          ${p.ft ? `<p class="apr-ft-msg">${e(p.ft)}</p>` : ''}
          <p>${e(p.cn)}${p.ct ? ` · ${e(p.ct)}` : ''} · Orçamento gerado em <b>${e(U.fmtDate(p.cd || U.todayISO()))}</b></p>
        </footer>
      </div>`;
  };

  /* ============================================================
   *  LICENÇA EXPIRADA — TELA DE BLOQUEIO SUAVE (NOVO ORÇAMENTO)
   * ============================================================ */
  LP.views.licenseBlocked = function () {
    const state = LP.store.state;
    const lic = LP.store.licenseStatus(state);
    const deviceId = LP.store.getDeviceId();
    return `<div class="page license-blocked-page">
      <div class="card license-blocked-card">
        <div class="lb-ic">${ico('lock', 30)}</div>
        <span class="eyebrow">Licença do sistema</span>
        <h2>${e(lic.label)}</h2>
        <p class="lb-detail">${e(lic.detail)}</p>
        <div class="lb-device">
          <span>Código deste Aparelho: <b id="lb-device-code">${e(deviceId)}</b></span>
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
            <label for="lb-license-key">Chave de ativação</label>
            <div class="license-input-row">
              <input class="input license-input" id="lb-license-key" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="OFICINA-AAAA-MM-${e(deviceId)}-HASH" value="${e(lic.key || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();LP.actions.activateLicense('lb-license-key');}">
              <button type="button" class="btn btn-primary" onclick="LP.actions.activateLicense('lb-license-key')">${ico('shield', 16)} Ativar licença</button>
            </div>
            <small class="field-hint">Cole a chave gerada para este aparelho: OFICINA-AAAA-MM-${e(deviceId)}-HASH (mensal, vale até o fim do mês) ou OFICINA-VITALICIA-${e(deviceId)}-HASH (vitalícia, não expira). Chaves de outro aparelho são recusadas.</small>
          </div>
        </div>
        <div class="row-btns lb-actions">
          <button type="button" class="btn btn-primary" onclick="LP.app.go('#/inicio')">${ico('home', 16)} Ir para o início</button>
          <button type="button" class="btn btn-soft" onclick="LP.app.go('#/servicos')">${ico('list', 16)} Ver orçamentos e OS</button>
          <button type="button" class="btn btn-soft" onclick="LP.app.go('#/config')">${ico('settings', 16)} Configurações</button>
          <button type="button" class="btn btn-soft" onclick="LP.actions.backupExport()">${ico('download', 16)} Exportar backup (.json)</button>
        </div>
      </div>
    </div>`;
  };
})();
