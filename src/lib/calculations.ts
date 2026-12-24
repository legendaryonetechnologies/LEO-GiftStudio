import type {
  Invoice,
  OrderStatus,
  Payment,
  ProductionStage,
  StockItem,
  StockStatus,
} from '@/types';
import { roundCurrency } from './utils';

export interface OrderPricingInput {
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
}

export interface OrderPricingResult {
  subtotal: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateOrderPricing(input: OrderPricingInput): OrderPricingResult {
  const qty = Math.max(0, Math.floor(input.quantity));
  const unitPrice = Math.max(0, input.unitPrice);
  const subtotal = roundCurrency(qty * unitPrice);
  const discount = Math.min(subtotal, Math.max(0, input.discountAmount));
  const taxableAmount = roundCurrency(subtotal - discount);
  const taxAmount = roundCurrency((taxableAmount * Math.max(0, input.taxRate)) / 100);
  const totalAmount = roundCurrency(taxableAmount + taxAmount);

  return { subtotal, taxableAmount, taxAmount, totalAmount };
}

export function computeInvoiceBalance(
  invoiceTotal: number,
  payments: Pick<Payment, 'amount' | 'type'>[]
): { paidAmount: number; balanceAmount: number; paymentStatus: 'Unpaid' | 'Partial' | 'Paid' | 'Refunded' } {
  const netPaid = roundCurrency(
    payments.reduce((sum, p) => {
      if (p.type === 'Refund') return sum - Math.abs(p.amount);
      return sum + Math.abs(p.amount);
    }, 0)
  );
  const balance = roundCurrency(Math.max(0, invoiceTotal - netPaid));

  if (payments.some((p) => p.type === 'Refund') && netPaid <= 0) {
    return { paidAmount: Math.max(0, netPaid), balanceAmount: balance, paymentStatus: 'Refunded' };
  }
  if (netPaid <= 0) {
    return { paidAmount: 0, balanceAmount: balance, paymentStatus: 'Unpaid' };
  }
  if (balance <= 0.01) {
    return { paidAmount: netPaid, balanceAmount: 0, paymentStatus: 'Paid' };
  }
  return { paidAmount: netPaid, balanceAmount: balance, paymentStatus: 'Partial' };
}

export function deriveStockStatus(item: Pick<StockItem, 'availableQty' | 'reorderLevel' | 'status'>): StockStatus {
  if (item.status === 'Discontinued') return 'Discontinued';
  if (item.availableQty <= 0) return 'Out of Stock';
  if (item.availableQty <= item.reorderLevel) return 'Low Stock';
  return 'In Stock';
}

export function computeTotalStockValue(items: StockItem[]): number {
  return roundCurrency(
    items.reduce((sum, i) => sum + (i.availableQty + i.reservedQty) * i.cost, 0)
  );
}

export function computeMarginPercent(baseCost: number, retailPrice: number): number {
  if (retailPrice <= 0) return 0;
  return roundCurrency(((retailPrice - baseCost) / retailPrice) * 100);
}

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Draft: ['Confirmed', 'Artwork Review', 'Cancelled'],
  Confirmed: ['Artwork Review', 'Cancelled'],
  'Artwork Review': ['Approved', 'Cancelled'],
  Approved: ['In Production', 'Artwork Review', 'Cancelled'],
  'In Production': ['Ready to Dispatch'],
  'Ready to Dispatch': ['Dispatched'],
  Dispatched: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export const PRODUCTION_STAGES: ProductionStage[] = [
  'Queued',
  'Printing',
  'Finishing',
  'QC',
  'Packed',
  'Completed',
];

export function nextProductionStage(stage: ProductionStage): ProductionStage | null {
  const idx = PRODUCTION_STAGES.indexOf(stage);
  if (idx === -1 || idx === PRODUCTION_STAGES.length - 1) return null;
  return PRODUCTION_STAGES[idx + 1];
}

export function computeRevenueSummary(invoices: Invoice[], payments: Payment[]) {
  const posted = invoices.filter((i) => i.status === 'Posted');
  const billed = roundCurrency(posted.reduce((s, i) => s + i.totalAmount, 0));
  const outstanding = roundCurrency(posted.reduce((s, i) => s + i.balanceAmount, 0));
  const collected = roundCurrency(
    payments.reduce((s, p) => (p.type === 'Refund' ? s - p.amount : s + p.amount), 0)
  );
  return { billed, outstanding, collected, postedCount: posted.length };
}
