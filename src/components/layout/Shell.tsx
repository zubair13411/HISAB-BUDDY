import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { CloudOff, History, Mail, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import {
  COLLECTION_BUSINESSES,
  EMAIL_BANNER_DISMISSED_KEY,
} from '../../constants';
import { useData } from '../../data/DataProvider';
import { navRegistry } from '../../features/navRegistry';
import type { TranslationKey } from '../../i18n/en';
import { useT } from '../../i18n/LanguageProvider';
import { scheduleIdlePrefetch } from '../../lib/perf';
import { useRegisterUnsaved } from '../../lib/unsavedRegistry';
import { accountDetailsSchema, extractFieldErrors } from '../../lib/validators';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { HistoryPanel } from '../ui/HistoryPanel';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, t } = useT();
  const {
    user,
    business,
    emailVerified,
    logout,
    resendVerificationEmail,
    refreshVerificationState,
    updateAccountDetails,
  } = useAuth();
  const { isOnline, error: dataError } = useData();
  const { showToast } = useToast();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem(EMAIL_BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [resending, setResending] = useState(false);

  const [accountOpen, setAccountOpen] = useState(false);
  const [accountBiz, setAccountBiz] = useState('');
  const [accountOwner, setAccountOwner] = useState('');
  const [accountErrors, setAccountErrors] = useState<Record<string, TranslationKey>>({});
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountHistoryOpen, setAccountHistoryOpen] = useState(false);

  const [unsyncedLogoutOpen, setUnsyncedLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useRegisterUnsaved('account-modal', accountOpen);

  // Scroll to top on navigation & update document.title
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    return scheduleIdlePrefetch(['/dashboard', '/sales', '/invoices', '/returns']);
  }, []);

  useEffect(() => {
    const matched = navRegistry.find(
      (f) => location.pathname === f.path || location.pathname.startsWith(`${f.path}/`),
    );
    const pageTitle = matched ? t(matched.labelKey) : t('app.wordmark');
    document.title = matched
      ? `${pageTitle} · ${t('app.wordmark')}`
      : t('app.wordmark');
  }, [location.pathname, lang, t]);

  // Refresh email verification state on window focus if not yet verified
  useEffect(() => {
    if (emailVerified || !user) return;
    const onFocus = () => {
      void refreshVerificationState().catch(() => {
        // Ignore transient offline reload failure
      });
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [emailVerified, user, refreshVerificationState]);

  const openAccountModal = () => {
    setAccountBiz(business?.businessName ?? '');
    setAccountOwner(business?.ownerName ?? '');
    setAccountErrors({});
    setAccountOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountSaving) return;

    const parsed = accountDetailsSchema.safeParse({
      businessName: accountBiz,
      ownerName: accountOwner,
    });
    if (!parsed.success) {
      setAccountErrors(extractFieldErrors(parsed.error));
      return;
    }

    setAccountErrors({});
    setAccountSaving(true);
    try {
      const changed = await updateAccountDetails(parsed.data);
      if (!changed) {
        showToast('validation.noChanges', 'error');
      } else {
        showToast('auth.accountUpdated', 'success');
        setAccountOpen(false);
      }
    } catch {
      showToast('auth.err.unknown', 'error');
    } finally {
      setAccountSaving(false);
    }
  };

  const handleLogoutClick = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await logout(false);
      if (res === 'unsynced') {
        setUnsyncedLogoutOpen(true);
      }
    } finally {
      setLoggingOut(false);
    }
  };

  const handleForceLogout = async () => {
    setLoggingOut(true);
    try {
      await logout(true);
      setUnsyncedLogoutOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleDismissVerify = () => {
    setBannerDismissed(true);
    try {
      window.sessionStorage.setItem(EMAIL_BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore
    }
  };

  const handleResendVerification = async () => {
    if (resending) return;
    setResending(true);
    try {
      await resendVerificationEmail();
      showToast('auth.verificationResent', 'success');
    } catch {
      showToast('auth.err.unknown', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-dvh bg-page text-text">
      <TopBar />
      <Sidebar onOpenAccount={openAccountModal} onLogout={() => void handleLogoutClick()} />

      <div className="pl-16 md:pl-[248px] pt-[calc(58px+env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          {/* Offline banner */}
          {!isOnline && (
            <div
              role="status"
              className="no-print rounded-[12px] bg-soft border border-line-strong px-4 py-3 flex items-center gap-3 text-text"
            >
              <CloudOff className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{t('app.offlineBanner')}</span>
            </div>
          )}

          {dataError && (
            <div role="alert" className="no-print rounded-[12px] border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
              <p className="text-sm font-bold">{t('app.dataConnectionTitle')}</p>
              <p className="mt-1 text-sm leading-6">
                {dataError.toLowerCase().includes('permission-denied')
                  ? t('app.dataPermissionError')
                  : t('app.dataConnectionError')}
              </p>
            </div>
          )}

          {/* Dismissible email verification banner */}
          {user && !emailVerified && !bannerDismissed && (
            <div
              role="status"
              className="no-print rounded-[12px] bg-card border border-line px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-card"
            >
              <div className="flex items-center gap-2.5 text-text min-w-0">
                <Mail className="w-4 h-4 shrink-0 text-black" strokeWidth={1.5} />
                <span className="break-words">
                  {t('auth.verifyBanner', { email: user.email ?? '' })}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  onClick={() => void handleResendVerification()}
                  loading={resending}
                  className="px-3 min-h-[38px]"
                >
                  {t('auth.resendVerification')}
                </Button>
                <button
                  type="button"
                  onClick={handleDismissVerify}
                  aria-label={t('app.dismiss')}
                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-[10px] text-text-muted hover:text-text hover:bg-soft cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}

          {/* Page transition + smooth language cross-fade */}
          <main id="main-content">
            <AnimatePresence mode="wait">
              <m.div
                key={`${location.pathname}-${lang}`}
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0.01 : 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {children}
              </m.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Account details modal (edit Business Name & Your Name, email read-only, no deletion) */}
      <Modal
        open={accountOpen}
        onClose={() => !accountSaving && setAccountOpen(false)}
        title={t('auth.accountModalTitle')}
      >
        <form onSubmit={handleSaveAccount} noValidate className="space-y-4">
          <Field
            id="acct-biz"
            label={t('auth.businessName')}
            hint={t('auth.businessNameHint')}
            error={accountErrors.businessName ? t(accountErrors.businessName) : undefined}
            required
          >
            <Input
              id="acct-biz"
              type="text"
              value={accountBiz}
              onChange={(e) => setAccountBiz(e.target.value)}
              hasError={Boolean(accountErrors.businessName)}
            />
          </Field>

          <Field
            id="acct-owner"
            label={t('auth.yourName')}
            hint={t('auth.yourNameHint')}
            error={accountErrors.ownerName ? t(accountErrors.ownerName) : undefined}
            required
          >
            <Input
              id="acct-owner"
              type="text"
              value={accountOwner}
              onChange={(e) => setAccountOwner(e.target.value)}
              hasError={Boolean(accountErrors.ownerName)}
            />
          </Field>

          <Field
            id="acct-email"
            label={t('auth.email')}
            hint={t('auth.emailReadOnly')}
          >
            <Input
              id="acct-email"
              type="email"
              value={business?.email ?? user?.email ?? ''}
              readOnly
              disabled
              className="bg-soft text-text-muted"
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              variant="ghost"
              onClick={() => setAccountHistoryOpen(true)}
            >
              <History className="w-4 h-4" strokeWidth={1.5} />
              <span>{t('app.viewHistory')}</span>
            </Button>

            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => setAccountOpen(false)}
                disabled={accountSaving}
              >
                {t('app.cancel')}
              </Button>
              <Button type="submit" variant="primary" loading={accountSaving}>
                {accountSaving ? t('app.saving') : t('app.save')}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <HistoryPanel
        open={accountHistoryOpen}
        onClose={() => setAccountHistoryOpen(false)}
        collectionPath={COLLECTION_BUSINESSES}
        docId={user?.uid ?? null}
        ownerId={user?.uid ?? null}
      />

      {/* Unsynced logout warning modal */}
      <Modal
        open={unsyncedLogoutOpen}
        onClose={() => setUnsyncedLogoutOpen(false)}
        title={t('auth.logoutUnsyncedTitle')}
        maxWidthClass="md:max-w-md"
      >
        <div className="space-y-5">
          <p className="text-text">{t('auth.logoutUnsyncedBody')}</p>
          <div className="flex flex-col sm:flex-row justify-end gap-3">
            <Button
              variant="primary"
              onClick={() => setUnsyncedLogoutOpen(false)}
              disabled={loggingOut}
            >
              {t('auth.stayUntilSynced')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void handleForceLogout()}
              loading={loggingOut}
            >
              {t('auth.logoutAnyway')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
