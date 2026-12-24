import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Download,
  Eye,
  Plus,
  Search,
  ShoppingBag,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { calculateOrderPricing, ORDER_TRANSITIONS } from '@/lib/calculations';
import { generateGiftPreviewDataUrl } from '@/lib/artworks';
import { exportToCSV, exportToExcel } from '@/lib/exports';
import { PageHeader, EmptyState } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Drawer, Modal } from '@/components/ui/Modal';
import { addDaysISO, formatDate, formatINR, isOverdue, readFileAsDataURL } from '@/lib/utils';
import type { CustomOrder, OrderStatus } from '@/types';

const STATUS_OPTIONS: OrderStatus[] = [
  'Draft',
  'Confirmed',
  'Artwork Review',
  'Approved',
  'In Production',
  'Ready to Dispatch',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const orders = useStudioStore((s) => s.orders);
  const customers = useStudioStore((s) => s.customers);
  const templates = useStudioStore((s) => s.templates);
  const branches = useStudioStore((s) => s.branches);
  const artworks = useStudioStore((s) => s.artworks);
  const productionJobs = useStudioStore((s) => s.productionJobs);
  const invoices = useStudioStore((s) => s.invoices);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);

  const createOrder = useStudioStore((s) => s.createOrder);
  const transitionOrderStatus = useStudioStore((s) => s.transitionOrderStatus);
  const archiveOrder = useStudioStore((s) => s.archiveOrder);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canCreate = hasPermission(currentRole, 'orders', 'create');
  const canEdit = hasPermission(currentRole, 'orders', 'edit');
  const canArchive = hasPermission(currentRole, 'orders', 'archive');
  const canExport = hasPermission(currentRole, 'orders', 'export');

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? 'All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [detail, setDetail] = useState<CustomOrder | null>(null);
  const [formError, setFormError] = useState('');

  // Form state
  const activeTemplates = templates.filter((t) => !t.archived);
  const [branchId, setBranchId] = useState(
    activeBranchId === 'all' ? branches[0]?.id ?? 'br_chn' : activeBranchId
  );
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [templateId, setTemplateId] = useState(activeTemplates[0]?.id ?? '');
  const [finish, setFinish] = useState(activeTemplates[0]?.allowedOptions[0] ?? 'Standard');
  const [recipientText, setRecipientText] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [deadline, setDeadline] = useState(addDaysISO(4));
  const [advance, setAdvance] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [priority, setPriority] = useState<'Normal' | 'Rush' | 'Corporate Bulk'>('Normal');
  const [assignedTo, setAssignedTo] = useState('Divya Natarajan');
  const [notes, setNotes] = useState('');
  const [uploadedReference, setUploadedReference] = useState('');
  const [referenceFileName, setReferenceFileName] = useState('');
  const [sendToArtwork, setSendToArtwork] = useState(true);

  useEffect(() => {
    if (params.get('new') === '1' && canCreate) {
      setModalOpen(true);
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams, canCreate]);

  const selectedTemplate = templates.find((t) => t.id === templateId);

  useEffect(() => {
    if (selectedTemplate && !selectedTemplate.allowedOptions.includes(finish)) {
      setFinish(selectedTemplate.allowedOptions[0] ?? selectedTemplate.option);
    }
  }, [selectedTemplate, finish]);

  const livePricing = useMemo(() => {
    return calculateOrderPricing({
      quantity,
      unitPrice: selectedTemplate?.retailPrice ?? 0,
      discountAmount,
      taxRate: settings.defaultTaxRate,
    });
  }, [quantity, selectedTemplate, discountAmount, settings.defaultTaxRate]);

  const getCustomerName = (id: string) =>
    customers.find((c) => c.id === id)?.name ?? 'Unknown';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.archived) return false;
      if (activeBranchId !== 'all' && o.branchId !== activeBranchId) return false;
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && o.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${o.refId} ${getCustomerName(o.customerId)} ${o.templateNameSnapshot} ${o.recipientText} ${o.skuSnapshot}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, customers, activeBranchId, statusFilter, priorityFilter, search]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setFormError('Reference file must be under 1.5 MB for local demo storage.');
      return;
    }
    const url = await readFileAsDataURL(file);
    setUploadedReference(url);
    setReferenceFileName(file.name);
    setFormError('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) {
      setFormError('Select a product template.');
      return;
    }
    if (!recipientText.trim()) {
      setFormError('Recipient personalisation text is required.');
      return;
    }
    if (recipientText.length > selectedTemplate.maxChars) {
      setFormError(`Maximum ${selectedTemplate.maxChars} characters allowed for this template.`);
      return;
    }
    const res = createOrder({
      branchId,
      customerId,
      templateId,
      recipientText,
      uploadedReference: uploadedReference || selectedTemplate.image,
      referenceFileName: referenceFileName || `${selectedTemplate.sku}_proof.svg`,
      finish,
      quantity,
      deadline,
      advance,
      discountAmount,
      priority,
      assignedTo,
      notes,
      sendToArtwork,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Could not create order.');
      return;
    }
    pushToast({
      title: `Order ${res.data?.refId} created`,
      description: sendToArtwork
        ? 'Quote snapshot saved, stock reserved & artwork proof queued.'
        : 'Quote snapshot saved and order confirmed.',
      variant: 'success',
    });
    setModalOpen(false);
    setRecipientText('');
    setNotes('');
    setUploadedReference('');
    setReferenceFileName('');
    setAdvance(0);
    setDiscountAmount(0);
    setQuantity(1);
    setFormError('');
  };

  const doExport = (kind: 'csv' | 'xlsx') => {
    const headers = [
      'Ref ID',
      'Customer',
      'Template',
      'Recipient Text',
      'Finish',
      'Qty',
      'Deadline',
      'Advance (INR)',
      'Total (INR)',
      'Status',
    ];
    const rows = filtered.map((o) => [
      o.refId,
      getCustomerName(o.customerId),
      o.templateNameSnapshot,
      o.recipientText,
      o.finish,
      o.quantity,
      formatDate(o.deadline, settings.dateFormat),
      o.advance,
      o.totalAmount,
      o.status,
    ]);
    if (kind === 'csv') exportToCSV('leo-giftstudio-orders', headers, rows);
    else exportToExcel('leo-giftstudio-orders', 'Orders', headers, rows);
    pushToast({ title: `Exported ${filtered.length} order(s)`, variant: 'success' });
  };

  return (
    <div>
      <PageHeader
        title="Custom Order Builder"
        description="Validate character & option limits, capture quote snapshots, reserve blank stock, and track deposits."
        actions={
          <>
            {canExport && (
              <>
                <button type="button" onClick={() => doExport('csv')} className="btn-secondary">
                  <Download className="h-4 w-4" />
                  CSV
                </button>
                <button type="button" onClick={() => doExport('xlsx')} className="btn-secondary">
                  <Download className="h-4 w-4" />
                  Excel
                </button>
              </>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setModalOpen(true);
                }}
                className="btn-coral"
              >
                <Plus className="h-4 w-4" />
                New Custom Order
              </button>
            )}
          </>
        }
      />

      {/* Filters */}
      <div className="studio-card p-3.5 mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="h-4 w-4 text-burgundy-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, text…"
            className="studio-input pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="studio-input w-auto"
        >
          <option value="All">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="studio-input w-auto"
        >
          <option value="All">All Priorities</option>
          <option value="Normal">Normal</option>
          <option value="Rush">Rush</option>
          <option value="Corporate Bulk">Corporate Bulk</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No custom orders found"
          description="Adjust your filters or build a new personalised gift order."
          action={
            canCreate ? (
              <button type="button" onClick={() => setModalOpen(true)} className="btn-coral">
                <Plus className="h-4 w-4" />
                Build Order
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200 whitespace-nowrap">
                  <th className="px-3 py-2.5">Ref ID</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Template</th>
                  <th className="px-3 py-2.5">Recipient Text</th>
                  <th className="px-3 py-2.5">Reference</th>
                  <th className="px-3 py-2.5">Finish</th>
                  <th className="px-3 py-2.5 text-center">Qty</th>
                  <th className="px-3 py-2.5">Deadline</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Total / Advance</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filtered.map((o) => {
                  const overdue = isOverdue(o.deadline, o.status);
                  return (
                    <tr key={o.id} className="hover:bg-cream-50/70 dark:hover:bg-[#2b151e]/60">
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-burgundy-900 dark:text-cream-100">
                          {o.refId}
                        </div>
                        <StatusBadge status={o.priority} className="mt-0.5 text-[10px]" />
                      </td>
                      <td className="px-3 py-2.5 text-xs font-medium min-w-[140px]">
                        {getCustomerName(o.customerId)}
                      </td>
                      <td className="px-3 py-2.5 text-xs min-w-[180px]">
                        <div className="font-medium leading-snug">{o.templateNameSnapshot}</div>
                        <div className="text-[11px] font-mono opacity-70 whitespace-nowrap">{o.skuSnapshot}</div>
                      </td>
                      <td className="px-3 py-2.5 text-xs max-w-[180px] truncate" title={o.recipientText}>
                        {o.recipientText}
                      </td>
                      <td className="px-3 py-2.5 text-[11px] truncate max-w-[120px]">
                        {o.referenceFileName}
                      </td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">{o.finish}</td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-center">{o.quantity}</td>
                      <td className={`px-3 py-2.5 text-xs whitespace-nowrap ${overdue ? 'text-red-600 font-bold' : ''}`}>
                        {formatDate(o.deadline, settings.dateFormat)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="text-xs font-semibold">{formatINR(o.totalAmount)}</div>
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-300">
                          Adv: {formatINR(o.advance)}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetail(o)}
                          className="btn-ghost p-1.5"
                          title="Inspect order"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canArchive && (
                          <button
                            type="button"
                            onClick={() => {
                              archiveOrder(o.id, true);
                              pushToast({ title: `Archived ${o.refId}`, variant: 'info' });
                            }}
                            className="btn-ghost p-1.5"
                            title="Archive order"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Custom Order Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Custom Gift Order"
        subtitle="Real-time pricing snapshot, character limit check, stock reservation & deposit tracking."
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="order-form" className="btn-coral">
              Create Order ({formatINR(livePricing.totalAmount)})
            </button>
          </>
        }
      >
        <form id="order-form" onSubmit={handleCreate} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-3.5">
            {formError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="studio-label">Customer *</label>
                <select
                  className="studio-input"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                >
                  {customers.filter((c) => !c.archived).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="studio-label">Studio Branch</label>
                <select
                  className="studio-input"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="studio-label">Product Template *</label>
                <select
                  className="studio-input"
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                >
                  {activeTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} — {formatINR(t.retailPrice)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="studio-label">Finish / Option</label>
                <select
                  className="studio-input"
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                >
                  {(selectedTemplate?.allowedOptions ?? ['Standard']).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="studio-label">Recipient Personalisation Text *</label>
                <span
                  className={`text-[11px] font-mono ${
                    recipientText.length > (selectedTemplate?.maxChars ?? 60)
                      ? 'text-red-600 font-bold'
                      : 'text-burgundy-500'
                  }`}
                >
                  {recipientText.length} / {selectedTemplate?.maxChars ?? 60} chars
                </span>
              </div>
              <textarea
                rows={2}
                className="studio-input"
                value={recipientText}
                onChange={(e) => setRecipientText(e.target.value)}
                placeholder="e.g., Happy Anniversary Karthik & Kavitha · 2026"
                required
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="studio-label">Quantity</label>
                <input
                  type="number"
                  min={1}
                  className="studio-input"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                />
              </div>
              <div>
                <label className="studio-label">Deadline</label>
                <input
                  type="date"
                  className="studio-input"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="studio-label">Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  className="studio-input"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <div>
                <label className="studio-label">Deposit / Advance (₹)</label>
                <input
                  type="number"
                  min={0}
                  className="studio-input"
                  value={advance}
                  onChange={(e) => setAdvance(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="studio-label">Priority</label>
                <select
                  className="studio-input"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Normal' | 'Rush' | 'Corporate Bulk')}
                >
                  <option value="Normal">Normal</option>
                  <option value="Rush">Rush</option>
                  <option value="Corporate Bulk">Corporate Bulk</option>
                </select>
              </div>
              <div>
                <label className="studio-label">Assigned To</label>
                <input
                  className="studio-input"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="studio-label">Local Reference Upload (image/SVG)</label>
              <label className="flex items-center gap-2 studio-input cursor-pointer">
                <Upload className="h-4 w-4 text-coral-500 shrink-0" />
                <span className="truncate text-xs">
                  {referenceFileName || 'Choose local reference file (optional)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="studio-label">Order Notes</label>
              <input
                className="studio-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gift wrap preference, ribbon colour, special instruction…"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={sendToArtwork}
                onChange={(e) => setSendToArtwork(e.target.checked)}
                className="rounded border-cream-300 text-coral-500"
              />
              Auto-create Artwork Proof v1 and send directly to Artwork Approvals
            </label>
          </div>

          {/* Live preview & Quote snapshot */}
          <div className="space-y-4">
            <div className="rounded-xl border border-cream-200 dark:border-[#44222f] overflow-hidden bg-cream-50 dark:bg-[#2b151e]">
              <img
                src={generateGiftPreviewDataUrl(
                  uploadedReference || selectedTemplate?.image || 'mug',
                  recipientText || selectedTemplate?.name || 'Gift Preview',
                  finish,
                  selectedTemplate?.sku || 'PREVIEW'
                )}
                alt="Live gift proof preview"
                className="w-full h-44 object-cover"
              />
              <div className="px-3 py-2 text-[11px] text-burgundy-700 dark:text-cream-300 text-center">
                Live personalisation preview · Local studio render
              </div>
            </div>

            <div className="rounded-xl border border-cream-200 dark:border-[#44222f] p-4 bg-cream-50/70 dark:bg-[#1b0d12] space-y-2 text-xs">
              <div className="font-display font-semibold text-sm text-burgundy-950 dark:text-cream-50 mb-1">
                Quote Snapshot (INR)
              </div>
              <div className="flex justify-between">
                <span>Subtotal ({quantity} × {formatINR(selectedTemplate?.retailPrice ?? 0)})</span>
                <span className="font-medium">{formatINR(livePricing.subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                <span>Discount</span>
                <span>− {formatINR(Math.min(livePricing.subtotal, discountAmount))}</span>
              </div>
              <div className="flex justify-between">
                <span>Demo Tax ({settings.defaultTaxRate}%)</span>
                <span>{formatINR(livePricing.taxAmount)}</span>
              </div>
              <div className="border-t border-cream-300 dark:border-[#4e2a38] pt-2 flex justify-between font-bold text-sm text-burgundy-950 dark:text-cream-50">
                <span>Total Payable</span>
                <span>{formatINR(livePricing.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-coral-600 dark:text-coral-300 font-semibold">
                <span>Balance After Deposit</span>
                <span>{formatINR(Math.max(0, livePricing.totalAmount - advance))}</span>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Order Detail Drawer */}
      <Drawer
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.refId} — ${getCustomerName(detail.customerId)}` : ''}
        subtitle={detail ? `${detail.templateNameSnapshot} · ${detail.quantity} pcs` : ''}
      >
        {detail && (
          <div className="space-y-4">
            <img
              src={generateGiftPreviewDataUrl(
                detail.uploadedReference,
                detail.recipientText,
                detail.finish,
                detail.skuSnapshot
              )}
              alt={detail.recipientText}
              className="w-full h-44 object-cover rounded-xl border border-cream-200 dark:border-[#44222f]"
            />
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.priority} />
              <span className="text-xs text-burgundy-600 dark:text-cream-300">
                Due {formatDate(detail.deadline, settings.dateFormat)}
              </span>
            </div>

            {canEdit && ORDER_TRANSITIONS[detail.status].length > 0 && (
              <div className="p-3 rounded-xl bg-cream-50 dark:bg-[#2b151e] border border-cream-200 dark:border-[#44222f]">
                <div className="studio-label">Transition Order Stage</div>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {ORDER_TRANSITIONS[detail.status].map((next) => (
                    <button
                      key={next}
                      type="button"
                      onClick={() => {
                        const res = transitionOrderStatus(detail.id, next);
                        if (res.ok) {
                          pushToast({
                            title: `${detail.refId} → ${next}`,
                            variant: 'success',
                          });
                          setDetail({ ...detail, status: next });
                        } else {
                          pushToast({ title: res.error ?? 'Blocked', variant: 'error' });
                        }
                      }}
                      className={next === 'Cancelled' ? 'btn-secondary text-red-600 text-xs py-1' : 'btn-primary text-xs py-1'}
                    >
                      Move to {next}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Finish</div>
                <div className="font-semibold mt-0.5">{detail.finish}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Assigned</div>
                <div className="font-semibold mt-0.5">{detail.assignedTo}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Total (Snapshot)</div>
                <div className="font-semibold mt-0.5">{formatINR(detail.totalAmount)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Deposit Paid</div>
                <div className="font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {formatINR(detail.advance)}
                </div>
              </div>
            </div>

            <div className="text-xs">
              <div className="studio-label">Linked Records</div>
              <div className="space-y-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/artworks?search=${encodeURIComponent(detail.refId)}`)}
                  className="w-full text-left px-3 py-2 rounded-lg border border-cream-200 dark:border-[#44222f] hover:bg-cream-50 dark:hover:bg-[#2b151e] flex justify-between"
                >
                  <span>Artwork Revisions</span>
                  <span className="font-semibold text-coral-600">
                    {artworks.filter((a) => a.orderId === detail.id).length} →
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/production')}
                  className="w-full text-left px-3 py-2 rounded-lg border border-cream-200 dark:border-[#44222f] hover:bg-cream-50 dark:hover:bg-[#2b151e] flex justify-between"
                >
                  <span>Production Jobs</span>
                  <span className="font-semibold text-coral-600">
                    {productionJobs.filter((j) => j.orderId === detail.id).length} →
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/delivery')}
                  className="w-full text-left px-3 py-2 rounded-lg border border-cream-200 dark:border-[#44222f] hover:bg-cream-50 dark:hover:bg-[#2b151e] flex justify-between"
                >
                  <span>Linked Invoices</span>
                  <span className="font-semibold text-coral-600">
                    {invoices.filter((i) => i.orderId === detail.id).length} →
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
