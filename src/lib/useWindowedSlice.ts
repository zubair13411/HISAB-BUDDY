import { useEffect, useState, type RefObject } from 'react';

interface WindowedSliceResult {
  start: number;
  end: number;
  topPadding: number;
  bottomPadding: number;
  isVirtualized: boolean;
}

/**
 * Lightweight viewport-relative row windowing that activates automatically
 * when the rendered item count exceeds `threshold` (default 100).
 */
export function useWindowedSlice(
  containerRef: RefObject<HTMLElement | null>,
  totalCount: number,
  estimatedRowHeight = 76,
  threshold = 100,
  overscan = 10,
): WindowedSliceResult {
  const isVirtualized = totalCount > threshold;

  const [range, setRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: totalCount,
  });

  useEffect(() => {
    if (!isVirtualized) {
      setRange({ start: 0, end: totalCount });
      return;
    }

    let rafId = 0;

    const recompute = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) {
        setRange({ start: 0, end: Math.min(totalCount, 40) });
        return;
      }

      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;
      const scrolledAbove = Math.max(0, -rect.top);
      const visibleBottom = scrolledAbove + viewportHeight;

      const rawStart = Math.floor(scrolledAbove / estimatedRowHeight) - overscan;
      const rawEnd = Math.ceil(visibleBottom / estimatedRowHeight) + overscan;

      const start = Math.max(0, Math.min(totalCount, rawStart));
      const end = Math.max(start, Math.min(totalCount, rawEnd));

      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(recompute);
    };

    recompute();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [isVirtualized, totalCount, estimatedRowHeight, overscan, containerRef]);

  if (!isVirtualized) {
    return {
      start: 0,
      end: totalCount,
      topPadding: 0,
      bottomPadding: 0,
      isVirtualized: false,
    };
  }

  return {
    start: range.start,
    end: range.end,
    topPadding: range.start * estimatedRowHeight,
    bottomPadding: Math.max(0, totalCount - range.end) * estimatedRowHeight,
    isVirtualized: true,
  };
}
