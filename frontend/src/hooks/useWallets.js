import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'dompet-wallets';
const MAX_WALLETS = 5;

function loadWallets() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_WALLETS) : [];
  } catch {
    return [];
  }
}

function saveWallets(wallets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(wallets));
}

export function useWallets() {
  const [wallets, setWallets] = useState(loadWallets);
  const [activeWalletId, setActiveWalletId] = useState(null);

  const activeWallet = wallets.find((w) => w.id === activeWalletId) || null;

  const addWallet = useCallback((address, chain, label) => {
    setWallets((prev) => {
      const exists = prev.find(
        (w) => w.address.toLowerCase() === address.toLowerCase() && w.chain === chain,
      );
      if (exists) return prev;

      const newWallet = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        address,
        chain,
        label: label || `Wallet ${prev.length + 1}`,
        addedAt: Date.now(),
      };

      const updated = [newWallet, ...prev].slice(0, MAX_WALLETS);
      saveWallets(updated);
      return updated;
    });
  }, []);

  const removeWallet = useCallback((id) => {
    setWallets((prev) => {
      const updated = prev.filter((w) => w.id !== id);
      saveWallets(updated);
      return updated;
    });
    setActiveWalletId((prev) => (prev === id ? null : prev));
  }, []);

  const selectWallet = useCallback((id) => {
    setActiveWalletId(id);
  }, []);

  const getWalletByAddress = useCallback(
    (address, chain) => {
      return (
        wallets.find(
          (w) => w.address.toLowerCase() === address.toLowerCase() && w.chain === chain,
        ) || null
      );
    },
    [wallets],
  );

  return {
    wallets,
    activeWallet,
    activeWalletId,
    addWallet,
    removeWallet,
    selectWallet,
    getWalletByAddress,
  };
}
