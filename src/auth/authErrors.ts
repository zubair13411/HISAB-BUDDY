import type { TranslationKey } from '../i18n/en';

export function mapAuthErrorToKey(error: unknown): TranslationKey {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'auth.err.emailInUse';
    case 'auth/invalid-email':
      return 'auth.err.invalidEmail';
    case 'auth/weak-password':
      return 'auth.err.weakPassword';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'auth.err.invalidCredential';
    case 'auth/network-request-failed':
      return 'auth.err.network';
    case 'auth/too-many-requests':
      return 'auth.err.tooManyRequests';
    case 'auth/operation-not-allowed':
      return 'auth.err.operationNotAllowed';
    default:
      return 'auth.err.unknown';
  }
}
