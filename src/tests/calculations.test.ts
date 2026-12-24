import { describe, expect, it } from 'vitest';
import {
  calculateOrderPricing,
  canTransitionOrder,
  computeInvoiceBalance,
  computeMarginPercent,
  deriveStockStatus,
  nextProductionStage,
} from '@/lib/calculations';

describe('LEO GiftStudio pricing & workflow calculations', () => {
  it('computes order subtotal, discount, GST, and total with currency-safe rounding', () => {
    const res = calculateOrderPricing({
      quantity: 12,
      unitPrice: 1699,
      discountAmount: 1000,
      taxRate: 18,
    });
    expect(res.subtotal).toBe(20388);
    expect(res.taxableAmount).toBe(19388);
    expect(res.taxAmount).toBe(3489.84);
    expect(res.totalAmount).toBe(22877.84);
  });

  it('clamps discount so taxable amount never goes negative', () => {
    const res = calculateOrderPricing({
      quantity: 2,
      unitPrice: 300,
      discountAmount: 999,
      taxRate: 18,
    });
    expect(res.subtotal).toBe(600);
    expect(res.taxableAmount).toBe(0);
    expect(res.totalAmount).toBe(0);
  });

  it('computes invoice balance across deposits, balances, and refunds', () => {
    const partial = computeInvoiceBalance(10000, [{ amount: 3500, type: 'Deposit' }]);
    expect(partial.paidAmount).toBe(3500);
    expect(partial.balanceAmount).toBe(6500);
    expect(partial.paymentStatus).toBe('Partial');

    const paid = computeInvoiceBalance(10000, [
      { amount: 3500, type: 'Deposit' },
      { amount: 6500, type: 'Balance' },
    ]);
    expect(paid.balanceAmount).toBe(0);
    expect(paid.paymentStatus).toBe('Paid');

    const refunded = computeInvoiceBalance(1000, [
      { amount: 1000, type: 'Deposit' },
      { amount: 1000, type: 'Refund' },
    ]);
    expect(refunded.paidAmount).toBe(0);
    expect(refunded.paymentStatus).toBe('Refunded');
  });

  it('derives accurate stock status from available quantity and reorder level', () => {
    expect(deriveStockStatus({ availableQty: 0, reorderLevel: 20, status: 'In Stock' })).toBe('Out of Stock');
    expect(deriveStockStatus({ availableQty: 15, reorderLevel: 20, status: 'In Stock' })).toBe('Low Stock');
    expect(deriveStockStatus({ availableQty: 50, reorderLevel: 20, status: 'In Stock' })).toBe('In Stock');
    expect(deriveStockStatus({ availableQty: 0, reorderLevel: 20, status: 'Discontinued' })).toBe('Discontinued');
  });

  it('enforces valid order and production stage transitions', () => {
    expect(canTransitionOrder('Draft', 'Artwork Review')).toBe(true);
    expect(canTransitionOrder('Draft', 'Delivered')).toBe(false);
    expect(canTransitionOrder('Delivered', 'Cancelled')).toBe(false);
    expect(nextProductionStage('Queued')).toBe('Printing');
    expect(nextProductionStage('Packed')).toBe('Completed');
    expect(nextProductionStage('Completed')).toBe(null);
  });

  it('computes template retail margin percent', () => {
    expect(computeMarginPercent(115, 349)).toBeCloseTo(67.05, 1);
    expect(computeMarginPercent(100, 0)).toBe(0);
  });
});
