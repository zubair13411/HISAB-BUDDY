import { ShieldCheck } from 'lucide-react';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { useT } from '../i18n/LanguageProvider';
import { useAuth } from './AuthProvider';

interface GuestGateContextValue {
  isGuest: boolean;
  /** Opens the gentle account prompt if signed out. Returns true if signed in. */
  ensureSignedIn: () => boolean;
  openAuthPrompt: () => void;
}

const GuestGateContext = createContext<GuestGateContextValue | null>(null);

export const GuestGateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isGuest = !user;

  const openAuthPrompt = useCallback(() => {
    setOpen(true);
  }, []);

  const ensureSignedIn = useCallback(() => {
    if (user) return true;
    setOpen(true);
    return false;
  }, [user]);

  const value = useMemo(
    () => ({ isGuest, ensureSignedIn, openAuthPrompt }),
    [isGuest, ensureSignedIn, openAuthPrompt],
  );

  return (
    <GuestGateContext.Provider value={value}>
      {children}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('preview.gateTitle')}
        maxWidthClass="md:max-w-md"
        zIndexClass="z-[55]"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 text-text">
            <span className="w-10 h-10 rounded-[12px] bg-soft inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-black" strokeWidth={1.5} />
            </span>
            <p className="text-text-muted leading-relaxed">{t('preview.gateBody')}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setOpen(false);
                navigate('/signup');
              }}
            >
              {t('nav.signUp')}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setOpen(false);
                navigate('/login');
              }}
            >
              {t('nav.logIn')}
            </Button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-text-muted hover:text-text underline underline-offset-4 transition-colors cursor-pointer"
            >
              {t('preview.gateKeepExploring')}
            </button>
          </div>
        </div>
      </Modal>
    </GuestGateContext.Provider>
  );
};

export function useGuestGate() {
  const ctx = useContext(GuestGateContext);
  if (!ctx) {
    throw new Error('useGuestGate must be used inside GuestGateProvider');
  }
  return ctx;
}
