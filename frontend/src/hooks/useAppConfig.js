import { useEffect, useState } from 'react';

const DEFAULT_CONFIG = {
  walletConnectProjectId: '',
  autoRefreshSeconds: 60,
  bitgetConfigured: false,
};

export function useAppConfig() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadConfig() {
      try {
        const response = await fetch('/api/config');
        if (!response.ok) throw new Error('config unavailable');
        const payload = await response.json();
        if (!cancelled) {
          setConfig({ ...DEFAULT_CONFIG, ...payload });
        }
      } catch {
        if (!cancelled) setConfig(DEFAULT_CONFIG);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    loadConfig();
    return () => {
      cancelled = true;
    };
  }, []);

  return { config, loaded };
}