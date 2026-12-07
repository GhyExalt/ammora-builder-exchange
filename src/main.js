import './style.css';
import { AmmoraRouteClient, giwaSepoliaAutoRouteDeployment } from '@ammora-protocol/sdk';
import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  erc20Abi,
  formatUnits,
  http,
  parseUnits,
} from 'viem';

const RPC_URL = 'https://sepolia-rpc.giwa.io';
const EXPLORER = 'https://sepolia-explorer.giwa.io';
const WETH = '0x4200000000000000000000000000000000000006';

export const giwaSepolia = defineChain({
  id: 91342,
  name: 'GIWA Sepolia',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: 'GIWA Explorer', url: EXPLORER } },
  testnet: true,
});

// Pool inventory discovered and authenticated with AmmoraRouteClient.discoverPools()
// on GIWA Sepolia. Quotes and execution plans are always refreshed live by the SDK.
export const MARKETS = [
  { symbol: 'CGN', name: 'Cengengesan', decimals: 9, token: '0x81E3735401B13a74Bc665ACA120D0E13c21262B8', pool: '0x79F80B812CAd291Dd6460Af8014404B4f3833f0E' },
  { symbol: 'GND', name: 'Gondrong', decimals: 9, token: '0x0210bf19F8A7933e9be1eF9c5F7A28ff9EDF2eeF', pool: '0xaa53D7Ca9F20604Ca206f88adcF065223068CF71' },
  { symbol: 'BJT', name: 'Bejat', decimals: 9, token: '0x620A24A63d34d2dFBF458C29b2313c1bd2645809', pool: '0xf6ADb109B0506E2Ccb8b8c675031570E722Bd5f7' },
  { symbol: 'KDT', name: 'Kudet', decimals: 9, token: '0x4290C0120FE8466c8fb6dCe24Fa7CFC42721B0B2', pool: '0xFb67aE23dD552c30A9a731Cddb681b0863D29c1F' },
  { symbol: 'NYS', name: 'Nyasar', decimals: 9, token: '0xeAe76cB9e852C5f6c75f74B0a7b85D348Fc98496', pool: '0x80038AF5133266dd8e7EEC6a3Ef8597682A3E67A' },
  { symbol: 'CONGKLAK', name: 'Congklak', decimals: 9, token: '0x688D14773c466c206d81b00F9a88E34258D212f1', pool: '0x825eC22481df76a0EA636BCc91869885845602EE' },
  { symbol: 'BHL', name: 'Bahlul', decimals: 9, token: '0xE2dc43b96cc27241A67D20C06Bc6Cb4b77a3d3DA', pool: '0x552715199119C515282219D07574E316fb2ab586' },
  { symbol: 'GBL', name: 'Geblek', decimals: 9, token: '0xeBBDafDE771a61092595BBAa75543B1cD9F5a43c', pool: '0x5f17d14344F20B7751e9bE28DF81b38adB50fb08' },
];

const publicClient = createPublicClient({ chain: giwaSepolia, transport: http(RPC_URL) });
const state = {
  market: MARKETS[0],
  direction: 'buy',
  account: null,
  quote: null,
  prepared: null,
  routeClient: null,
  busy: false,
};

const short = (value) => `${value.slice(0, 6)}…${value.slice(-4)}`;
const fmt = (value, decimals) => {
  const text = formatUnits(value, decimals);
  const [whole, fraction = ''] = text.split('.');
  return fraction ? `${whole}.${fraction.slice(0, 8).replace(/0+$/, '')}`.replace(/\.$/, '') : whole;
};

