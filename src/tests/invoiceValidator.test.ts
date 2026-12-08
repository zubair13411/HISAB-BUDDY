import { describe, expect, it } from 'vitest';
import { invoiceSchema } from '../lib/validators';

const BASE_INVOICE = {
  customerName: 'Ayesha Rahman',
  city: 'Dhaka',
  district: 'Dhaka',
  thana: 'Dhanmondi',
  fullAddress: 'House 12, Road 4, Dhanmondi',
  phone: '01712345678',
  amountToPay: '1250',
};

describe('invoiceSchema optional custom invoiceNo and parcelId', () => {
  it('accepts arbitrary characters and symbols in invoiceNo and parcelId', () => {
    const parsed = invoiceSchema.safeParse({
      ...BASE_INVOICE,
      invoiceNo: "12,./;'[]@#",
      parcelId: 'iD#2@$4586',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.invoiceNo).toBe("12,./;'[]@#");
      expect(parsed.data.parcelId).toBe('iD#2@$4586');
    }
  });

  it('allows both invoiceNo and parcelId to be left blank', () => {
    const parsed = invoiceSchema.safeParse({
      ...BASE_INVOICE,
      invoiceNo: '',
      parcelId: '   ',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.invoiceNo).toBe('');
      expect(parsed.data.parcelId).toBe('');
    }
  });

  it('rejects invoiceNo or parcelId longer than 64 characters', () => {
    const parsed = invoiceSchema.safeParse({
      ...BASE_INVOICE,
      invoiceNo: 'A'.repeat(65),
      parcelId: 'B'.repeat(65),
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path[0]);
      expect(fields).toContain('invoiceNo');
      expect(fields).toContain('parcelId');
    }
  });
});
