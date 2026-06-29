import { useState } from 'react';
import { shortenAddress } from '../lib/wallet';

export default function WalletSwitcher({ wallets, activeWalletId, onSelect, onRemove }) {
  const [isOpen, setIsOpen] = useState(false);

  if (wallets.length === 0) return null;

  const active = wallets.find((w) => w.id === activeWalletId);

  return (
    <div className="card">
      <h2 className="section-title">Wallet Tersimpan</h2>
      <div className="wallet-switcher">
        <button
          className="btn btn-secondary wallet-switcher-toggle"
          onClick={() => setIsOpen(!isOpen)}
        >
          {active ? (
            <>
              <span className="wallet-label">{active.label}</span>
              <span className="wallet-address">{shortenAddress(active.address)}</span>
            </>
          ) : (
            'Pilih wallet...'
          )}
          <span className="wallet-arrow">{isOpen ? '▲' : '▼'}</span>
        </button>

        {isOpen && (
          <div className="wallet-dropdown">
            {wallets.map((wallet) => (
              <div
                key={wallet.id}
                className={`wallet-item ${wallet.id === activeWalletId ? 'active' : ''}`}
              >
                <button
                  className="wallet-item-btn"
                  onClick={() => {
                    onSelect(wallet.id);
                    setIsOpen(false);
                  }}
                >
                  <span className="wallet-label">{wallet.label}</span>
                  <span className="wallet-address">{shortenAddress(wallet.address)}</span>
                  <span className="wallet-chain">{wallet.chain.toUpperCase()}</span>
                </button>
                <button
                  className="wallet-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(wallet.id);
                  }}
                  title="Hapus wallet"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
