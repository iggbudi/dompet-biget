import { useCallback, useEffect, useRef, useState } from 'react';

export function usePullToRefresh({ enabled, onRefresh, threshold = 80 }) {
  const [pulling, setPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const startY = useRef(0);
  const currentY = useRef(0);
  const refreshing = useRef(false);

  const handleTouchStart = useCallback(
    (e) => {
      if (!enabled || refreshing.current) return;
      if (window.scrollY > 0) return;
      startY.current = e.touches[0].clientY;
    },
    [enabled],
  );

  const handleTouchMove = useCallback(
    (e) => {
      if (!enabled || refreshing.current || startY.current === 0) return;
      if (window.scrollY > 0) {
        startY.current = 0;
        setPulling(false);
        setPullDistance(0);
        return;
      }

      currentY.current = e.touches[0].clientY;
      const distance = Math.max(0, currentY.current - startY.current);
      const dampedDistance = Math.min(distance * 0.5, 120);

      if (distance > 5) {
        setPulling(true);
        setPullDistance(dampedDistance);
      }
    },
    [enabled],
  );

  const handleTouchEnd = useCallback(() => {
    if (!enabled || refreshing.current) return;

    if (pullDistance >= threshold) {
      refreshing.current = true;
      setPullDistance(40);
      Promise.resolve(onRefresh()).finally(() => {
        setTimeout(() => {
          refreshing.current = false;
          setPulling(false);
          setPullDistance(0);
        }, 300);
      });
    } else {
      setPulling(false);
      setPullDistance(0);
    }

    startY.current = 0;
  }, [enabled, pullDistance, threshold, onRefresh]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enabled, handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { pulling, pullDistance };
}
