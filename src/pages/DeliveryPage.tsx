import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  IndianRupee,
  Printer,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { formatDate, formatINR, todayISO } from '@/lib/utils';
import type { DeliveryRecord, DispatchStatus, Invoice, PaymentMethod, PaymentType } from '@/types';

export function DeliveryPage() {
  const [params] = useSearchParams();
  const deliveries = useStudioStore((s) => s.deliveries);
  const invoices = useStudioStore((s) => s.invoices);
  const payments = useStudioStore((s) => s.payments);
  const returns = useStudioStore((s) => s.returns);
  const orders = useStudioStore((s) => s.orders);
  const customers = useStudioStore((s) => s.customers);
  const stockItems = useStudioStore((s) => s.stockItems);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);

  const updateDeliveryStatus = useStudioStore((s) => s.updateDeliveryStatus);
  const postInvoice = useStudioStore((s) => s.postInvoice);
  const recordPayment = useStudioStore((s) => s.recordPayment);
  const createReturn = useStudioStore((s) => s.createReturn);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canEdit = hasPermission(currentRole, 'delivery', 'edit');

  const [tab, setTab] = useState<'dispatch' | 'invoices' | 'returns'>('dispatch');
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? 'All');

  const [labelPreview, setLabelPreview] = useState<DeliveryRecord | null>(null);
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI (Demo)');
  const [payType, setPayType] = useState<PaymentType>('Balance');
  const [payNote, setPayNote] = useState('');

  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [retOrderId, setRetOrderId] = useState(orders[0]?.id ?? '');
  const [retStockId, setRetStockId] = useState(stockItems[0]?.id ?? '');
  const [retQty, setRetQty] = useState(1);
  const [retReason, setRetReason] = useState('');
  const [retDisposition, setRetDisposition] = useState<'Restock' | 'Damaged' | 'Reprint'>('Restock');

  const getOrder = (id: string) => orders.find((o) => o.id === id);
  const getCustomerName = (ordId: string) => {
    const o = getOrder(ordId);
    return o ? customers.find((c) => c.id === o.customerId)?.name ?? 'Customer' : '—';
  };
  const getInvoice = (id: string) => invoices.find((i) => i.id === id);

  const filteredDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          (activeBranchId === 'all' || d.branchId === activeBranchId) &&
          (statusFilter === 'All' || d.dispatchStatus === statusFilter)
      ),
    [deliveries, activeBranchId, statusFilter]
  );

  const filteredInvoices = useMemo(
    () =>
      invoices.filter(
        (i) => activeBranchId === 'all' || i.branchId === activeBranchId
      ),
    [invoices, activeBranchId]
  );

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const res = recordPayment({
      invoiceId: payInvoice.id,
      amount: Number(payAmount),
      method: payMethod,
      type: payType,
      date: todayISO(),
      note: payNote,
    });
    if (!res.ok) {
      pushToast({ title: 'Payment blocked', description: res.error, variant: 'error' });
      return;
    }
    pushToast({
      title: `Recorded ${payType} ${formatINR(payAmount)}`,
      description: 'Simulated local payment added to invoice ledger.',
      variant: 'success',
    });
    setPayInvoice(null);
    setPayNote('');
  };

  const handleCreateReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createReturn({
      orderId: retOrderId,
      stockItemId: retStockId,
      quantity: retQty,
      reason: retReason || 'Customer return',
      disposition: retDisposition,
      refundAmount: 0,
    });
    if (!res.ok) {
      pushToast({ title: res.error ?? 'Failed', variant: 'error' });
      return;
    }
    pushToast({
      title: `Return ${res.data?.refId} processed`,
      description: `Disposition: ${retDisposition}`,
      variant: 'success',
    });
    setReturnModalOpen(false);
    setRetReason('');
  };

  return (
    <div>
      <PageHeader
        title="Delivery & Billing"
        description="Packing manifests, printable shipping labels, simulated shipment tracking, invoices, and returns."
        actions={
          canEdit ? (
            <button
              type="button"
              onClick={() => setReturnModalOpen(true)}
              className="btn-secondary"
            >
              <RotateCcw className="h-4 w-4" />
              Log Return
            </button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4 border-b border-cream-200 dark:border-[#44222f]">
        {[
          { id: 'dispatch', label: `Dispatch & Labels (${filteredDeliveries.length})`, icon: Truck },
          { id: 'invoices', label: `Invoices & Balances (${filteredInvoices.length})`, icon: FileText },
          { id: 'returns', label: `Returns (${returns.length})`, icon: RotateCcw },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-colors ${
                active
                  ? 'border-coral-500 text-burgundy-950 dark:text-cream-50'
                  : 'border-transparent text-burgundy-600/80 dark:text-cream-300/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'dispatch' && (
        <>
          <div className="mb-4 flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="studio-input w-auto"
            >
              <option value="All">All Dispatch States</option>
              <option value="Packing">Packing</option>
              <option value="Label Ready">Label Ready</option>
              <option value="In Transit">In Transit</option>
              <option value="Delivered">Delivered</option>
            </select>
            <span className="text-[11px] text-burgundy-600/75 dark:text-cream-300/70">
              All courier labels & shipment transitions are local demo simulations.
            </span>
          </div>

          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                  <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                    <th className="px-4 py-3">Ref ID</th>
                    <th className="px-4 py-3">Order & Customer</th>
                    <th className="px-4 py-3">Packaging</th>
                    <th className="px-4 py-3">Shipping Address</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Tracking Label</th>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                  {filteredDeliveries.map((del) => {
                    const ord = getOrder(del.orderId);
                    const inv = getInvoice(del.invoiceId);
                    return (
                      <tr key={del.id} className="hover:bg-cream-50/70 dark:hover:bg-[#2b151e]/60">
                        <td className="px-4 py-3 font-mono text-xs font-semibold">{del.refId}</td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-mono font-semibold">{ord?.refId ?? '—'}</div>
                          <div className="text-[11px] opacity-75">{getCustomerName(del.orderId)}</div>
                        </td>
                        <td className="px-4 py-3 text-xs max-w-[160px] truncate">{del.packaging}</td>
                        <td className="px-4 py-3 text-xs max-w-[200px] truncate">{del.shippingAddress}</td>
                        <td className="px-4 py-3 text-xs">{del.deliveryMode}</td>
                        <td className="px-4 py-3 font-mono text-xs">{del.trackingLabel}</td>
                        <td className="px-4 py-3 text-xs">
                          {inv ? (
                            <div>
                              <span className="font-mono">{inv.refId}</span>
                              <div className="text-[10px] text-burgundy-500">
                                Bal: {formatINR(inv.balanceAmount)}
                              </div>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={del.dispatchStatus} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => setLabelPreview(del)}
                            className="btn-secondary text-xs py-1 px-2"
                            title="Printable label preview"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Label
                          </button>
                          {canEdit && del.dispatchStatus !== 'Delivered' && (
                            <select
                              value={del.dispatchStatus}
                              onChange={(e) => {
                                const next = e.target.value as DispatchStatus;
                                updateDeliveryStatus(del.id, next);
                                pushToast({
                                  title: `${del.refId} → ${next} (Demo)`,
                                  variant: 'success',
                                });
                              }}
                              className="studio-input w-auto inline-block py-1 text-xs"
                              aria-label={`Update status for ${del.refId}`}
                            >
                              <option value="Packing">Packing</option>
                              <option value="Label Ready">Label Ready</option>
                              <option value="In Transit">In Transit</option>
                              <option value="Delivered">Delivered</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'invoices' && (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-right">Tax</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredInvoices.map((inv) => {
                  const ord = getOrder(inv.orderId);
                  return (
                    <tr key={inv.id} className="hover:bg-cream-50/70 dark:hover:bg-[#2b151e]/60">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{inv.refId}</td>
                      <td className="px-4 py-3 font-mono text-xs">{ord?.refId ?? '—'}</td>
                      <td className="px-4 py-3 text-xs">
                        {customers.find((c) => c.id === inv.customerId)?.name ?? 'Customer'}
                      </td>
                      <td className="px-4 py-3 text-xs text-right">{formatINR(inv.subtotal)}</td>
                      <td className="px-4 py-3 text-xs text-right">{formatINR(inv.taxAmount)}</td>
                      <td className="px-4 py-3 text-xs text-right font-semibold">
                        {formatINR(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-right text-emerald-700 dark:text-emerald-300 font-semibold">
                        {formatINR(inv.paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-right font-bold text-coral-700 dark:text-coral-300">
                        {formatINR(inv.balanceAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                        {canEdit && inv.status === 'Draft' && (
                          <button
                            type="button"
                            onClick={() => {
                              postInvoice(inv.id);
                              pushToast({ title: `Posted ${inv.refId}`, variant: 'success' });
                            }}
                            className="btn-secondary text-xs py-1 px-2"
                          >
                            Post
                          </button>
                        )}
                        {canEdit && inv.status !== 'Void' && inv.balanceAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayInvoice(inv);
                              setPayAmount(inv.balanceAmount);
                              setPayType('Balance');
                            }}
                            className="btn-coral text-xs py-1 px-2.5"
                          >
                            <IndianRupee className="h-3 w-3" />
                            Pay (Demo)
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-cream-50 dark:bg-[#2b151e] border-t border-cream-200 dark:border-[#44222f] text-[11px] text-burgundy-700/75 dark:text-cream-300/75">
            Total recorded demo payments: {payments.length} transaction(s). Demo tax figures are illustrative only.
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Disposition</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{r.refId}</td>
                    <td className="px-4 py-3 font-mono text-xs">{getOrder(r.orderId)?.refId ?? '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      {customers.find((c) => c.id === r.customerId)?.name ?? 'Customer'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{r.quantity}</td>
                    <td className="px-4 py-3 text-xs">{r.disposition}</td>
                    <td className="px-4 py-3 text-xs">{r.reason}</td>
                    <td className="px-4 py-3 text-xs">{formatDate(r.date, settings.dateFormat)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Shipping Label Modal */}
      <Modal
        open={Boolean(labelPreview)}
        onClose={() => setLabelPreview(null)}
        title="Printable Packing Manifest & Label"
        subtitle="Simulated shipping label formatted for studio printing."
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setLabelPreview(null)} className="btn-secondary">
              Close
            </button>
            <button type="button" onClick={() => window.print()} className="btn-primary">
              <Printer className="h-4 w-4" />
              Print Label
            </button>
          </>
        }
      >
        {labelPreview && (
          <div className="border-2 border-burgundy-900 rounded-xl p-5 bg-white text-burgundy-950 space-y-4">
            <div className="flex items-start justify-between border-b-2 border-burgundy-900 pb-3">
              <BrandLogo />
              <div className="text-right text-[11px]">
                <div className="font-bold uppercase tracking-wide">{labelPreview.deliveryMode}</div>
                <div className="font-mono font-bold text-sm mt-0.5">{labelPreview.trackingLabel}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[10px] font-bold uppercase text-burgundy-600">Ship To</div>
                <div className="font-bold text-sm mt-0.5">{getCustomerName(labelPreview.orderId)}</div>
                <div className="mt-1 leading-relaxed">{labelPreview.shippingAddress}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-burgundy-600">Order Contents</div>
                <div className="font-semibold mt-0.5">
                  {getOrder(labelPreview.orderId)?.refId} —{' '}
                  {getOrder(labelPreview.orderId)?.quantity}×{' '}
                  {getOrder(labelPreview.orderId)?.templateNameSnapshot}
                </div>
                <div className="mt-1 text-[11px]">Packaging: {labelPreview.packaging}</div>
              </div>
            </div>
            <div className="border-t border-dashed border-burgundy-300 pt-3 flex items-center justify-between text-[10px] text-burgundy-700">
              <span>{settings.businessName} · {settings.address}, {settings.city}</span>
              <span className="font-mono font-bold">DEMO LABEL · NOT FOR COURIER</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        title={payInvoice ? `Record Payment — ${payInvoice.refId}` : ''}
        subtitle="Simulated local payment entry — no real payment gateway is called."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setPayInvoice(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="pay-form" className="btn-coral">
              Save Payment (Demo)
            </button>
          </>
        }
      >
        <form id="pay-form" onSubmit={handleRecordPayment} className="space-y-3">
          <div>
            <label className="studio-label">Amount (₹)</label>
            <input
              type="number"
              min={1}
              step="0.01"
              className="studio-input"
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              required
            />
          </div>
          <div>
            <label className="studio-label">Payment Method (Simulated)</label>
            <select
              className="studio-input"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            >
              <option value="UPI (Demo)">UPI (Demo)</option>
              <option value="Cash (Demo)">Cash (Demo)</option>
              <option value="Card (Demo)">Card (Demo)</option>
              <option value="Bank Transfer (Demo)">Bank Transfer (Demo)</option>
            </select>
          </div>
          <div>
            <label className="studio-label">Type</label>
            <select
              className="studio-input"
              value={payType}
              onChange={(e) => setPayType(e.target.value as PaymentType)}
            >
              <option value="Balance">Balance</option>
              <option value="Deposit">Deposit</option>
              <option value="Refund">Refund</option>
            </select>
          </div>
          <div>
            <label className="studio-label">Note</label>
            <input
              className="studio-input"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Receipt ref or remark…"
            />
          </div>
        </form>
      </Modal>

      {/* Log Return Modal */}
      <Modal
        open={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        title="Log Customer Return"
        subtitle="Restock or mark damaged directly in the inventory movement ledger."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setReturnModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="ret-form" className="btn-coral">
              Process Return
            </button>
          </>
        }
      >
        <form id="ret-form" onSubmit={handleCreateReturn} className="space-y-3">
          <div>
            <label className="studio-label">Order</label>
            <select
              className="studio-input"
              value={retOrderId}
              onChange={(e) => setRetOrderId(e.target.value)}
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.refId} — {getCustomerName(o.id)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">Linked Blank Stock</label>
            <select
              className="studio-input"
              value={retStockId}
              onChange={(e) => setRetStockId(e.target.value)}
            >
              {stockItems.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.blankSku} — {st.material}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="studio-label">Qty</label>
              <input
                type="number"
                min={1}
                className="studio-input"
                value={retQty}
                onChange={(e) => setRetQty(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div>
              <label className="studio-label">Disposition</label>
              <select
                className="studio-input"
                value={retDisposition}
                onChange={(e) => setRetDisposition(e.target.value as 'Restock' | 'Damaged' | 'Reprint')}
              >
                <option value="Restock">Restock</option>
                <option value="Damaged">Damaged</option>
                <option value="Reprint">Reprint</option>
              </select>
            </div>
          </div>
          <div>
            <label className="studio-label">Reason *</label>
            <input
              className="studio-input"
              value={retReason}
              onChange={(e) => setRetReason(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
