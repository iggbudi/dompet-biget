import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import AddressInput from './components/AddressInput';
import BalanceCard from './components/BalanceCard';
import ChainSelector from './components/ChainSelector';
import ThemeToggle from './components/ThemeToggle';
import TxHistory from './components/TxHistory';

const ConnectWallet = lazy(() => import('./components/ConnectWallet'));
import { useAppConfig } from './hooks/useAppConfig';
import { useAutoRefresh } from './hooks/useAutoRefresh';
import { usePullToRefresh } from './hooks/usePullToRefresh';
import { getChainConfig } from './lib/chains';
import { isMobile } from './lib/platform';
import { disconnectWalletConnect, disconnectWalletConnectTron } from './lib/walletconnect';
import { isValidAddressForChain } from './lib/wallet';
import { useBalance } from './hooks/useBalance';
import { useWallets } from './hooks/useWallets';
import WalletSwitcher from './components/WalletSwitcher';

function getInitialChain() {
  if (typeof window === 'undefined') return 'bnb';
  const queryChain = new URLSearchParams(window.location.search).get('chain');
  return queryChain === 'trx' ? 'trx' : 'bnb';
}

export default function App() {
  const [chain, setChain] = useState(getInitialChain);
  const [activeAddress, setActiveAddress] = useState('');
  const [connectionType, setConnectionType] = useState(null);
  const [connectError, setConnectError] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const { config } = useAppConfig();
  const { data, loading, refreshing, error, fetchBalance, setError, reset } = useBalance();
  const { wallets, activeWalletId, addWallet, removeWallet, selectWallet } = useWallets();

  const loadBalance = useCallback(
    async (address, selectedChain = chain, options = {}) => {
      if (!address) return;
      await fetchBalance({ chain: selectedChain, address, silent: options.silent });
    },
    [chain, fetchBalance],
  );

  useAutoRefresh({
    enabled: Boolean(activeAddress) && !loading,
    intervalSeconds: config.autoRefreshSeconds,
    onRefresh: ({ silent }) => loadBalance(activeAddress, chain, { silent }),
  });

  const { pulling, pullDistance } = usePullToRefresh({
    enabled: isMobile() && Boolean(activeAddress) && !loading,
    onRefresh: () => loadBalance(activeAddress, chain),
  });

  async function handleConnect(address, message, type) {
    if (message) {
      setConnectError(message);
      return;
    }

    setConnectError('');
    setConnectionType(type || 'manual');
    setActiveAddress(address);
    addWallet(address, chain);

    const url = new URL(window.location.href);
    url.searchParams.set('address', address);
    url.searchParams.set('chain', chain);
    window.history.replaceState({}, '', url.toString());

    await loadBalance(address, chain);
  }

  async function handleManualAddress(address) {
    setConnectError('');
    setConnectionType('manual');
    setActiveAddress(address);
    addWallet(address, chain);

    const url = new URL(window.location.href);
    url.searchParams.set('address', address);
    url.searchParams.set('chain', chain);
    window.history.replaceState({}, '', url.toString());

    await loadBalance(address, chain);
  }

  async function handleDisconnect() {
    if (connectionType === 'wc-bnb') {
      await disconnectWalletConnect();
    } else if (connectionType === 'wc-tron') {
      await disconnectWalletConnectTron();
    }
    setActiveAddress('');
    setConnectionType(null);
    setConnectError('');
    setError('');
    reset();
  }

  function handleChainChange(nextChain) {
    if (nextChain === chain) return;

    setChain(nextChain);
    setConnectError('');
    setError('');
    reset();

    if (connectionType === 'wc-bnb' || connectionType === 'wc-tron') {
      if (connectionType === 'wc-bnb') disconnectWalletConnect();
      if (connectionType === 'wc-tron') disconnectWalletConnectTron();
      setConnectionType(null);
      setActiveAddress('');
      return;
    }

    if (activeAddress && isValidAddressForChain(nextChain, activeAddress)) {
      loadBalance(activeAddress, nextChain);
    } else {
      setActiveAddress('');
      setConnectionType(connectionType === 'extension' ? null : connectionType);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlAddress = params.get('address');
    const urlChain = params.get('chain');
    if (urlAddress && isValidAddressForChain(urlChain || 'bnb', urlAddress)) {
      setActiveAddress(urlAddress);
      setChain(urlChain === 'trx' ? 'trx' : 'bnb');
      setConnectionType('manual');
      loadBalance(urlAddress, urlChain === 'trx' ? 'trx' : 'bnb');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const chainConfig = getChainConfig(chain);

  return (
    <main className="app">
      {pulling && (
        <div className="pull-indicator" style={{ transform: `translateY(${pullDistance - 40}px)`, opacity: Math.min(pullDistance / 80, 1) }}>
          {pullDistance >= 80 ? '🔄 Lepas untuk refresh...' : '⬇️ Tarik ke bawah...'}
        </div>
      )}
      <header className="header">
        <div className="header-top">
          <span className="eyebrow">Mobile + WalletConnect</span>
          <ThemeToggle />
        </div>
        <h1>Dompet Bitget</h1>
        <p>
          Cek saldo wallet di {chainConfig.label} dengan estimasi USD. Auto-refresh setiap{' '}
          {config.autoRefreshSeconds} detik.
        </p>
      </header>

      <WalletSwitcher
        wallets={wallets}
        activeWalletId={activeWalletId}
        onSelect={(id) => {
          const wallet = wallets.find((w) => w.id === id);
          if (wallet) {
            selectWallet(id);
            setActiveAddress(wallet.address);
            setChain(wallet.chain);
            loadBalance(wallet.address, wallet.chain);
          }
        }}
        onRemove={removeWallet}
      />

      <ChainSelector chain={chain} onChange={handleChainChange} disabled={loading} />

      <Suspense fallback={<div className="card"><p className="hint">Memuat wallet connector...</p></div>}>
        <ConnectWallet
          chain={chain}
          address={activeAddress}
          connectionType={connectionType}
          walletConnectProjectId={config.walletConnectProjectId}
          onConnect={handleConnect}
          onDisconnect={handleDisconnect}
          disabled={loading}
        />
      </Suspense>

      {connectError && <p className="error">{connectError}</p>}

      <AddressInput
        chain={chain}
        currentAddress={activeAddress}
        onSubmit={handleManualAddress}
        disabled={loading}
      />

      <BalanceCard
        chain={chain}
        data={data}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRefresh={() => loadBalance(activeAddress, chain)}
        canRefresh={Boolean(activeAddress) && !loading}
      />

      <TxHistory chain={chain} address={activeAddress} />

      <div className="mobile-bar">
        {activeAddress ? (
          <button
            className="btn btn-primary"
            onClick={() => loadBalance(activeAddress, chain)}
            disabled={loading || refreshing}
          >
            🔄 Refresh{refreshing ? '...' : ''}
          </button>
        ) : (
          <span className="status-text">
            Pilih jaringan dan hubungkan wallet
          </span>
        )}
        {data?.totalUsd != null && (
          <span className="status-text">
            Total: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(data.totalUsd)}
          </span>
        )}
      </div>

      {activeAddress && (
        <div className="share-section">
          <button
            className="btn btn-secondary btn-share"
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('address', activeAddress);
              url.searchParams.set('chain', chain);
              navigator.clipboard?.writeText(url.toString());
              setShareCopied(true);
              setTimeout(() => setShareCopied(false), 2000);
            }}
          >
            {shareCopied ? '✅ Link tersalin!' : '🔗 Bagikan Link'}
          </button>
        </div>
      )}

      <p className="status footer-status">
        {chainConfig.icon} {chainConfig.label} ({chainConfig.nativeSymbol})
        {activeAddress ? ` · Auto-refresh ${config.autoRefreshSeconds}s` : ''}
      </p>
    </main>
  );
}
