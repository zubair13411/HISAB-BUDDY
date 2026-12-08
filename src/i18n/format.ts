import { DHAKA_TIMEZONE } from '../constants';
import type { Language } from '../types';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toAsciiDigits(input: string): string {
  return input
    .replace(/[০-৯]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatDigits(value: string | number, lang: Language): string {
  const str = String(value);
  return lang === 'bn' ? toBanglaDigits(str) : toAsciiDigits(str);
}

export function normalizePhoneInput(input: string): string {
  const ascii = toAsciiDigits(input).trim();
  const hasPlus = ascii.startsWith('+');
  const digits = ascii.replace(/[^0-9]/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export function formatCount(value: number, lang: Language): string {
  const rounded = Math.round(value);
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(rounded);
  return lang === 'bn' ? toBanglaDigits(formatted) : toAsciiDigits(formatted);
}

export function formatMoney(amount: number, lang: Language): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;

  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);

  const localizedDigits = lang === 'bn' ? toBanglaDigits(formattedNumber) : toAsciiDigits(formattedNumber);
  return isNegative ? `-৳${localizedDigits}` : `৳${localizedDigits}`;
}

export function formatDate(date: Date, lang: Language): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: DHAKA_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return lang === 'bn' ? toBanglaDigits(formatted) : toAsciiDigits(formatted);
}

export function formatTime(date: Date, lang: Language): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: DHAKA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return lang === 'bn' ? toBanglaDigits(formatted) : toAsciiDigits(formatted);
}

export function formatDateTime(date: Date, lang: Language): string {
  return `${formatDate(date, lang)} · ${formatTime(date, lang)}`;
}

export function formatShortDay(date: Date, lang: Language): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: DHAKA_TIMEZONE,
    day: 'numeric',
    month: 'short',
  }).format(date);
  return lang === 'bn' ? toBanglaDigits(formatted) : toAsciiDigits(formatted);
}

export function formatShortMonth(date: Date, lang: Language): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN';
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: DHAKA_TIMEZONE,
    month: 'short',
    year: '2-digit',
  }).format(date);
  return lang === 'bn' ? toBanglaDigits(formatted) : toAsciiDigits(formatted);
}

export function getDhakaDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '1970');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '01');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '01');
  return { year, month, day };
}
