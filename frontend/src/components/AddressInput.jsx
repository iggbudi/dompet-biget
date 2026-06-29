import { useEffect, useState } from 'react';
import { getChainConfig } from '../lib/chains';
import { isValidAddressForChain } from '../lib/wallet';

export default function AddressInput({ chain, onSubmit, disabled, currentAddress }) {
  const chainConfig = getChainConfig(chain);
  const [value, setValue] = useState(currentAddress || '');
  const [localError, setLocalError] = useState('');
  const [pasting, setPasting] = useState(false);

  useEffect(() => {
    setValue(currentAddress || '');
    setLocalError('');
  }, [chain, currentAddress]);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = value.trim();

    if (!isValidAddressForChain(chain, trimmed)) {
      setLocalError(`Format alamat tidak valid. Gunakan ${chainConfig.addressHint}.`);
      return;
    }

    setLocalError('');
    onSubmit(trimmed);
  }

  async function handlePaste() {
    try {
      setPasting(true);
      const text = await navigator.clipboard.readText();
      if (text) {
        setValue(text.trim());
        setLocalError('');
      }
    } catch {
      setLocalError('Tidak bisa mengakses clipboard. Silakan paste manual.');
    } finally {
      setPasting(false);
    }
  }

  return (
    <div className="card">
      <h2 className="section-title">Atau Masukkan Alamat Manual</h2>
      <form onSubmit={handleSubmit}>
        <div className="input-with-paste">
          <input
            className="input"
            type="text"
            placeholder={chainConfig.placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={disabled}
            spellCheck={false}
            inputMode="text"
            autoComplete="off"
          />
          <button
            type="button"
            className="btn btn-paste"
            onClick={handlePaste}
            disabled={disabled || pasting}
            title="Tempel dari clipboard"
          >
            {pasting ? '...' : '📋'}
          </button>
        </div>
        {localError && <p className="error">{localError}</p>}
        <div className="row" style={{ marginTop: '0.85rem' }}>
          <button className="btn btn-primary btn-action" type="submit" disabled={disabled}>
            Gunakan Alamat Ini
          </button>
        </div>
      </form>
      <p className="hint">
        Cocok untuk monitoring alamat {chainConfig.label} tanpa connect wallet.
      </p>
    </div>
  );
}
