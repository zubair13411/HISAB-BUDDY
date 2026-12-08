import { useInView, useReducedMotion } from 'framer-motion';
import React, { useEffect, useRef, useState } from 'react';
import { formatCount, formatMoney } from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';

interface CounterProps {
  value: number;
  kind: 'money' | 'count';
  className?: string;
}

export const Counter: React.FC<CounterProps> = ({ value, kind, className = '' }) => {
  const { lang } = useT();
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const [display, setDisplay] = useState<number>(shouldReduceMotion ? value : 0);
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    if (!isInView) return;
    if (shouldReduceMotion) {
      setDisplay(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }

    const duration = 520;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (to - from) * eased;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
        prevValueRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, isInView, shouldReduceMotion]);

  const formatted =
    kind === 'money' ? formatMoney(display, lang) : formatCount(Math.round(display), lang);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatted}
    </span>
  );
};
