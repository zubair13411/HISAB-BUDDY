import { z } from 'zod';
import { MAX_MONEY, MIN_MONEY, PLATFORMS } from '../constants';
import type { TranslationKey } from '../i18n/en';
import { normalizePhoneInput, toAsciiDigits } from '../i18n/format';

const BD_OR_INTL_PHONE_REGEX =
  /^(?:\+8801[3-9][0-9]{8}|01[3-9][0-9]{8}|\+(?!880)[1-9][0-9]{6,14}|(?!01)[0-9]{7,15})$/;

export function parseLocalizedMoney(raw: string): number | null {
  const ascii = toAsciiDigits(raw).replace(/,/g, '').trim();
  if (!ascii || !/^-?\d+(?:\.\d{1,2})?$/.test(ascii)) {
    return null;
  }
  const num = Number(ascii);
  if (!Number.isFinite(num)) {
    return null;
  }
  return Math.round(num * 100) / 100;
}

function moneyField(allowNegative: boolean) {
  return z
    .string()
    .transform((val) => parseLocalizedMoney(val))
    .refine((val): val is number => val !== null, {
      message: 'validation.moneyInvalid' satisfies TranslationKey,
    })
    .refine((val) => allowNegative || val >= 0, {
      message: 'validation.moneyNonNegative' satisfies TranslationKey,
    })
    .refine((val) => val >= MIN_MONEY && val <= MAX_MONEY, {
      message: 'validation.moneyRange' satisfies TranslationKey,
    });
}

export const phoneFieldSchema = z
  .string()
  .transform((val) => normalizePhoneInput(val))
  .refine((val) => BD_OR_INTL_PHONE_REGEX.test(val), {
    message: 'validation.phone' satisfies TranslationKey,
  });

export const businessNameSchema = z
  .string()
  .trim()
  .min(2, { message: 'validation.businessName' satisfies TranslationKey })
  .max(80, { message: 'validation.businessName' satisfies TranslationKey });

export const ownerNameSchema = z
  .string()
  .trim()
  .min(2, { message: 'validation.ownerName' satisfies TranslationKey })
  .max(60, { message: 'validation.ownerName' satisfies TranslationKey });

export const emailSchema = z
  .string()
  .trim()
  .min(3, { message: 'validation.email' satisfies TranslationKey })
  .max(120, { message: 'validation.email' satisfies TranslationKey })
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
    message: 'validation.email' satisfies TranslationKey,
  });

export const passwordSchema = z
  .string()
  .min(8, { message: 'validation.passwordLength' satisfies TranslationKey })
  .refine((val) => /[A-Za-z]/.test(val), {
    message: 'validation.passwordLetter' satisfies TranslationKey,
  })
  .refine((val) => /[0-9]/.test(toAsciiDigits(val)), {
    message: 'validation.passwordNumber' satisfies TranslationKey,
  });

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

export const signUpSchema = z
  .object({
    businessName: businessNameSchema,
    ownerName: ownerNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordMismatch' satisfies TranslationKey,
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: 'validation.passwordLength' satisfies TranslationKey }),
});

export const accountDetailsSchema = z.object({
  businessName: businessNameSchema,
  ownerName: ownerNameSchema,
});

export const saleSchema = z.object({
  platform: z.enum(PLATFORMS, { message: 'validation.platform' satisfies TranslationKey }),
  customerName: z
    .string()
    .trim()
    .min(2, { message: 'validation.customerName' satisfies TranslationKey })
    .max(80, { message: 'validation.customerName' satisfies TranslationKey }),
  phone: phoneFieldSchema,
  address: z
    .string()
    .trim()
    .min(5, { message: 'validation.address' satisfies TranslationKey })
    .max(300, { message: 'validation.address' satisfies TranslationKey }),
  productName: z
    .string()
    .trim()
    .min(2, { message: 'validation.productName' satisfies TranslationKey })
    .max(120, { message: 'validation.productName' satisfies TranslationKey }),
  sellingPrice: moneyField(false),
  profit: moneyField(true),
});

export const invoiceSchema = z.object({
  invoiceNo: z
    .string()
    .trim()
    .max(64, { message: 'validation.invoiceNo' satisfies TranslationKey }),
  parcelId: z
    .string()
    .trim()
    .max(64, { message: 'validation.parcelId' satisfies TranslationKey }),
  customerName: z
    .string()
    .trim()
    .min(2, { message: 'validation.customerName' satisfies TranslationKey })
    .max(80, { message: 'validation.customerName' satisfies TranslationKey }),
  city: z
    .string()
    .trim()
    .min(2, { message: 'validation.city' satisfies TranslationKey })
    .max(60, { message: 'validation.city' satisfies TranslationKey }),
  district: z
    .string()
    .trim()
    .min(2, { message: 'validation.district' satisfies TranslationKey })
    .max(60, { message: 'validation.district' satisfies TranslationKey }),
  thana: z
    .string()
    .trim()
    .min(2, { message: 'validation.thana' satisfies TranslationKey })
    .max(60, { message: 'validation.thana' satisfies TranslationKey }),
  fullAddress: z
    .string()
    .trim()
    .min(5, { message: 'validation.fullAddress' satisfies TranslationKey })
    .max(300, { message: 'validation.fullAddress' satisfies TranslationKey }),
  phone: phoneFieldSchema,
  amountToPay: moneyField(false),
});

export const returnSchema = z.object({
  productName: z
    .string()
    .trim()
    .min(2, { message: 'validation.productName' satisfies TranslationKey })
    .max(120, { message: 'validation.productName' satisfies TranslationKey }),
  customerName: z
    .string()
    .trim()
    .min(2, { message: 'validation.customerName' satisfies TranslationKey })
    .max(80, { message: 'validation.customerName' satisfies TranslationKey }),
  phone: phoneFieldSchema,
  productAmount: moneyField(false),
  profitLost: moneyField(true),
  reason: z
    .string()
    .trim()
    .min(5, { message: 'validation.reason' satisfies TranslationKey })
    .max(1000, { message: 'validation.reason' satisfies TranslationKey }),
  linkedSaleId: z.string().trim().optional(),
});

export function extractFieldErrors(error: z.ZodError): Record<string, TranslationKey> {
  const result: Record<string, TranslationKey> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !result[field]) {
      result[field] = issue.message as TranslationKey;
    }
  }
  return result;
}
