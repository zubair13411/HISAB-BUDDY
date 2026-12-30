import { Eye, EyeOff, Smartphone, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthBackdrop } from '../components/art/AuthBackdrop';
import { LanguageToggle } from '../components/layout/LanguageToggle';
import { InstallButton } from '../components/pwa/InstallButton';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { Input } from '../components/ui/Input';
import type { TranslationKey } from '../i18n/en';
import { formatCount } from '../i18n/format';
import { useT } from '../i18n/LanguageProvider';
import { scheduleIdlePrefetch } from '../lib/perf';
import { useRegisterUnsaved } from '../lib/unsavedRegistry';
import { validateLoginForm } from '../lib/authValidators';
import { IOS_STANDALONE_TIP_SEEN_KEY, useInstall } from '../pwa/useInstall';
import { useAuth } from './AuthProvider';
import { mapAuthErrorToKey } from './authErrors';

const MAX_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 30;

export const Login: React.FC = () => {
  const { lang, t } = useT();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [formError, setFormError] = useState<TranslationKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const { isStandalone, isIOS } = useInstall();
  const [iosTipDismissed, setIosTipDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(IOS_STANDALONE_TIP_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  useRegisterUnsaved('login-form', Boolean(email || password));

  useEffect(() => {
    document.title = `${t('auth.loginTitle')} · ${t('app.wordmark')}`;
  }, [lang, t]);

  useEffect(() => {
    return scheduleIdlePrefetch(['/signup', '/forgot-password']);
  }, []);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  const validateField = (field: 'email' | 'password') => {
    const parsed = validateLoginForm({ email, password });
    if (parsed.success) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      if (parsed.errors[field]) next[field] = parsed.errors[field];
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownLeft > 0) return;

    setFormError(null);
    const parsed = validateLoginForm({ email, password });
    if (!parsed.success) {
      setErrors(parsed.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      if (isStandalone && isIOS) {
        try {
          window.localStorage.setItem(IOS_STANDALONE_TIP_SEEN_KEY, '1');
        } catch {
          // Ignore storage issues
        }
      }
      setFailedCount(0);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const nextCount = failedCount + 1;
      setFailedCount(nextCount);
      if (nextCount >= MAX_ATTEMPTS) {
        setCooldownLeft(COOLDOWN_SECONDS);
        setFailedCount(0);
      }
      setFormError(mapAuthErrorToKey(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-dvh flex flex-col justify-center px-4 py-16 pt-[max(72px,env(safe-area-inset-top))]">
      <AuthBackdrop />
      <LanguageToggle floating />

      <main className="relative z-10 w-full max-w-md mx-auto space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-text-muted hover:text-text transition-colors px-1 min-h-[36px]"
        >
          <span aria-hidden="true">←</span>
          <span>{t('overview.navOverview')}</span>
        </Link>
        <section className="rounded-[16px] bg-card border border-line p-6 sm:p-7 shadow-card">
          <div className="mb-5 pb-4 border-b border-line text-center space-y-1.5">
            <Link
              to="/"
              className="font-bold tracking-[0.22em] text-text hover:text-french-beige transition-colors inline-block"
            >
              {t('app.wordmark')}
            </Link>
            <p className="text-text-muted">{t('app.tagline')}</p>
          </div>

          <div className="mb-6 pb-4 border-b border-line">
            <h1 className="font-bold text-text">{t('auth.loginTitle')}</h1>
            <p className="text-text-muted mt-1">{t('auth.loginSubtitle')}</p>
          </div>

          {isStandalone && isIOS && !iosTipDismissed && (
            <div
              role="status"
              className="mb-5 rounded-[12px] bg-page border border-line-strong p-3.5 flex items-start justify-between gap-3 text-text"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Smartphone className="w-4 h-4 shrink-0 mt-1 text-black" strokeWidth={1.5} />
                <span className="break-words">{t('pwa.iosStandaloneTip')}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIosTipDismissed(true);
                  try {
                    window.localStorage.setItem(IOS_STANDALONE_TIP_SEEN_KEY, '1');
                  } catch {
                    // Ignore
                  }
                }}
                aria-label={t('app.dismiss')}
                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-[8px] text-text-muted hover:text-text hover:bg-soft cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field
              id="login-email"
              label={t('auth.email')}
              error={errors.email ? t(errors.email) : undefined}
              required
            >
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => validateField('email')}
                hasError={Boolean(errors.email)}
              />
            </Field>

            <Field
              id="login-password"
              label={t('auth.password')}
              error={errors.password ? t(errors.password) : undefined}
              required
              rightSlot={
                <Link
                  to="/forgot-password"
                  className="text-text-muted hover:text-text underline underline-offset-4 transition-colors"
                >
                  {t('auth.forgotLink')}
                </Link>
              }
            >
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => validateField('password')}
                  hasError={Boolean(errors.password)}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] text-text-muted hover:text-text cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </Field>

            {cooldownLeft > 0 && (
              <p role="alert" className="text-error">
                {t('auth.loginCooldown', { seconds: formatCount(cooldownLeft, lang) })}
              </p>
            )}

            {formError && cooldownLeft === 0 && (
              <p role="alert" className="text-error">
                {t(formError)}
              </p>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={submitting}
                disabled={cooldownLeft > 0}
              >
                {submitting ? t('app.saving') : t('auth.loginTitle')}
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-line text-center text-text-muted">
            <span>{t('auth.noAccount')} </span>
            <Link
              to="/signup"
              className="font-bold text-text underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              {t('auth.createOne')}
            </Link>

            <InstallButton variant="auth" />
          </div>
        </section>
      </main>
    </div>
  );
};
