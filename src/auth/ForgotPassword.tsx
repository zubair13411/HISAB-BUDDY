import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthBackdrop } from '../components/art/AuthBackdrop';
import { LanguageToggle } from '../components/layout/LanguageToggle';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { Input } from '../components/ui/Input';
import type { TranslationKey } from '../i18n/en';
import { useT } from '../i18n/LanguageProvider';
import { validateEmailAddress } from '../lib/authValidators';
import { useAuth } from './AuthProvider';

export const ForgotPassword: React.FC = () => {
  const { lang, t } = useT();
  const { sendResetEmail } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<TranslationKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = `${t('auth.forgotTitle')} · ${t('app.wordmark')}`;
  }, [lang, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = email.trim();
    const err = validateEmailAddress(trimmed);
    if (err) {
      setEmailError(err);
      return;
    }

    setEmailError(null);
    setSubmitting(true);
    try {
      await sendResetEmail(trimmed);
    } catch {
      // Intentionally show the same neutral confirmation message to avoid email enumeration
    } finally {
      setSubmitted(true);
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
            <h1 className="font-bold text-text">{t('auth.forgotTitle')}</h1>
            <p className="text-text-muted mt-1">{t('auth.forgotSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field
              id="forgot-email"
              label={t('auth.email')}
              error={emailError ? t(emailError) : undefined}
              required
            >
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                hasError={Boolean(emailError)}
              />
            </Field>

            {submitted && (
              <div
                role="status"
                className="rounded-[12px] bg-page border border-line p-3.5 text-text"
              >
                {t('auth.resetSentNeutral')}
              </div>
            )}

            <Button type="submit" variant="primary" fullWidth loading={submitting}>
              {submitting ? t('app.saving') : t('auth.sendResetLink')}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-line text-center">
            <Link
              to="/login"
              className="font-bold text-text underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              {t('auth.backToLogin')}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};
