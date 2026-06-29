import { CHAINS } from '../lib/chains';

export default function ChainSelector({ chain, onChange, disabled }) {
  return (
    <div className="card">
      <h2 className="section-title">Pilih Jaringan</h2>
      <div className="chain-pills">
        {CHAINS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chain-pill ${chain === item.id ? 'active' : ''}`}
            onClick={() => onChange(item.id)}
            disabled={disabled}
          >
            <span className="chain-pill-icon">{item.icon}</span>
            <span className="chain-pill-label">{item.label}</span>
            <span className="chain-pill-meta">{item.nativeSymbol}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
