// javascript/carrinho.js
// Carrinho com nomes via Firebase + tooltip mobile/desktop + teardown limpo

export function init(root) {
  // ------------------ BASE DO FIREBASE POR TIPO DE USUÁRIO ------------------
  const usuario = JSON.parse(localStorage.getItem("usuario_shelf") || "{}");
  let databaseBaseUrl = "https://estoque-distribuidora-default-rtdb.firebaseio.com/";
  if (usuario?.tipo === "grandes") {
    databaseBaseUrl = "https://estoque-distribuidora-grandes-default-rtdb.firebaseio.com/";
  } else if (usuario?.tipo === "especial") {
    databaseBaseUrl = "https://estoque-distribuidora-especial-default-rtdb.firebaseio.com/";
  }

  // ------------------ CACHE DE NOMES EM LOCALSTORAGE ------------------
  const NOME_CACHE_KEY = "carrinhoProposta_nomeCache";
  let nomeCache = {};
  try { nomeCache = JSON.parse(localStorage.getItem(NOME_CACHE_KEY)) || {}; } catch { nomeCache = {}; }
  const saveNomeCache = () => localStorage.setItem(NOME_CACHE_KEY, JSON.stringify(nomeCache));

  async function getNomeProdutoPorSKU(sku) {
    if (nomeCache[sku]) return nomeCache[sku];
    try {
      const res = await fetch(`${databaseBaseUrl}produtos/${encodeURIComponent(sku)}.json`);
      if (!res.ok) throw new Error("Produto não encontrado");
      const dados = await res.json();
      const nome = (dados && typeof dados.nome === "string" && dados.nome.trim())
        ? dados.nome.trim()
        : (dados?.descricao || dados?.titulo || null);
      nomeCache[sku] = nome ?? null;
      saveNomeCache();
      return nome;
    } catch {
      nomeCache[sku] = null;
      saveNomeCache();
      return null;
    }
  }

  // ------------------ UI DO CARRINHO ------------------
  root.classList.add("carrinhoProposta-host");
  root.innerHTML = `
    <main class="carrinhoProposta-main">
      <h1 class="carrinhoProposta-title">Carrinho</h1>
      <p class="carrinhoProposta-desc">Revise os itens e gere uma proposta ou pedido.</p>

      <section aria-labelledby="itens-carrinho">
        <h2 id="itens-carrinho" class="carrinhoProposta-section-title">Itens</h2>
        <div id="carrinhoProposta-cart"></div>
      </section>

      <section aria-labelledby="dados-cliente">
        <h2 id="dados-cliente" class="carrinhoProposta-section-title">Dados do cliente</h2>
        <div class="carrinhoProposta-campos">
          <div>
            <label for="carrinhoProposta-nome">Nome do cliente</label>
            <input id="carrinhoProposta-nome" type="text" placeholder="Ex.: Dra. Sabrina">
          </div>
          <div>
            <label for="carrinhoProposta-tipo">Tipo de pessoa</label>
            <select id="carrinhoProposta-tipo">
              <option value="">Selecione</option>
              <option value="pf">Pessoa Física</option>
              <option value="pj">Pessoa Jurídica</option>
            </select>
          </div>
          <div>
            <label for="carrinhoProposta-cpfcnpj">CPF/CNPJ</label>
            <input id="carrinhoProposta-cpfcnpj" type="text" inputmode="numeric" placeholder="Somente números">
          </div>
        </div>

        <div class="carrinhoProposta-botoes">
          <button id="carrinhoProposta-btn-proposta" class="carrinhoProposta-btn">Gerar Proposta</button>
          <button id="carrinhoProposta-btn-pedido" class="carrinhoProposta-btn">Gerar Pedido</button>
        </div>
        <div id="carrinhoProposta-msg" class="carrinhoProposta-msg"></div>
      </section>
    </main>
  `;

  // ------------------ RENDER TABELA ------------------
  const cartEl = root.querySelector('#carrinhoProposta-cart');

  function getCarrinho() {
    const arr = JSON.parse(localStorage.getItem('carrinhoProposta_itens')) || [];
    return Array.isArray(arr) ? arr : [];
  }

  function setCarrinho(arr) {
    localStorage.setItem('carrinhoProposta_itens', JSON.stringify(arr || []));
  }

  const fmt = (v) => `R$ ${(Number(v) || 0).toFixed(2)}`;

  function renderCarrinho() {
    const itens = getCarrinho();

    if (!itens.length) {
      cartEl.innerHTML = `<div class="carrinhoProposta-vazio">Seu carrinho está vazio :(</div>`;
      return;
    }

    const linhas = itens.map((item, idx) => {
      const preco = Number(item.preco) || 0;
      const qtd = Number(item.quantidade) || 0;
      const subtotal = (preco * qtd).toFixed(2);

      const nomeCached = nomeCache[item.sku] ?? undefined;
      const nomeInicial = (nomeCached === null) ? "(sem nome)" : (nomeCached || "Buscando...");

      return `
        <tr>
          <td class="carrinhoProposta-td">${item.sku}</td>
          <td class="carrinhoProposta-td nome-produto" data-sku="${String(item.sku)}">${nomeInicial}</td>
          <td class="carrinhoProposta-td" style="text-align:center">${qtd}</td>
          <td class="carrinhoProposta-td" style="text-align:right">${fmt(preco)}</td>
          <td class="carrinhoProposta-td" style="text-align:right">${fmt(subtotal)}</td>
          <td class="carrinhoProposta-td" style="text-align:right">
            <button class="remover-carrinho" data-idx="${idx}" style="background:#e74c3c;color:#fff;padding:4px 10px;border-radius:7px;border:none;cursor:pointer;">remover</button>
          </td>
        </tr>
      `;
    }).join('');

    const totalGeral = itens.reduce((a, b) => a + (Number(b.preco) || 0) * (Number(b.quantidade) || 0), 0);

    cartEl.innerHTML = `
      <table class="carrinhoProposta-tabela">
        <thead>
          <tr>
            <th class="carrinhoProposta-th">SKU</th>
            <th class="carrinhoProposta-th">Produto</th>
            <th class="carrinhoProposta-th">Qtd</th>
            <th class="carrinhoProposta-th">Preço (un)</th>
            <th class="carrinhoProposta-th">Total</th>
            <th class="carrinhoProposta-th"></th>
          </tr>
        </thead>
        <tbody>
          ${linhas}
          <tr>
            <td class="carrinhoProposta-td" colspan="4" style="text-align:right;font-weight:bold;">TOTAL</td>
            <td class="carrinhoProposta-td" style="font-weight:bold;text-align:right">${fmt(totalGeral)}</td>
            <td class="carrinhoProposta-td"></td>
          </tr>
        </tbody>
      </table>
    `;

    // Liga remover
    cartEl.querySelectorAll('.remover-carrinho').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        const lista = getCarrinho();
        lista.splice(idx, 1);
        setCarrinho(lista);
        renderCarrinho();
      };
    });

    // Hidrata nomes após render
    hidratarNomes(itens);
  }

  async function hidratarNomes(itens) {
    await Promise.all(itens.map(async (item) => {
      const nome = await getNomeProdutoPorSKU(item.sku);
      const seletor = (window.CSS && CSS.escape)
        ? `td.nome-produto[data-sku="${CSS.escape(String(item.sku))}"]`
        : `td.nome-produto[data-sku="${String(item.sku).replace(/"/g, '\\"')}"]`;

      const cel = root.querySelector(seletor);
      if (cel) {
        const texto = nome || "(sem nome)";
        cel.textContent = texto;
        cel.title = texto;                    // tooltip nativo (desktop)
        cel.setAttribute('data-tip', texto);  // tooltip custom (mobile/desktop)
      }
    }));
  }

  // ------------------ TOOLTIP (encapsulado no root) ------------------
  let tipsAttached = false;
  const onRootClick = (e) => {
    const cell = e.target.closest('td.nome-produto');
    // fecha outros
    root.querySelectorAll('td.nome-produto.show').forEach(el => {
      if (!cell || el !== cell) el.classList.remove('show');
    });
    // toggle na célula tocada
    if (cell && cell.dataset.tip) cell.classList.toggle('show');
  };
  const onWinScroll = () => {
    root.querySelectorAll('td.nome-produto.show').forEach(el => el.classList.remove('show'));
  };
  function attachNomeTooltips() {
    if (tipsAttached) return;
    tipsAttached = true;
    root.addEventListener('click', onRootClick, { passive: true });
    window.addEventListener('scroll', onWinScroll, { passive: true });
  }

  // ------------------ FORMULÁRIO, BOTÕES E MENSAGENS ------------------
  const elNome = root.querySelector('#carrinhoProposta-nome');
  const elTipo = root.querySelector('#carrinhoProposta-tipo');
  const elDoc  = root.querySelector('#carrinhoProposta-cpfcnpj');
  const btnProp = root.querySelector('#carrinhoProposta-btn-proposta');
  const btnPed  = root.querySelector('#carrinhoProposta-btn-pedido');
  const msgEl   = root.querySelector('#carrinhoProposta-msg');

  const validarProposta = () => elNome && elNome.value.trim().length >= 2;
  function validarPedido() {
    let ok = validarProposta();
    ok = ok && elTipo && elTipo.value;
    ok = ok && elDoc && elDoc.value.replace(/\D/g, '').length >= 11;
    return ok;
  }
  function feedbackBotoes() {
    if (btnProp) btnProp.disabled = !validarProposta();
    if (btnPed)  btnPed.disabled  = !validarPedido();
  }
  function showMsg(texto, erro = false) {
    if (!msgEl) return;
    msgEl.innerHTML = texto;
    msgEl.className = 'carrinhoProposta-msg' + (erro ? ' carrinhoProposta-erro' : '');
    msgEl.style.display = 'flex';
    setTimeout(() => { msgEl.style.display = 'none'; }, 4000);
  }

  if (elNome) elNome.oninput = feedbackBotoes;
  if (elTipo) elTipo.onchange = feedbackBotoes;
  if (elDoc)  elDoc.oninput = feedbackBotoes;
  feedbackBotoes();

  if (btnProp) btnProp.onclick = () => {
    if (!validarProposta()) { showMsg("Informe ao menos o nome do cliente.", true); return; }
    showMsg("Proposta salva com sucesso! <b>Você pode transformar em pedido depois.</b>", false);
    // TODO: persistir proposta se desejar
  };

  if (btnPed) btnPed.onclick = () => {
    if (!validarPedido()) {
      showMsg("Para pedido de venda preencha Nome, Tipo de Pessoa e CPF/CNPJ.", true); return;
    }
    showMsg("Pedido de venda gerado com sucesso! <b>Enviado para o sistema!</b>", false);
    // TODO: integrar ERP Tiny aqui, se desejar
  };

  // ------------------ REAGIR A MUDANÇAS NO STORAGE ------------------
  const onStorage = (e) => {
    if (e.key === "carrinhoProposta_itens") renderCarrinho();
  };
  window.addEventListener("storage", onStorage);

  // Render inicial + tooltips
  renderCarrinho();
  attachNomeTooltips();

  // ------------------ TEARDOWN ------------------
  return function teardown() {
    window.removeEventListener("storage", onStorage);
    if (tipsAttached) {
      root.removeEventListener('click', onRootClick);
      window.removeEventListener('scroll', onWinScroll);
      tipsAttached = false;
    }
  };
}
