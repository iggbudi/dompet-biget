import { useEffect, useRef, useState } from 'react';
import { getChainConfig } from '../lib/chains';
import { isBitgetInAppBrowser, isMobile } from '../lib/platform';
import {
  connectBitgetWallet,
  connectTronWallet,
  isBitgetInstalled,
  isTronWalletInstalled,
  shortenAddress,
} from '../lib/wallet';
import { disconnectWalletConnect, disconnectWalletConnectTron } from '../lib/walletconnect';

const BITGET_DOWNLOAD_URL = 'https://web3.bitget.com/en/wallet-download';

function openDappInBitgetWallet(chain) {
  const url = new URL(`${window.location.origin}${window.location.pathname}`);
  url.searchParams.set('chain', chain);
  url.searchParams.set('autoConnect', '1');
  url.searchParams.set('_needChain', chain === 'trx' ? 'trx' : 'bnb');

  window.location.href = `https://bkcode.vip?action=dapp&url=${encodeURIComponent(url.toString())}`;
}

export default function ConnectWallet({
  chain,
  address,
  connectionType,
  walletConnectProjectId,
  onConnect,
  onDisconnect,
  disabled,
}) {
  const chainConfig = getChainConfig(chain);
  const [connecting, setConnecting] = useState(false);
  const [wcLoading, setWcLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const [providerReady, setProviderReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const autoConnectTried = useRef(false);

  const isBNB = chain === 'bnb';
  const inBitgetApp = isBitgetInAppBrowser();
  const hasNativeProvider = providerReady || (isBNB ? isBitgetInstalled() : isTronWalletInstalled());
  const mobileOutsideWallet = isMobile() && !inBitgetApp && !hasNativeProvider;
  const canUseWalletConnect = isBNB && Boolean(walletConnectProjectId);

  useEffect(() => {
    let attempts = 0;

    function checkProvider() {
      const ready = chain === 'bnb' ? isBitgetInstalled() : isTronWalletInstalled();
      setProviderReady(ready);
      attempts += 1;
      return ready || attempts >= 20;
    }

    if (checkProvider()) return undefined;

    const timer = setInterval(() => {
      if (checkProvider()) clearInterval(timer);
    }, 250);

    return () => clearInterval(timer);
  }, [chain]);

  useEffect(() => {
    const autoConnect = new URLSearchParams(window.location.search).get('autoConnect') === '1';
    if (!autoConnect || address || !hasNativeProvider || autoConnectTried.current) return;

    autoConnectTried.current = true;
    handleNativeConnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, hasNativeProvider, chain]);

  async function handleNativeConnect() {
    setConnecting(true);
    setLocalError('');

    try {
      const connectedAddress = isBNB ? await connectBitgetWallet() : await connectTronWallet();
      onConnect(connectedAddress, null, 'native-bitget');
    } catch (error) {
      setLocalError(error.message || 'Gagal menghubungkan Bitget Wallet.');
    } finally {
      setConnecting(false);
    }
  }

  async function handleWalletConnectClick() {
    if (!canUseWalletConnect) {
      setLocalError('WalletConnect hanya tersedia sebagai fallback BNB Chain.');
      return;
    }

    setWcLoading(true);
    setLocalError('');

    try {
      const { EthereumProvider } = await import('@walletconnect/ethereum-provider');
      const provider = await EthereumProvider.init({
        projectId: walletConnectProjectId,
        chains: [56],
        optionalChains: [56],
        showQrModal: true,
        rpcMap: { 56: 'https://bsc-dataseed.binance.org' },
        methods: ['eth_requestAccounts', 'eth_sendTransaction', 'personal_sign'],
        events: ['chainChanged', 'accountsChanged'],
        metadata: {
          name: 'Dompet Bitget',
          description: 'Cek saldo wallet Bitget',
          url: window.location.origin,
          icons: [`${window.location.origin}/icon-192.svg`],
        },
      });

      await provider.connect();
      const connectedAddress = provider.accounts?.[0];

      if (!connectedAddress) {
        await provider.disconnect();
        throw new Error('WalletConnect tidak mengembalikan alamat.');
      }

      onConnect(connectedAddress, null, 'wc-bnb');
    } catch (error) {
      const msg = error?.message || '';
      if (!msg.includes('User rejected') && !msg.includes('close') && !msg.includes('reject')) {
        setLocalError(msg || 'WalletConnect gagal. Coba buka web langsung dari Bitget Wallet.');
      }
    } finally {
      setWcLoading(false);
    }
  }

  async function handleDisconnect() {
    if (connectionType === 'wc-bnb') {
      await disconnectWalletConnect();
    } else if (connectionType === 'wc-tron') {
      await disconnectWalletConnectTron();
    }
    setLocalError('');
    onDisconnect();
  }

  return (
    <div className="card">
      <h2 className="section-title">Koneksi Wallet</h2>

      {localError && <p className="error">{localError}</p>}

      <div className="connect-buttons">
        {mobileOutsideWallet && (
          <button
            className="btn btn-primary btn-connect"
            onClick={() => openDappInBitgetWallet(chain)}
            disabled={disabled || Boolean(address)}
          >
            🚀 Buka di Bitget Wallet
          </button>
        )}

        {!mobileOutsideWallet && hasNativeProvider && (
          <button
            className="btn btn-primary btn-connect"
            onClick={handleNativeConnect}
            disabled={disabled || connecting || Boolean(address)}
          >
            {connecting ? 'Menghubungkan...' : `Connect ${chainConfig.label} via Bitget Wallet`}
          </button>
        )}

        {!mobileOutsideWallet && canUseWalletConnect && (
          <button
            className="btn btn-connect btn-walletconnect"
            onClick={handleWalletConnectClick}
            disabled={disabled || wcLoading || Boolean(address)}
          >
            {wcLoading ? (
              <span className="btn-loading">Menyiapkan...</span>
            ) : (
              <>
                <span className="btn-icon">📱</span>
                WalletConnect BNB Fallback
              </>
            )}
          </button>
        )}

        {address && (
          <button className="btn btn-secondary btn-connect" onClick={handleDisconnect} disabled={disabled}>
            Putuskan
          </button>
        )}
      </div>

      {address && (
        <div className="address-pill" title={address}>
          Terhubung{connectionType ? ` · ${connectionType}` : ''}: {shortenAddress(address)}
          <button
            className="btn-copy"
            onClick={() => {
              navigator.clipboard?.writeText(address);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            title="Salin alamat"
          >
            {copied ? '✅' : '📋'}
          </button>
        </div>
      )}

      {!address && (
        <p className="hint">
          {mobileOutsideWallet
            ? 'Alur resmi Bitget: buka DApp ini di browser internal Bitget Wallet, lalu approve koneksi native.'
            : hasNativeProvider
              ? 'Provider Bitget terdeteksi. Tekan Connect lalu approve di wallet.'
              : canUseWalletConnect
                ? 'Provider Bitget belum terdeteksi. Gunakan WalletConnect fallback atau buka dari Bitget Wallet.'
                : `Untuk ${chainConfig.label}, buka web ini dari browser internal Bitget Wallet atau masukkan alamat manual.`}
        </p>
      )}

      {!address && mobileOutsideWallet && (
        <a href={BITGET_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" className="hint" style={{ display: 'inline-block' }}>
          Belum punya Bitget Wallet? Download di sini.
        </a>
      )}
    </div>
  );
}
