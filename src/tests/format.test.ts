import { describe, expect, it } from 'vitest';
import {
  formatCount,
  formatMoney,
  normalizePhoneInput,
  toAsciiDigits,
  toBanglaDigits,
} from '../i18n/format';

describe('format.ts', () => {
  it('converts Bangla digits to ASCII and vice versa', () => {
    expect(toAsciiDigits('০১৭১২৩৪৫৬৭৮')).toBe('01712345678');
    expect(toBanglaDigits('12345')).toBe('১২৩৪৫');
  });

  it('normalizes phone inputs with spaces, dashes, and Bangla digits', () => {
    expect(normalizePhoneInput(' +৮৮০১৭১১-২২৩৩৪৪ ')).toBe('+8801711223344');
    expect(normalizePhoneInput('০১৭১১ ২২৩৩৪৪')).toBe('01711223344');
  });

  it('formats money with Bangladeshi lakh/crore grouping and ৳ prefix in both languages', () => {
    expect(formatMoney(1234567, 'en')).toBe('৳12,34,567');
    expect(formatMoney(1234567, 'bn')).toBe('৳১২,৩৪,৫৬৭');
    expect(formatMoney(-250.5, 'en')).toBe('-৳250.50');
    expect(formatMoney(-250.5, 'bn')).toBe('-৳২৫০.৫০');
  });

  it('formats counts in English and Bangla digits', () => {
    expect(formatCount(42, 'en')).toBe('42');
    expect(formatCount(42, 'bn')).toBe('৪২');
  });
});