document.querySelector('#app').innerHTML = `
  <div class="glow glow-a"></div><div class="glow glow-b"></div>
  <header>
    <a class="brand" href="#"><span class="mark">A</span><span>Allintrx<em>Exchange</em></span></a>
    <nav><a href="#trade">Trade</a><a href="#markets">Markets</a><a href="#sdk">SDK proof</a></nav>
    <button id="walletBtn" class="wallet">Connect wallet</button>
  </header>
  <main>
    <section class="hero">
      <div>
        <div class="eyebrow"><span class="dot"></span> GIWA Sepolia · Chain 91342 · Testnet only</div>
        <h1>Trade launch-curve markets with <span>Ammora routes.</span></h1>
        <p>A working exchange interface powered by <code>@ammora-protocol/sdk@0.3.9</code>. Live quotes, reviewed transaction plans, exact approvals, and wallet-signed execution — no private keys, no auto-signing.</p>
        <div class="hero-actions"><a class="primary-link" href="#trade">Start trading</a><a class="ghost-link" href="https://docs.ammora.org" target="_blank" rel="noreferrer">Ammora docs ↗</a></div>
      </div>
      <div class="status-card">
        <div><small>Network block</small><strong id="block">Loading…</strong></div>
        <div><small>SDK deployment</small><strong>${giwaSepoliaAutoRouteDeployment.slot}</strong></div>
        <div><small>Launch factory</small><a target="_blank" rel="noreferrer" href="${EXPLORER}/address/${giwaSepoliaAutoRouteDeployment.contracts.launch.factory}">${short(giwaSepoliaAutoRouteDeployment.contracts.launch.factory)} ↗</a></div>
        <div><small>Config registry</small><a target="_blank" rel="noreferrer" href="${EXPLORER}/address/${giwaSepoliaAutoRouteDeployment.contracts.launch.configRegistry}">${short(giwaSepoliaAutoRouteDeployment.contracts.launch.configRegistry)} ↗</a></div>
      </div>
    </section>

    <section class="layout" id="trade">
      <div class="panel markets" id="markets">
        <div class="panel-head"><div><small>AMMORA DBC POOLS</small><h2>Markets</h2></div><span>${MARKETS.length} live pools</span></div>
        <input id="search" class="search" placeholder="Search token or pool…" autocomplete="off" />
        <div id="marketList" class="market-list"></div>
        <p class="note">Inventory was discovered from finalized factory logs with the SDK. Every quote is re-read from chain state before planning.</p>
      </div>

      <div class="panel trade">
        <div class="panel-head"><div><small>EXACT-INPUT SWAP</small><h2 id="pairTitle">WETH → CGN</h2></div><span class="badge">SDK quote</span></div>
        <div class="tabs"><button id="buyTab" class="active">Buy token</button><button id="sellTab">Sell token</button></div>
        <label>You pay</label>
        <div class="amount-box"><input id="amount" inputmode="decimal" value="0.001" /><strong id="paySymbol">WETH</strong></div>
        <div class="row"><label>Slippage</label><select id="slippage"><option value="50">0.50%</option><option value="100" selected>1.00%</option><option value="300">3.00%</option></select></div>
        <button id="quoteBtn" class="primary">Get live Ammora quote</button>
        <div id="quoteBox" class="quote-box empty">Choose a market and request a quote. The SDK will bind it to a block and expiry.</div>
        <button id="prepareBtn" class="secondary" disabled>Prepare reviewed transaction</button>
        <div id="planBox" class="plan-box"></div>
        <button id="executeBtn" class="danger" disabled>Execute with connected wallet</button>
        <p class="warning">Testnet assets have no monetary value. Review every wallet prompt. Execution is never automatic.</p>
      </div>
    </section>

    <section class="proof" id="sdk">
      <div><small>BUILDER MISSION</small><h2>How the Ammora SDK is used</h2></div>
      <div class="proof-grid">
        <article><b>01 · Deployment catalog</b><p><code>giwaSepoliaAutoRouteDeployment</code> pins chain 91342, factory, registry and routers.</p></article>
        <article><b>02 · Pool discovery</b><p><code>AmmoraRouteClient.discoverPools()</code> authenticated the DBC pool inventory from RPC logs.</p></article>
        <article><b>03 · Live routing</b><p><code>quoteExactIn()</code> returns expected/minimum output, fees, hops, approvals, block and expiry.</p></article>
        <article><b>04 · Reviewed execution</b><p><code>prepareExactIn()</code> and <code>execute()</code> keep signing inside the user's wallet.</p></article>
      </div>
    </section>
  </main>
  <footer>Built for the Ammora Builder Mission · GIWA Sepolia testnet · Not financial advice</footer>
`;

const $ = (id) => document.getElementById(id);

function renderMarkets(filter = '') {
  const query = filter.trim().toLowerCase();
  $('marketList').innerHTML = MARKETS
    .filter((m) => `${m.symbol} ${m.name} ${m.token} ${m.pool}`.toLowerCase().includes(query))
    .map((m) => `
      <button class="market ${m.pool === state.market.pool ? 'selected' : ''}" data-pool="${m.pool}">
        <span class="token-icon">${m.symbol.slice(0, 2)}</span>
        <span><b>${m.symbol} / WETH</b><small>${m.name} · DBC pool ${short(m.pool)}</small></span>
        <span class="arrow">›</span>
      </button>`)
    .join('') || '<p class="note">No market matches that search.</p>';
  document.querySelectorAll('.market').forEach((button) => {
    button.onclick = () => {
      state.market = MARKETS.find((m) => m.pool === button.dataset.pool);
      resetQuote();
      renderMarkets($('search').value);
      updatePair();
    };
  });
}

