import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import React, { useEffect, useRef, useState } from 'react';
import { useIsLowEndDevice } from '../../lib/perf';

export const HeroArt: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const isLowEnd = useIsLowEndDevice();
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(true);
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

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const layer1Y = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const layer2Y = useTransform(scrollYProgress, [0, 1], [0, -22]);

  const animateAmbient = !shouldReduceMotion && !isLowEnd && isVisible && isTabActive;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!animateAmbient) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setPointer({ x: nx * 16, y: ny * 12 });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-hidden="true"
      className="pointer-events-auto absolute inset-0 overflow-hidden rounded-[16px]"
    >
      <svg
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full select-none"
      >
        <rect width="1200" height="520" fill="var(--black)" />

        <m.g
          style={animateAmbient ? { y: layer1Y } : undefined}
          animate={
            animateAmbient
              ? {
                  x: pointer.x * 0.6,
                  y: pointer.y * 0.6,
                }
              : undefined
          }
          transition={{ type: 'spring', stiffness: 90, damping: 24 }}
        >
          <rect x="680" y="-40" width="175" height="600" fill="var(--french-beige)" fillOpacity="0.16" />
          <rect x="855" y="-40" width="190" height="600" fill="var(--rodeo-dust)" fillOpacity="0.14" />
          <rect x="1045" y="-40" width="195" height="600" fill="var(--french-beige)" fillOpacity="0.22" />

          <m.path
            d="M740,-40 C920,60 1110,170 1240,360 L1240,-40 Z"
            fill="var(--rodeo-dust)"
            fillOpacity="0.1"
            animate={
              animateAmbient
                ? {
                    x: [0, -12, 0],
                    opacity: [0.1, 0.14, 0.1],
                  }
                : undefined
            }
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          />
          <ellipse cx="980" cy="180" rx="220" ry="165" fill="var(--french-beige)" fillOpacity="0.12" />
        </m.g>

        <m.g
          style={animateAmbient ? { y: layer2Y } : undefined}
          animate={
            animateAmbient
              ? {
                  x: -pointer.x * 0.85,
                  y: -pointer.y * 0.85,
                }
              : undefined
          }
          transition={{ type: 'spring', stiffness: 80, damping: 22 }}
        >
          <circle cx="910" cy="300" r="145" fill="var(--rodeo-dust)" fillOpacity="0.1" />
          <path
            d="M-40,420 C220,330 460,460 760,360 C980,285 1100,320 1240,250"
            fill="none"
            stroke="var(--french-beige)"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />
          <path
            d="M-40,455 C240,375 490,485 790,390 C1000,325 1120,350 1240,295"
            fill="none"
            stroke="var(--rodeo-dust)"
            strokeOpacity="0.38"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          <path
            d="M540,-20 C680,120 620,270 810,365 C960,440 1110,410 1240,465"
            fill="none"
            stroke="var(--rodeo-dust)"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
        </m.g>
      </svg>
      <div className="hisab-grain-overlay pointer-events-none absolute inset-0 opacity-60" />
    </div>
  );
};
