import { useCallback, useState } from 'react';

export function useBalance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchBalance = useCallback(async ({ chain = 'bnb', address, silent = false }) => {
    if (!address) {
      setError('Alamat wallet belum diisi.');
      return;
    }

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setError('');
    }

    try {
      const response = await fetch('/api/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chain, address }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || 'Gagal mengambil saldo.');
      }

      setData(payload);
      setError('');
    } catch (err) {
      if (!silent) {
        setData(null);
      }
      setError(err.message || 'Gagal mengambil saldo.');
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError('');
    setRefreshing(false);
  }, []);

  return { data, loading, refreshing, error, fetchBalance, setError, reset };
}