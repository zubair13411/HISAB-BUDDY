import { Eye, EyeOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthBackdrop } from '../components/art/AuthBackdrop';
import { LanguageToggle } from '../components/layout/LanguageToggle';
import { InstallButton } from '../components/pwa/InstallButton';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { Input } from '../components/ui/Input';
import type { TranslationKey } from '../i18n/en';
import { useT } from '../i18n/LanguageProvider';
import { useRegisterUnsaved } from '../lib/unsavedRegistry';
import { getPasswordStrength, validateSignUpForm } from '../lib/authValidators';
import { useAuth } from './AuthProvider';
import { mapAuthErrorToKey } from './authErrors';

const DRAFT_KEY = 'hisab_buddy_signup_draft';

export const SignUp: React.FC = () => {
  const { lang, t } = useT();
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState(() => {
    try {
      return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || '{}').businessName || '';
    } catch {
      return '';
    }
  });
  const [ownerName, setOwnerName] = useState(() => {
    try {
      return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || '{}').ownerName || '';
    } catch {
      return '';
    }
  });
  const [email, setEmail] = useState(() => {
    try {
      return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || '{}').email || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [formError, setFormError] = useState<TranslationKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useRegisterUnsaved(
    'signup-form',
    Boolean(businessName || ownerName || email || password || confirmPassword),
  );

  useEffect(() => {
    document.title = `${t('auth.signupTitle')} · ${t('app.wordmark')}`;
  }, [lang, t]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ businessName, ownerName, email }),
      );
    } catch {
      // Ignore storage errors
    }
  }, [businessName, ownerName, email]);

  const strength = getPasswordStrength(password);
  const strengthLabel =
    strength === 'strong'
      ? t('auth.strengthStrong')
      : strength === 'fair'
        ? t('auth.strengthFair')
        : t('auth.strengthWeak');
  const strengthWidth =
    strength === 'strong'
      ? 'w-full bg-black'
      : strength === 'fair'
        ? 'w-2/3 bg-french-beige'
        : 'w-1/3 bg-rodeo-dust';

  const validateField = (
    field: 'businessName' | 'ownerName' | 'email' | 'password' | 'confirmPassword',
  ) => {
    const parsed = validateSignUpForm({
      businessName,
      ownerName,
      email,
      password,
      confirmPassword,
    });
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
    if (submitting) return;
    setFormError(null);

    const parsed = validateSignUpForm({
      businessName,
      ownerName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrors(parsed.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await signUp({
        businessName: parsed.data.businessName,
        ownerName: parsed.data.ownerName,
        email: parsed.data.email,
        password: parsed.data.password,
      });
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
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
            <h1 className="font-bold text-text">{t('auth.signupTitle')}</h1>
            <p className="text-text-muted mt-1">{t('auth.signupSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field
              id="signup-business"
              label={t('auth.businessName')}
              hint={t('auth.businessNameHint')}
              error={errors.businessName ? t(errors.businessName) : undefined}
              required
            >
              <Input
                id="signup-business"
                type="text"
                autoFocus
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                onBlur={() => validateField('businessName')}
                hasError={Boolean(errors.businessName)}
              />
            </Field>

            <Field
              id="signup-owner"
              label={t('auth.yourName')}
              hint={t('auth.yourNameHint')}
              error={errors.ownerName ? t(errors.ownerName) : undefined}
              required
            >
              <Input
                id="signup-owner"
                type="text"
                autoComplete="name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                onBlur={() => validateField('ownerName')}
                hasError={Boolean(errors.ownerName)}
              />
            </Field>

            <Field
              id="signup-email"
              label={t('auth.email')}
              error={errors.email ? t(errors.email) : undefined}
              required
            >
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => validateField('email')}
                hasError={Boolean(errors.email)}
              />
            </Field>

            <Field
              id="signup-password"
              label={t('auth.password')}
              hint={t('auth.passwordHint')}
              error={errors.password ? t(errors.password) : undefined}
              required
            >
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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
              {password.length > 0 && (
                <div className="pt-1 space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-soft overflow-hidden">
                    <div className={`h-full transition-all duration-200 ${strengthWidth}`} />
                  </div>
                  <div className="flex justify-between text-text-muted">
                    <span>{t('auth.strengthLabel')}</span>
                    <span className="font-bold text-text">{strengthLabel}</span>
                  </div>
                </div>
              )}
            </Field>

            <Field
              id="signup-confirm"
              label={t('auth.confirmPassword')}
              error={errors.confirmPassword ? t(errors.confirmPassword) : undefined}
              required
            >
              <div className="relative">
                <Input
                  id="signup-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => validateField('confirmPassword')}
                  hasError={Boolean(errors.confirmPassword)}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? t('auth.hidePassword') : t('auth.showPassword')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] text-text-muted hover:text-text cursor-pointer"
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </Field>

            {formError && (
              <p role="alert" className="text-error">
                {t(formError)}
              </p>
            )}

            <div className="pt-2">
              <Button type="submit" variant="primary" fullWidth loading={submitting}>
                {submitting ? t('app.saving') : t('auth.signupTitle')}
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-line text-center text-text-muted">
            <span>{t('auth.haveAccount')} </span>
            <Link
              to="/login"
              className="font-bold text-text underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              {t('auth.goLogin')}
            </Link>

            <InstallButton variant="auth" />
          </div>
        </section>
      </main>
    </div>
  );
};
