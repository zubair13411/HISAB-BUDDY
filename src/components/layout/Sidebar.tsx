import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  BadgeDollarSign,
  BookOpen,
  ChevronUp,
  Compass,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  UserCircle2,
  UserCog,
  UserPlus,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  collapsed: boolean;
  onToggleCollapse: () => void;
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

export const Sidebar: React.FC<SidebarProps> = ({
  onOpenAccount,
  onLogout,
  collapsed,
  onToggleCollapse,
}) => {
  const { t } = useT();
  const { business, user } = useAuth();
  const { syncState } = useData();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const desktopFooterRef = useRef<HTMLDivElement>(null);
  const mobileRailFooterRef = useRef<HTMLDivElement>(null);
  const mobileDrawerFooterRef = useRef<HTMLDivElement>(null);

  const isSignedIn = Boolean(user);
  const businessName = business?.businessName || t('app.wordmark');
  const ownerName = business?.ownerName || user?.displayName || '';

  const isRouteActive = (id: string, path: string) => {
    if (id === 'dashboard') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // Close account toggle popover on Escape or outside click
  useEffect(() => {
    if (!accountMenuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        desktopFooterRef.current?.contains(target) ||
        mobileRailFooterRef.current?.contains(target) ||
        mobileDrawerFooterRef.current?.contains(target)
      ) {
        return;
      }
      setAccountMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [accountMenuOpen]);

  // Close popover when navigating
  useEffect(() => {
    setAccountMenuOpen(false);
  }, [location.pathname]);

  const renderLinks = (showLabels: boolean, layoutSuffix: string, onNavigate?: () => void) => (
    <nav aria-label={t('nav.mainNav')} className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
      {navRegistry.map((item) => {
        const active = isRouteActive(item.id, item.path);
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
                    : { type: 'spring', stiffness: 260, damping: 28, mass: 0.85 }
                }
                className="absolute inset-0 rounded-[12px] bg-french-beige"
              />
            )}

            <span className="relative z-10 inline-flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
              <FeatureIcon name={item.icon} />
            </span>

            {showLabels && (
              <span className="relative z-10 truncate whitespace-nowrap transition-transform duration-150 group-hover:translate-x-[3px]">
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

  const renderAccountPopover = (placement: 'above' | 'side', onAction?: () => void) => (
    <AnimatePresence>
      {accountMenuOpen && (
        <m.div
          role="menu"
          aria-label={t('nav.accountMenu')}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : placement === 'side'
                ? { opacity: 0, x: -8, scale: 0.97 }
                : { opacity: 0, y: 8, scale: 0.97 }
          }
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : placement === 'side'
                ? { opacity: 0, x: -6, scale: 0.97 }
                : { opacity: 0, y: 6, scale: 0.97 }
          }
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
          className={`z-50 rounded-[14px] bg-card border border-line-strong shadow-card p-2 space-y-1 text-text ${
            placement === 'side'
              ? 'fixed bottom-4 left-[76px] w-60'
              : 'absolute bottom-full left-2 right-2 mb-2'
          }`}
        >
          <div className="px-2.5 py-2 border-b border-line space-y-0.5">
            {isSignedIn ? (
              <>
                <div className="font-bold text-text truncate">{businessName}</div>
                {ownerName && <div className="text-text-muted truncate">{ownerName}</div>}
                <div className="pt-1">
                  <SyncBadge state={syncState} />
                </div>
              </>
            ) : (
              <>
                <div className="font-bold text-text">{t('nav.exploreMode')}</div>
                <div className="text-text-muted">{t('nav.notSignedIn')}</div>
              </>
            )}
          </div>

          {isSignedIn ? (
            <div className="pt-1 space-y-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onAction?.();
                  onOpenAccount();
                }}
                className="w-full min-h-[42px] px-2.5 rounded-[10px] flex items-center gap-2.5 text-text hover:bg-soft transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCog className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{t('nav.accountDetails')}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onAction?.();
                  onLogout();
                }}
                className="w-full min-h-[42px] px-2.5 rounded-[10px] flex items-center gap-2.5 text-error hover:bg-soft transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          ) : (
            <div className="pt-1 space-y-1">
              <button
                type="button"
                role="menuitem"
                onMouseEnter={() => prefetchRoute('/signup')}
                onClick={() => {
                  setAccountMenuOpen(false);
                  onAction?.();
                  navigate('/signup');
                }}
                className="w-full min-h-[42px] px-2.5 rounded-[10px] flex items-center gap-2.5 bg-black text-text-on-black font-bold hover:bg-french-beige hover:text-black transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{t('nav.signUp')}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onMouseEnter={() => prefetchRoute('/login')}
                onClick={() => {
                  setAccountMenuOpen(false);
                  onAction?.();
                  navigate('/login');
                }}
                className="w-full min-h-[42px] px-2.5 rounded-[10px] flex items-center gap-2.5 text-text hover:bg-soft transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{t('nav.logIn')}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onAction?.();
                  navigate('/');
                }}
                className="w-full min-h-[42px] px-2.5 rounded-[10px] flex items-center gap-2.5 text-text-muted hover:text-text hover:bg-soft transition-colors cursor-pointer whitespace-nowrap border-t border-line mt-1 pt-2"
              >
                <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{t('demo.exitBtn')}</span>
              </button>
            </div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );

  const renderFooter = (
    showLabels: boolean,
    placement: 'above' | 'side',
    footerRef: React.RefObject<HTMLDivElement | null>,
    onAction?: () => void,
    allowPopover = true,
  ) => (
    <div
      ref={footerRef}
      className="relative border-t border-rodeo-dust/25 p-2.5 space-y-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      {allowPopover && renderAccountPopover(placement, onAction)}

      <InstallButton
        variant="sidebar"
        showLabels={showLabels}
        onActionComplete={onAction}
      />

      {/* Left-side Account Toggle Button */}
      <button
        type="button"
        onClick={() => setAccountMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={accountMenuOpen}
        aria-label={t('nav.accountMenu')}
        title={showLabels ? undefined : t('nav.accountMenu')}
        className={`group w-full min-h-[48px] flex items-center ${
          showLabels ? 'justify-between gap-2.5 px-3' : 'justify-center px-0'
        } rounded-[12px] border transition-colors duration-150 cursor-pointer ${
          accountMenuOpen
            ? 'bg-french-beige border-french-beige text-black'
            : 'bg-rodeo-dust/10 border-rodeo-dust/25 text-text-on-black hover:bg-rodeo-dust/20 hover:border-french-beige/70'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <UserCircle2 className="w-5 h-5 shrink-0" strokeWidth={1.5} />
          {showLabels && (
            <span className="text-left min-w-0 leading-tight">
              <span className="block font-bold truncate whitespace-nowrap">
                {isSignedIn ? businessName : t('nav.accountMenu')}
              </span>
              <span
                className={`block truncate whitespace-nowrap ${
                  accountMenuOpen ? 'text-black/80' : 'text-muted-on-black'
                }`}
              >
                {isSignedIn ? ownerName || t('nav.accountDetails') : t('nav.signUp')}
              </span>
            </span>
          )}
        </span>

        {showLabels && (
          <ChevronUp
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              accountMenuOpen ? 'rotate-180' : ''
            }`}
            strokeWidth={1.75}
          />
        )}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <aside
        className={`no-print hidden md:flex fixed top-0 left-0 bottom-0 z-40 bg-black border-r border-rodeo-dust/25 flex-col transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div
          className={`h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] border-b border-rodeo-dust/25 shrink-0 flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!collapsed && (
            <NavLink
              to="/"
              className="font-bold tracking-[0.16em] text-text-on-black truncate whitespace-nowrap hover:text-french-beige transition-colors"
            >
              {t('app.wordmark')}
            </NavLink>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] text-rodeo-dust hover:bg-rodeo-dust/15 hover:text-french-beige transition-colors cursor-pointer shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {renderLinks(!collapsed, 'desktop')}
        {renderFooter(!collapsed, collapsed ? 'side' : 'above', desktopFooterRef)}
      </aside>

      {/* Mobile always-visible 64px compact icon rail */}
      <aside className="no-print md:hidden fixed top-0 left-0 bottom-0 z-40 w-16 bg-black border-r border-rodeo-dust/25 flex flex-col">
        <div className="h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] flex items-center justify-center border-b border-rodeo-dust/25 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              setMobileExpanded(true);
            }}
            aria-label={t('nav.toggleMenu')}
            aria-expanded={mobileExpanded}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>
        {renderLinks(false, 'mobile-rail')}
        {renderFooter(false, 'side', mobileRailFooterRef, undefined, !mobileExpanded)}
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
                <NavLink
                  to="/"
                  onClick={() => setMobileExpanded(false)}
                  className="font-bold tracking-[0.16em] text-text-on-black truncate whitespace-nowrap"
                >
                  {t('app.wordmark')}
                </NavLink>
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
              {renderFooter(
                true,
                'above',
                mobileDrawerFooterRef,
                () => setMobileExpanded(false),
                mobileExpanded,
              )}
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
