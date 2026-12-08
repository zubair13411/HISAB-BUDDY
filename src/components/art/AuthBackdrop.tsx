import { m, useReducedMotion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useIsLowEndDevice } from '../../lib/perf';

export const AuthBackdrop: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const isLowEnd = useIsLowEndDevice();
  const [isTabActive, setIsTabActive] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  );

  useEffect(() => {
    const onVisibility = () => {
      setIsTabActive(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const animateAmbient = !shouldReduceMotion && !isLowEnd && isTabActive;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 flex overflow-hidden bg-page"
    >
      {/* Left wide Black band (~50%) */}
      <m.div
        animate={
          animateAmbient
            ? {
                scaleX: [1, 1.025, 1],
              }
            : undefined
        }
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: 'left center' }}
        className="h-full w-1/2 bg-black"
      />

      {/* Middle narrower French Beige band (~25%) */}
      <m.div
        animate={
          animateAmbient
            ? {
                x: [0, 6, 0],
              }
            : undefined
        }
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="h-full w-1/4 bg-french-beige"
      />

      {/* Right narrower Rodeo Dust band (~25%) */}
      <m.div
        animate={
          animateAmbient
            ? {
                x: [0, -4, 0],
              }
            : undefined
        }
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="h-full w-1/4 bg-rodeo-dust"
      />

      {/* Subtle silk contour line using transform-only animation */}
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-25"
      >
        <m.path
          d="M-40,560 C260,480 480,620 780,520 C980,455 1110,490 1240,420"
          fill="none"
          stroke="var(--rodeo-dust)"
          strokeWidth="1.25"
          animate={
            animateAmbient
              ? {
                  y: [0, -8, 0],
                }
              : undefined
          }
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>

      {/* Lightweight CSS data-URI grain overlay (replaces expensive SVG feTurbulence filter) */}
      <div className="hisab-grain-overlay absolute inset-0 opacity-60" />
    </div>
  );
};
