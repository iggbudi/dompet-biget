import { useEffect } from 'react';

export function useAutoRefresh({ enabled, intervalSeconds, onRefresh }) {
  useEffect(() => {
    if (!enabled || !intervalSeconds || intervalSeconds < 10) return undefined;

    const intervalMs = intervalSeconds * 1000;
    const timer = setInterval(() => {
      onRefresh({ silent: true });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [enabled, intervalSeconds, onRefresh]);
}