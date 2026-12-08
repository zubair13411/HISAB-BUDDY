import type { TranslationKey } from '../i18n/en';
import { toAsciiDigits } from '../i18n/format';

export interface LoginValues {
  email: string;
  password: string;
}

export interface SignUpValues {
  businessName: string;
  ownerName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, TranslationKey> };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmailAddress(raw: string): TranslationKey | null {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 120 || !EMAIL_REGEX.test(trimmed)) {
    return 'validation.email';
  }
  return null;
}

export function validateLoginForm(values: LoginValues): ValidationResult<LoginValues> {
  const errors: Record<string, TranslationKey> = {};
  const email = values.email.trim();
  const emailErr = validateEmailAddress(email);
  if (emailErr) errors.email = emailErr;
  if (!values.password || values.password.length < 1) {
    errors.password = 'validation.passwordLength';
  }
  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }
  return { success: true, data: { email, password: values.password } };
}

export function getPasswordStrength(password: string): 'weak' | 'fair' | 'strong' {
  if (!password) return 'weak';
  const hasLen8 = password.length >= 8;
  const hasLen12 = password.length >= 12;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /[0-9]/.test(toAsciiDigits(password));
  const hasUpperAndLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const score =
    (hasLen8 ? 1 : 0) +
    (hasLetter && hasNumber ? 1 : 0) +
    (hasLen12 ? 1 : 0) +
    (hasUpperAndLower ? 1 : 0) +
    (hasSymbol ? 1 : 0);

  if (score >= 4) return 'strong';
  if (score >= 2 && hasLen8 && hasLetter && hasNumber) return 'fair';
  return 'weak';
}

export function validateSignUpForm(values: SignUpValues): ValidationResult<SignUpValues> {
  const errors: Record<string, TranslationKey> = {};
  const businessName = values.businessName.trim();
  const ownerName = values.ownerName.trim();
  const email = values.email.trim();

  if (businessName.length < 2 || businessName.length > 80) {
    errors.businessName = 'validation.businessName';
  }
  if (ownerName.length < 2 || ownerName.length > 60) {
    errors.ownerName = 'validation.ownerName';
  }
  const emailErr = validateEmailAddress(email);
  if (emailErr) {
    errors.email = emailErr;
  }
  if (values.password.length < 8) {
    errors.password = 'validation.passwordLength';
  } else if (!/[A-Za-z]/.test(values.password)) {
    errors.password = 'validation.passwordLetter';
  } else if (!/[0-9]/.test(toAsciiDigits(values.password))) {
    errors.password = 'validation.passwordNumber';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'validation.passwordMismatch';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }
  return {
    success: true,
    data: {
      businessName,
      ownerName,
      email,
      password: values.password,
      confirmPassword: values.confirmPassword,
    },
  };
}
