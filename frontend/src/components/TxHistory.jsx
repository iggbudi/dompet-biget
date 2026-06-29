import { useEffect, useState } from 'react';
import { shortenAddress } from '../lib/wallet';

function formatTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin}m lalu`;
  if (diffHrs < 24) return `${diffHrs}j lalu`;
  return `${diffDays}h lalu`;
}

export default function TxHistory({ chain, address }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!address) {
      setTransactions([]);
      return;
    }

    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chain, address, limit: 10 }),
        });
        const data = await response.json();
        if (!cancelled) {
          if (response.ok) {
            setTransactions(data.transactions || []);
          } else {
            setError(data.error || 'Gagal mengambil riwayat.');
          }
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Gagal mengambil riwayat.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadHistory();
    return () => { cancelled = true; };
  }, [chain, address]);

  if (!address) return null;

  return (
    <div className="card">
      <h2 className="section-title">Riwayat Transaksi</h2>

      {loading && <div className="skeleton" style={{ height: '3rem' }} />}
      {loading && <div className="skeleton" style={{ height: '3rem', marginTop: '0.5rem' }} />}

      {error && <p className="error">{error}</p>}

      {!loading && !error && transactions.length === 0 && (
        <p className="hint">Tidak ada riwayat transaksi ditemukan.</p>
      )}

      {!loading && transactions.length > 0 && (
        <ul className="tx-list">
          {transactions.map((tx) => (
            <li key={tx.hash} className="tx-item">
              <div className="tx-icon">
                {tx.type === 'send' ? '↑' : tx.type === 'receive' ? '↓' : '↔'}
              </div>
              <div className="tx-info">
                <div className="tx-type">
                  {tx.type === 'send' ? 'Kirim' : tx.type === 'receive' ? 'Terima' : 'Tx'}
                  <span className={`tx-status ${tx.status}`}>{tx.status === 'success' ? '✓' : '✗'}</span>
                </div>
                <div className="tx-address">
                  {tx.type === 'send' ? `Ke: ${shortenAddress(tx.to)}` : `Dari: ${shortenAddress(tx.from)}`}
                </div>
              </div>
              <div className="tx-right">
                <div className={`tx-amount ${tx.type}`}>
                  {tx.type === 'send' ? '-' : '+'}{tx.value} {tx.symbol}
                </div>
                <div className="tx-time">{formatTime(tx.timestamp)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
