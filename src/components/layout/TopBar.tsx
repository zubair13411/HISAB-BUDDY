import { m, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import React from 'react';
import { useLocation } from 'react-router-dom';
import { navRegistry } from '../../features/navRegistry';
import { useT } from '../../i18n/LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

interface TopBarProps {
  desktopCollapsed?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({ desktopCollapsed = false }) => {
  const { t } = useT();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll();
  const smoothScaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const matched =
    location.pathname === '/'
      ? navRegistry[0]
      : navRegistry.find(
          (f) => location.pathname === f.path || location.pathname.startsWith(`${f.path}/`),
        );

  const pageLabel = matched ? t(matched.labelKey) : t('app.wordmark');

  return (
    <>
      <header
        className={`no-print fixed top-0 left-0 right-0 z-30 h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-page/95 backdrop-blur-sm border-b border-line/70 flex items-center transition-[padding] duration-200 ${
          desktopCollapsed ? 'pl-16 md:pl-[72px]' : 'pl-16 md:pl-[248px]'
        }`}
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pr-[148px] flex items-center min-w-0">
          <span className="font-bold text-text truncate whitespace-nowrap">{pageLabel}</span>
        </div>

        {/* Scroll-linked reading progress line */}
        {!shouldReduceMotion && (
          <m.div
            aria-hidden="true"
            style={{ scaleX: smoothScaleX, transformOrigin: '0% 50%' }}
            className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-french-beige pointer-events-none"
          />
        )}
      </header>

      <div className="no-print">
        <LanguageToggle floating />
      </div>
    </>
  );
};
