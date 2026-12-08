import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  BadgeDollarSign,
  BookOpen,
  Compass,
  FileText,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  UserCog,
} from 'lucide-react';
import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { useData } from '../../data/DataProvider';
import { navRegistry } from '../../features/navRegistry';
import { useT } from '../../i18n/LanguageProvider';
import { prefetchRoute } from '../../lib/perf';
import type { FeatureIconName } from '../../types';
import { InstallButton } from '../pwa/InstallButton';
import { SyncBadge } from './SyncBadge';

interface SidebarProps {
  onOpenAccount: () => void;
  onLogout: () => void;
}

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const cls = 'w-5 h-5 shrink-0';
  switch (name) {
    case 'dashboard':
      return <LayoutDashboard className={cls} strokeWidth={1.5} />;
    case 'sales':
      return <ShoppingBag className={cls} strokeWidth={1.5} />;
    case 'invoices':
      return <FileText className={cls} strokeWidth={1.5} />;
    case 'returns':
      return <RotateCcw className={cls} strokeWidth={1.5} />;
    case 'revenue':
      return <BadgeDollarSign className={cls} strokeWidth={1.5} />;
    case 'profit':
      return <TrendingUp className={cls} strokeWidth={1.5} />;
    case 'purpose':
      return <BookOpen className={cls} strokeWidth={1.5} />;
    case 'template':
      return <Compass className={cls} strokeWidth={1.5} />;
  }
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenAccount, onLogout }) => {
  const { t } = useT();
  const { business, user } = useAuth();
  const { syncState } = useData();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  const [mobileExpanded, setMobileExpanded] = useState(false);

  const businessName = business?.businessName || t('app.wordmark');
  const ownerName = business?.ownerName || user?.displayName || '';

  const isRouteActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const renderLinks = (showLabels: boolean, layoutSuffix: string, onNavigate?: () => void) => (
    <nav aria-label={t('nav.mainNav')} className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
      {navRegistry.map((item) => {
        const active = isRouteActive(item.path);
        const label = t(item.labelKey);
        return (
          <NavLink
            key={item.id}
            to={item.path}
            onClick={onNavigate}
            onMouseEnter={() => prefetchRoute(item.path)}
            onTouchStart={() => prefetchRoute(item.path)}
            title={showLabels ? undefined : label}
            aria-label={label}
            className={`group relative flex items-center ${
              showLabels ? 'gap-3 px-3.5' : 'justify-center px-0'
            } min-h-[44px] rounded-[12px] transition-colors duration-150 ${
              active ? 'text-black font-bold' : 'text-rodeo-dust hover:bg-rodeo-dust/15'
            }`}
          >
            {active && (
              <m.span
                layoutId={`hisab-nav-active-${layoutSuffix}`}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 220, damping: 28, mass: 0.9 }
                }
                className="absolute inset-0 rounded-[12px] bg-french-beige"
              />
            )}

            <span className="relative z-10 inline-flex items-center justify-center">
              <FeatureIcon name={item.icon} />
            </span>

            {showLabels && (
              <span className="relative z-10 truncate transition-transform duration-150 group-hover:translate-x-[3px]">
                <span className="relative inline-block">
                  {label}
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-px bg-french-beige origin-left scale-x-0 transition-transform duration-200 group-hover:scale-x-100"
                    />
                  )}
                </span>
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  const renderFooter = (showLabels: boolean, onAction?: () => void) => (
    <div className="border-t border-rodeo-dust/25 p-3 space-y-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
      {showLabels ? (
        <div className="px-1.5 space-y-1">
          <div className="font-bold text-text-on-black truncate">{businessName}</div>
          {ownerName && <div className="text-muted-on-black truncate">{ownerName}</div>}
          <div className="pt-1">
            <SyncBadge state={syncState} onBlack />
          </div>
        </div>
      ) : (
        <div className="flex justify-center py-1">
          <SyncBadge state={syncState} compact onBlack />
        </div>
      )}

      <div className="space-y-1 pt-1">
        <InstallButton
          variant="sidebar"
          showLabels={showLabels}
          onActionComplete={onAction}
        />

        <button
          type="button"
          onClick={() => {
            onAction?.();
            onOpenAccount();
          }}
          title={showLabels ? undefined : t('nav.accountDetails')}
          aria-label={t('nav.accountDetails')}
          className={`w-full min-h-[44px] flex items-center ${
            showLabels ? 'gap-3 px-3' : 'justify-center'
          } rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 transition-colors cursor-pointer`}
        >
          <UserCog className="w-5 h-5 shrink-0" strokeWidth={1.5} />
          {showLabels && <span className="truncate">{t('nav.accountDetails')}</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            onAction?.();
            onLogout();
          }}
          title={showLabels ? undefined : t('nav.logout')}
          aria-label={t('nav.logout')}
          className={`w-full min-h-[44px] flex items-center ${
            showLabels ? 'gap-3 px-3' : 'justify-center'
          } rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 transition-colors cursor-pointer`}
        >
          <LogOut className="w-5 h-5 shrink-0" strokeWidth={1.5} />
          {showLabels && <span className="truncate">{t('nav.logout')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="no-print hidden md:flex fixed top-0 left-0 bottom-0 z-40 w-[248px] bg-black border-r border-rodeo-dust/25 flex-col">
        <div className="h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] px-5 flex items-center border-b border-rodeo-dust/25 shrink-0">
          <span className="font-bold tracking-[0.16em] text-text-on-black truncate">
            {t('app.wordmark')}
          </span>
        </div>
        {renderLinks(true, 'desktop')}
        {renderFooter(true)}
      </aside>

      {/* Mobile always-visible 64px compact icon rail */}
      <aside className="no-print md:hidden fixed top-0 left-0 bottom-0 z-40 w-16 bg-black border-r border-rodeo-dust/25 flex flex-col">
        <div className="h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] flex items-center justify-center border-b border-rodeo-dust/25 shrink-0">
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            aria-label={t('nav.toggleMenu')}
            aria-expanded={mobileExpanded}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>
        {renderLinks(false, 'mobile-rail')}
        {renderFooter(false)}
      </aside>

      {/* Mobile expanded overlay drawer */}
      <AnimatePresence>
        {mobileExpanded && (
          <div className="no-print md:hidden fixed inset-0 z-50 flex">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
              onClick={() => setMobileExpanded(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            />

            <m.aside
              initial={shouldReduceMotion ? { opacity: 0 } : { x: -260 }}
              animate={{ x: 0, opacity: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: -260 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 34,
                duration: shouldReduceMotion ? 0.01 : undefined,
              }}
              className="relative z-10 w-[264px] max-w-[82vw] h-full bg-black border-r border-rodeo-dust/25 flex flex-col shadow-card"
            >
              <div className="h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] px-4 flex items-center justify-between border-b border-rodeo-dust/25 shrink-0">
                <span className="font-bold tracking-[0.16em] text-text-on-black truncate">
                  {t('app.wordmark')}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileExpanded(false)}
                  aria-label={t('nav.toggleMenu')}
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 cursor-pointer"
                >
                  <PanelLeftClose className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>
              {renderLinks(true, 'mobile-drawer', () => setMobileExpanded(false))}
              {renderFooter(true, () => setMobileExpanded(false))}
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
