import { address } from '@solana/kit';
import { fetchWalletData, reFetchTransactions } from './solana-fetch.js';

// ─────────────────────────────────────────────
// PUBLIC API — called by your Solana functions
// ─────────────────────────────────────────────

/**
 * Call this to populate all wallet data at once.
 * @param {WalletData} data
 *
 * WalletData shape:
 * {
 *   address:       string,
 *   balance:       number,           // in SOL (e.g. 12.345)
 *   balanceUsd:    string | null,     // e.g. "$180.23" — optional
 *   txnCount:      number | string,   // e.g. 1204 or "1,204+"
 *   lastActivity:  string | null,     // ISO date string or human-readable
 *   accountType:   'wallet' | 'program' | 'unknown',
 *   transactions:  Transaction[],
 * }
 *
 * Transaction shape:
 * {
 *   signature:  string,
 *   status:     'success' | 'fail' | 'pending',
 *   type:       string | null,       // e.g. "Transfer", "Swap", "NFT"
 *   fee:        number | null,       // in SOL (e.g. 0.000005)
 *   timestamp:  string | null,       // ISO or human-readable
 *   timeAgo:    string | null,       // e.g. "2h ago"
 * }
 */
async function renderWallet(data) {
  setLoading(false);

  // Address + type badge
  document.getElementById('display-address').textContent = data.address;
  setAccountTypeBadge(data.accountType);

  // Explorer links
  const addr = encodeURIComponent(data.address);
  document.getElementById('link-solscan').href = `https://solscan.io/account/${addr}`;
  document.getElementById('link-explorer').href = `https://explorer.solana.com/address/${addr}`;
  document.getElementById('link-xray').href = `https://xray.helius.xyz/account/${addr}`;

  // SOL Balance
  const solEl = document.getElementById('stat-balance');
  if (data.balance !== undefined && data.balance !== null) {
    animateNumber(solEl, data.balance, 4, ' SOL');
  } else {
    solEl.textContent = '—';
  }
  document.getElementById('stat-balance-usd').textContent = data.balanceUsd || '';

  // Txn count
  const txnCountEl = document.getElementById('stat-txn-count');
  if (typeof data.txnCount === 'number') {
    animateNumber(txnCountEl, data.txnCount, 0, '');
  } else {
    txnCountEl.textContent = data.txnCount ?? '—';
  }

  // Last activity
  const actEl = document.getElementById('stat-last-activity');
  const actRelEl = document.getElementById('stat-last-activity-rel');
  if (data.lastActivity) {
    const d = new Date(data.lastActivity);
    actEl.textContent = isNaN(d) ? data.lastActivity : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    actRelEl.textContent = isNaN(d) ? '' : timeAgo(d);
  } else {
    actEl.textContent = '—';
  }

  // Account type stat
  const typeEl = document.getElementById('stat-account-type');
  const typeSub = document.getElementById('stat-account-sub');
  typeEl.textContent = data.accountType === 'program' ? 'Program' : data.accountType === 'wallet' ? 'Wallet' : 'Unknown';
  typeSub.textContent = data.accountType === 'program' ? 'executable account' : 'user wallet';

  // Transactions
  await renderTransactions(data.transactions || []);

  // Show results
  document.getElementById('results').classList.add('visible');
  document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Call this to show an error message.
 * @param {string} msg
 */
function renderError(msg) {
  setLoading(false);
  showError(msg);
}

/**
 * Call this to show the loading state (optional — handleSearch calls it automatically).
 */
function setLoading(active) {
  const btn = document.getElementById('search-btn');
  const input = document.getElementById('wallet-input');
  if (active) {
    btn.classList.add('loading');
    btn.disabled = true;
    input.disabled = true;
    hideError();
    document.getElementById('results').classList.remove('visible');
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
    input.disabled = false;
  }
}

// ─────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────

function setAccountTypeBadge(type) {
  const el = document.getElementById('account-type-badge');
  el.className = `account-type-badge ${type || 'unknown'}`;
  if (type === 'wallet') {
    el.innerHTML = '<i class="fa-solid fa-wallet" aria-hidden="true"></i> Wallet';
  } else if (type === 'program') {
    el.innerHTML = '<i class="fa-solid fa-cube" aria-hidden="true"></i> Program';
  } else {
    el.innerHTML = '<i class="fa-solid fa-question" aria-hidden="true"></i> Unknown';
  }
}

// ─────────────────────────────────────────────
// PAGINATION STATE
// ─────────────────────────────────────────────
let _currentPage = 0;   // 1-based display counter
let _nextPageCursor = 0; // Index of the next page to fetch (0-based)

// Page history: array of { txns, cursor } so Prev can re-render without re-fetching.
// Index 0 = page 1, index 1 = page 2, etc.
const _pageCache = [];

/**
 * Called with the FIRST page of transactions (page 1).
 */
async function renderTransactions(txns) {
  _pageCache.length = 0;
  _renderTxnPage(txns);
  _updatePaginationBar();
}

/**
 * PUBLIC — called inside next page btn implementation (see below)
 * to hand the newly fetched transactions to the UI.
 */
async function renderNextPage(txns) {
  _setPageLoading(false);
  await _renderTxnPage(txns);
  _updatePaginationBar();
  document.getElementById('txns-list').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── Internal ──────────────────────────────────

function _renderTxnPage(txns) {
  const list = document.getElementById('txns-list');
  const pill = document.getElementById('txn-count-pill');
  list.innerHTML = '';

  if (!txns || !txns.length) {
    pill.textContent = '0 shown';
    list.innerHTML = '<div class="empty-txns">No recent transactions found for this address.</div>';
    return;
  }
  pill.textContent = `${txns.length} shown · page ${_currentPage}`;

  txns.forEach((tx, i) => {
    const row = document.createElement('div');
    row.className = 'txn-row';
    row.style.animationDelay = `${i * 0.04}s`;

    const shortSig = tx.signature
      ? `${tx.signature.slice(0, 8)}…${tx.signature.slice(-6)}`
      : '—';
    const feeStr = tx.fee != null ? `${Number(tx.fee).toFixed(6)} SOL` : '';
    const timeStr = tx.timeAgo || tx.timestamp || '';
    const typeTag = tx.type ? `<span class="txn-type-tag">${escHtml(tx.type)}</span>` : '';
    const sigLink = tx.signature
      ? `<a href="https://explorer.solana.com/tx/${tx.signature}?cluster=devnet" target="_blank" rel="noopener" title="${tx.signature}">${shortSig}</a>`
      : shortSig;

    row.innerHTML = `
          <span class="txn-status-dot ${tx.status || 'pending'}"></span>
          <span class="txn-sig">${sigLink}</span>
          ${typeTag}
          <div class="txn-meta">
            <div class="txn-fee">${feeStr}</div>
            <div class="txn-time">${escHtml(timeStr)}</div>
          </div>
        `;
    list.appendChild(row);
  });
}

function _updatePaginationBar() {
  const bar = document.getElementById('pagination');
  const info = document.getElementById('pagination-info');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const show = _currentPage > 1 || _currentPage;

  bar.style.display = show ? 'flex' : 'none';
  info.textContent = `Page ${_currentPage}`;
  btnPrev.disabled = _currentPage <= 1;
  btnNext.disabled = !_currentPage;
  btnNext.style.display = _currentPage ? '' : 'none';
}

function _setPageLoading(active) {
  const btnNext = document.getElementById('btn-next');
  const btnPrev = document.getElementById('btn-prev');
  btnNext.classList.toggle('loading-page', active);
  btnPrev.disabled = active;
}


/**
 * Helper — returns the last transaction signature on the current page.
 */
function getLastSignature() {
  const page = _pageCache[_currentPage - 1][0]
  return page.txns?.at(-1)?.signature ?? null;
}

function showError(msg) {
  const el = document.getElementById('error-banner');
  el.textContent = msg;
  el.classList.add('visible');
}

function hideError() {
  document.getElementById('error-banner').classList.remove('visible');
}

function animateNumber(el, target, decimals, suffix) {
  const duration = 900;
  const start = performance.now();
  const startVal = 0;
  const update = (now) => {
    const t = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    const val = startVal + (target - startVal) * ease;
    el.textContent = val.toFixed(decimals) + suffix;
    if (t < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function timeAgo(date) {
  const sec = Math.floor((Date.now() - date) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function escHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─────────────────────────────────────────────
// SEARCH HANDLER
// ─────────────────────────────────────────────

/**
 * Called when the user clicks Explore or presses Enter.
 */
async function handleSearch() {
  const input = document.getElementById('wallet-input');

  setLoading(true);
  try {
    const targetAddress = address(input.value.trim())
    const data = await fetchWalletData(targetAddress);
    _currentPage = 1;
    _nextPageCursor = 1;
    await renderWallet(data);
    const firstPage = [{
      index: 1,
      txns: data.transactions
    }];
    _pageCache.push(firstPage);
    // console.log(_pageCache, `current page is: ${_currentPage}`, `next page is: ${_nextPageCursor}`);
    if (data.hasMore) {
      document.getElementById('pagination').style.display = ''; // Show Next button if more pages are available
      document.getElementById('btn-next').disabled = false;

      // Add event listener for Next button
      document.getElementById('btn-next').addEventListener('click', async (ev) => {
        try {
          _setPageLoading(true);
          if (_nextPageCursor == _currentPage) {
            const before = getLastSignature();
            const nextTxns = await reFetchTransactions(targetAddress, before);
            // disable next and show error if there are no more transactions
            if (nextTxns.length == 0) {
              document.getElementById('btn-next').disabled = true;
              _setPageLoading(false);
              return;
            }
            const lastPageIndex = _pageCache[_pageCache.length - 1][0].index;
            const nextPage = [{
              index: lastPageIndex + 1,
              txns: nextTxns
            }];
            _pageCache.push(nextPage);           
            _currentPage++;
            _nextPageCursor++;
            await renderNextPage(nextTxns);
            _updatePaginationBar();
            // console.log(_pageCache, `current page is: ${_currentPage}`, `next page is: ${_nextPageCursor}`);
          } else if (_nextPageCursor > _currentPage) {
            const newPageTxns = _pageCache[_currentPage][0].txns
            await renderNextPage(newPageTxns);
            _currentPage++;
            _updatePaginationBar();
            if (_nextPageCursor == _currentPage) {
              document.getElementById('btn-next').disabled = true;
              _setPageLoading(false);
              return;
            }
            // console.log(_pageCache, `current page is: ${_currentPage}`, `next page is: ${_nextPageCursor}`);
          }
        } catch (error) {
          _setPageLoading(false);
          renderError('Failed to fetch next page: ' + error.message);
        }
      });

      // Add event listener for Prev button
      document.getElementById('btn-prev').addEventListener('click', () => {
        const prevPageTxns = _pageCache[_currentPage - 2][0].txns;
        _currentPage--;
        _renderTxnPage(prevPageTxns);
        _updatePaginationBar();
        document.getElementById('txns-list').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        //check if we've goten to the last page, to enable next button.
        if (_pageCache[_currentPage + 1][0].txns.length == 0) {
          document.getElementById('btn-next').disabled = false;
        }
        // console.log(_pageCache, `current page is: ${_currentPage}`, `next page is: ${_nextPageCursor}`);
      });

    }
  } catch (error) {
    renderError('Failed to fetch wallet data: ' + error.message);
  }
}

document.getElementById('search-btn').addEventListener('click', handleSearch);

// Enter key triggers search
document.getElementById('wallet-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleSearch();
});