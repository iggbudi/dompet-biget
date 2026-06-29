import { getChainConfig } from '../lib/chains';
import { formatPrice, formatUsd, shortenContract } from '../lib/format';

function getSourceLabel(source) {
  if (source === 'bitget') return 'Bitget API';
  if (source === 'rpc-bsc') return 'BSC RPC';
  if (source === 'rpc-tron') return 'TronGrid';
  if (source === 'rpc') return 'RPC';
  return source || 'Unknown';
}

export default function BalanceCard({
  chain,
  data,
  loading,
  refreshing,
  error,
  onRefresh,
  canRefresh,
}) {
  const chainConfig = getChainConfig(chain);
  const title = `Saldo ${data?.chainLabel || chainConfig.label}`;

  if (loading) {
    return (
      <div className="card">
        <h2 className="section-title">{title}</h2>
        <div className="skeleton" style={{ width: '40%', marginBottom: '0.75rem' }} />
        <div className="skeleton" style={{ width: '70%' }} />
        <div className="skeleton" style={{ width: '55%', marginTop: '0.75rem' }} />
        <div className="skeleton" style={{ width: '90%', marginTop: '0.75rem', height: '2.5rem' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <h2 className="section-title">{title}</h2>
        <p className="error">{error}</p>
        {canRefresh && (
          <button className="btn btn-secondary" onClick={onRefresh} style={{ marginTop: '0.85rem' }}>
            Coba Lagi
          </button>
        )}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <h2 className="section-title">{title}</h2>
        <p className="hint">Hubungkan wallet atau masukkan alamat untuk melihat saldo.</p>
      </div>
    );
  }

  const tokens = data.tokens?.length
    ? data.tokens
    : [
        {
          symbol: data.nativeSymbol || chainConfig.nativeSymbol,
          name: chainConfig.nativeSymbol,
          contract: '',
          balance: data.nativeBalance || '0',
          isNative: true,
        },
      ];

  const nonNativeCount = tokens.filter((token) => !token.isNative).length;
  const nativeToken = tokens.find((token) => token.isNative);
  const nativeValueUsd = nativeToken?.valueUsd;

  return (
    <div className="card">
      <div className="row card-toolbar">
        <h2 className="section-title" style={{ margin: 0 }}>
          {title}
        </h2>
        <div className="row" style={{ gap: '0.5rem' }}>
          {refreshing && <span className="refresh-badge">Memperbarui...</span>}
          <button className="btn btn-secondary" onClick={onRefresh} disabled={!canRefresh || refreshing}>
            Refresh
          </button>
        </div>
      </div>

      <div className="balance-hero">
        <div>
          <strong>
            {data.nativeBalance} {data.nativeSymbol || chainConfig.nativeSymbol}
          </strong>
          <div className="balance-meta">
            Saldo native{nativeValueUsd != null ? ` · ${formatUsd(nativeValueUsd)}` : ''}
          </div>
        </div>
        <div className="balance-meta">Sumber: {getSourceLabel(data.source)}</div>
      </div>

      {data.totalUsd != null && (
        <div className="portfolio-total">
          <span>Total portfolio</span>
          <strong>{formatUsd(data.totalUsd)}</strong>
        </div>
      )}

      {tokens.length > 0 ? (
        <>
          <p className="hint" style={{ marginTop: '1rem' }}>
            {nonNativeCount > 0
              ? `${tokens.length} aset ditemukan (termasuk native)`
              : data.pricingAvailable
                ? 'Menampilkan harga USD dari Bitget Markets API.'
                : 'Harga USD belum tersedia untuk token ini.'}
          </p>
          <div className="token-table">
            <div className="token-table-head">
              <span>Token</span>
              <span>Saldo</span>
              <span>Harga</span>
              <span>Nilai USD</span>
            </div>
            <ul className="token-list token-list-table">
              {tokens.map((token) => (
                <li className="token-item token-item-table" key={`${token.contract || 'native'}-${token.symbol}`}>
                  <div className="token-cell token-cell-name">
                    {token.icon ? (
                      <img src={token.icon} alt="" className="token-icon" loading="lazy" />
                    ) : (
                      <span className="token-icon-fallback">{token.symbol?.slice(0, 1) || '?'}</span>
                    )}
                    <div>
                      <div className="token-symbol">
                        {token.symbol}
                        {token.isNative ? ' (native)' : ''}
                      </div>
                      {token.name && token.name !== token.symbol && (
                        <div className="token-contract">{token.name}</div>
                      )}
                      {token.contract && !token.isNative && (
                        <div className="token-contract" title={token.contract}>
                          {shortenContract(token.contract)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="token-cell token-cell-balance">{token.balance}</div>
                  <div className="token-cell token-cell-price">{formatPrice(token.priceUsd)}</div>
                  <div className="token-cell token-cell-value">{formatUsd(token.valueUsd)}</div>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="hint" style={{ marginTop: '1rem' }}>
          Tidak ada token dengan saldo di atas nol.
        </p>
      )}

      {data.updatedAt && (
        <p className="status">Terakhir diperbarui: {new Date(data.updatedAt).toLocaleString('id-ID')}</p>
      )}
    </div>
  );
}