function updatePair() {
  const buy = state.direction === 'buy';
  $('pairTitle').textContent = buy ? `WETH → ${state.market.symbol}` : `${state.market.symbol} → WETH`;
  $('paySymbol').textContent = buy ? 'WETH' : state.market.symbol;
  $('buyTab').classList.toggle('active', buy);
  $('sellTab').classList.toggle('active', !buy);
}

function resetQuote() {
  state.quote = null;
  state.prepared = null;
  state.routeClient = null;
  $('quoteBox').className = 'quote-box empty';
  $('quoteBox').textContent = 'Choose a market and request a quote. The SDK will bind it to a block and expiry.';
  $('planBox').innerHTML = '';
  $('prepareBtn').disabled = true;
  $('executeBtn').disabled = true;
}

function setBusy(busy, label) {
  state.busy = busy;
  $('quoteBtn').disabled = busy;
  $('quoteBtn').textContent = busy ? label : 'Get live Ammora quote';
}

async function makeRouteClient(walletClient) {
  const block = await publicClient.getBlockNumber();
  $('block').textContent = block.toLocaleString('en-US');
  return AmmoraRouteClient.create({
    client: publicClient,
    verificationBlock: block,
    wallet: walletClient,
    pools: [{
      model: 'dbc',
      pool: state.market.pool,
      baseToken: state.market.token,
      quoteToken: WETH,
    }],
  });
}

async function getQuote() {
  if (state.busy) return;
  resetQuote();
  setBusy(true, 'Reading Ammora route…');
  try {
    const buy = state.direction === 'buy';
    const tokenIn = buy ? WETH : state.market.token;
    const tokenOut = buy ? state.market.token : WETH;
    const decimalsIn = buy ? 18 : state.market.decimals;
    const decimalsOut = buy ? state.market.decimals : 18;
    const amountIn = parseUnits($('amount').value.trim(), decimalsIn);
    if (amountIn <= 0n) throw new Error('Enter an amount greater than zero.');

    state.routeClient = await makeRouteClient();
    const quote = await state.routeClient.quoteExactIn({
      tokenIn,
      tokenOut,
      amountIn,
      slippageBps: Number($('slippage').value),
      recipient: state.account || undefined,
    });
    state.quote = quote;
    const outSymbol = buy ? state.market.symbol : 'WETH';
    const feeDecimals = quote.fees.token?.toLowerCase() === WETH.toLowerCase() ? 18 : state.market.decimals;
    $('quoteBox').className = 'quote-box';
    $('quoteBox').innerHTML = `
      <div><small>Expected output</small><strong>${fmt(quote.expectedAmountOut, decimalsOut)} ${outSymbol}</strong></div>
      <div><small>Minimum after slippage</small><strong>${fmt(quote.minimumAmountOut, decimalsOut)} ${outSymbol}</strong></div>
      <div><small>SDK fee</small><strong>${fmt(quote.fees.total, feeDecimals)} ${quote.fees.token?.toLowerCase() === WETH.toLowerCase() ? 'WETH' : state.market.symbol}</strong></div>
      <div><small>Route</small><strong>${quote.providerId} · ${quote.hops.length} hop · ${quote.hops[0].model.toUpperCase()}</strong></div>
      <div><small>Quote block / expiry</small><strong>${quote.quoteBlockNumber.toString()} · ${new Date(quote.expiresAtMs).toLocaleTimeString()}</strong></div>
      <div><small>Execution target</small><a target="_blank" rel="noreferrer" href="${EXPLORER}/address/${quote.executionTarget}">${short(quote.executionTarget)} ↗</a></div>`;
    $('prepareBtn').disabled = !state.account;
    if (!state.account) $('planBox').innerHTML = '<p class="note">Connect a wallet to prepare the reviewed transaction plan.</p>';
  } catch (error) {
    $('quoteBox').className = 'quote-box error';
    $('quoteBox').textContent = error.shortMessage || error.message || String(error);
  } finally {
    setBusy(false);
  }
}

async function connectWallet() {
  if (!window.ethereum) {
    $('planBox').innerHTML = '<p class="note error-text">No injected wallet found. Quotes still work read-only.</p>';
    return;
  }
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  state.account = accounts[0];
  try {
    await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x164ce' }] });
  } catch (error) {
    if (error.code !== 4902) throw error;
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x164ce',
        chainName: 'GIWA Sepolia',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        rpcUrls: [RPC_URL],
        blockExplorerUrls: [EXPLORER],
      }],
    });
  }
  $('walletBtn').textContent = short(state.account);
  $('prepareBtn').disabled = !state.quote;
  if (state.quote) $('planBox').innerHTML = '<p class="note">Wallet connected. Prepare the plan to inspect approvals and calldata.</p>';
}

async function prepare() {
  if (!state.quote || !state.account) return;
  $('prepareBtn').disabled = true;
  $('prepareBtn').textContent = 'Preparing with SDK…';
  try {
    const walletClient = createWalletClient({ chain: giwaSepolia, transport: custom(window.ethereum), account: state.account });
    state.routeClient = await makeRouteClient(walletClient);
    // Re-quote with the connected recipient so the plan is bound to this wallet.
    const buy = state.direction === 'buy';
    state.quote = await state.routeClient.quoteExactIn({
      tokenIn: buy ? WETH : state.market.token,
      tokenOut: buy ? state.market.token : WETH,
      amountIn: state.quote.amountIn,
      slippageBps: Number($('slippage').value),
      recipient: state.account,
    });
    state.prepared = await state.routeClient.prepareExactIn(state.quote, {
      payer: state.account,
      recipient: state.account,
      funding: { kind: 'direct-approval' },
    });
    const tx = state.prepared.transaction;
    const approvals = state.prepared.approvalRequirements
      .map((a) => `${short(a.token)} → spender ${short(a.spender)} · ${a.amount.toString()} raw`)
      .join('<br>') || 'None';
    $('planBox').innerHTML = `
      <div class="plan">
        <b>Reviewed SDK plan</b>
        <span>Target <a target="_blank" rel="noreferrer" href="${EXPLORER}/address/${tx.to}">${short(tx.to)} ↗</a></span>
        <span>Value ${tx.value?.toString() || '0'} wei</span>
        <span>Calldata ${tx.data.slice(0, 18)}… (${(tx.data.length - 2) / 2} bytes)</span>
        <span>Approvals<br>${approvals}</span>
      </div>`;
    $('executeBtn').disabled = false;
  } catch (error) {
    $('planBox').innerHTML = `<p class="note error-text">${error.shortMessage || error.message}</p>`;
  } finally {
    $('prepareBtn').disabled = false;
    $('prepareBtn').textContent = 'Prepare reviewed transaction';
  }
}

async function execute() {
  if (!state.prepared || !state.account) return;
  if (!window.confirm('Execute this GIWA Sepolia testnet swap with your connected wallet?')) return;
  $('executeBtn').disabled = true;
  $('executeBtn').textContent = 'Waiting for wallet…';
  try {
    const walletClient = createWalletClient({ chain: giwaSepolia, transport: custom(window.ethereum), account: state.account });
    const result = await state.routeClient.execute(state.prepared, {
      wallet: walletClient,
      sendApprovals: true,
      exactApproval: true,
      simulate: true,
      onStatus: (status) => { $('executeBtn').textContent = `SDK: ${status.type}`; },
    });
    $('planBox').innerHTML = `<p class="note success">Swap confirmed. <a target="_blank" rel="noreferrer" href="${EXPLORER}/tx/${result.hash}">${short(result.hash)} ↗</a></p>`;
  } catch (error) {
    $('planBox').innerHTML = `<p class="note error-text">${error.shortMessage || error.message}</p>`;
    $('executeBtn').disabled = false;
  } finally {
    $('executeBtn').textContent = 'Execute with connected wallet';
  }
}

$('search').oninput = (event) => renderMarkets(event.target.value);
$('buyTab').onclick = () => { state.direction = 'buy'; $('amount').value = '0.001'; resetQuote(); updatePair(); };
$('sellTab').onclick = () => { state.direction = 'sell'; $('amount').value = '1'; resetQuote(); updatePair(); };
$('quoteBtn').onclick = getQuote;
$('walletBtn').onclick = () => connectWallet().catch((e) => { $('planBox').innerHTML = `<p class="note error-text">${e.message}</p>`; });
$('prepareBtn').onclick = prepare;
$('executeBtn').onclick = execute;
$('amount').oninput = resetQuote;
$('slippage').onchange = resetQuote;

renderMarkets();
updatePair();
publicClient.getBlockNumber()
  .then((block) => { $('block').textContent = block.toLocaleString('en-US'); })
  .catch(() => { $('block').textContent = 'RPC unavailable'; });

// Read token metadata once so the UI fails visibly if a seeded market is stale.
Promise.all(MARKETS.map(async (market) => {
  const symbol = await publicClient.readContract({ address: market.token, abi: erc20Abi, functionName: 'symbol' });
  if (symbol !== market.symbol) throw new Error(`Market metadata mismatch for ${market.symbol}`);
})).catch((error) => {
  $('quoteBox').className = 'quote-box error';
  $('quoteBox').textContent = `Market metadata check failed: ${error.shortMessage || error.message}`;
});
