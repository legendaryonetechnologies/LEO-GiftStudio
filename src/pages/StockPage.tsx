import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownUp,
  CheckCircle2,
  Download,
  History,
  PackagePlus,
  Plus,
  Search,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { exportToCSV } from '@/lib/exports';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { formatDate, formatDateTime, formatINR } from '@/lib/utils';
import type { StockBucket, StockItem, StockMovementType } from '@/types';

export function StockPage() {
  const [params] = useSearchParams();
  const stockItems = useStudioStore((s) => s.stockItems);
  const stockMovements = useStudioStore((s) => s.stockMovements);
  const purchaseOrders = useStudioStore((s) => s.purchaseOrders);
  const suppliers = useStudioStore((s) => s.suppliers);
  const branches = useStudioStore((s) => s.branches);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);

  const adjustStock = useStudioStore((s) => s.adjustStock);
  const createPurchaseOrder = useStudioStore((s) => s.createPurchaseOrder);
  const receivePurchaseOrder = useStudioStore((s) => s.receivePurchaseOrder);
  const cancelPurchaseOrder = useStudioStore((s) => s.cancelPurchaseOrder);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canEdit = hasPermission(currentRole, 'stock', 'edit');

  const [tab, setTab] = useState<'inventory' | 'ledger' | 'pos'>('inventory');
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? 'All');

  // Adjustment Modal
  const [adjItem, setAdjItem] = useState<StockItem | null>(null);
  const [adjType, setAdjType] = useState<StockMovementType>('Adjustment');
  const [adjBucket, setAdjBucket] = useState<StockBucket>('available');
  const [adjDelta, setAdjDelta] = useState(10);
  const [adjReason, setAdjReason] = useState('');

  // PO Modal
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poStockId, setPoStockId] = useState(stockItems[0]?.id ?? '');
  const [poQty, setPoQty] = useState(25);
  const [poNotes, setPoNotes] = useState('');

  const getSupplierName = (id: string) =>
    suppliers.find((s) => s.id === id)?.name ?? 'Supplier';
  const getBranchCode = (id: string) =>
    branches.find((b) => b.id === id)?.code ?? id;
  const getStockLabel = (id: string) => {
    const st = stockItems.find((s) => s.id === id);
    return st ? `${st.blankSku} — ${st.material}` : id;
  };

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockItems.filter((st) => {
      if (activeBranchId !== 'all' && st.branchId !== activeBranchId) return false;
      if (statusFilter !== 'All' && st.status !== statusFilter) return false;
      if (q && !`${st.refId} ${st.blankSku} ${st.material} ${getSupplierName(st.supplierId)}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [stockItems, suppliers, activeBranchId, statusFilter, search]);

  const filteredMovements = useMemo(
    () =>
      stockMovements.filter(
        (m) => activeBranchId === 'all' || m.branchId === activeBranchId
      ),
    [stockMovements, activeBranchId]
  );

  const filteredPOs = useMemo(
    () =>
      purchaseOrders.filter(
        (p) => activeBranchId === 'all' || p.branchId === activeBranchId
      ),
    [purchaseOrders, activeBranchId]
  );

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjItem) return;
    const res = adjustStock({
      stockItemId: adjItem.id,
      type: adjType,
      bucket: adjBucket,
      qtyDelta: Number(adjDelta),
      reason: adjReason || `${adjType} via Stock Console`,
    });
    if (!res.ok) {
      pushToast({ title: 'Adjustment rejected', description: res.error, variant: 'error' });
      return;
    }
    pushToast({
      title: 'Ledger updated',
      description: `${adjItem.blankSku}: ${adjDelta > 0 ? '+' : ''}${adjDelta} (${adjBucket})`,
      variant: 'success',
    });
    setAdjItem(null);
    setAdjReason('');
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const st = stockItems.find((s) => s.id === poStockId);
    if (!st) return;
    const res = createPurchaseOrder({
      branchId: st.branchId,
      supplierId: st.supplierId,
      stockItemId: st.id,
      quantity: poQty,
      unitCost: st.cost,
      notes: poNotes,
    });
    if (!res.ok) {
      pushToast({ title: res.error ?? 'Failed', variant: 'error' });
      return;
    }
    pushToast({ title: `Raised ${res.data?.refId}`, variant: 'success' });
    setPoModalOpen(false);
    setPoNotes('');
  };

  const exportInventory = () => {
    exportToCSV(
      'leo-giftstudio-stock',
      ['Ref', 'Branch', 'Blank SKU', 'Material', 'Available', 'Reserved', 'Damaged', 'Sold', 'Reorder', 'Unit Cost', 'Status'],
      filteredStock.map((s) => [
        s.refId,
        getBranchCode(s.branchId),
        s.blankSku,
        s.material,
        s.availableQty,
        s.reservedQty,
        s.damagedQty,
        s.soldQty,
        s.reorderLevel,
        s.cost,
        s.status,
      ])
    );
    pushToast({ title: 'Stock CSV exported', variant: 'success' });
  };

  return (
    <div>
      <PageHeader
        title="Stock & Purchasing"
        description="Branch-aware blank inventory with Available / Reserved / Damaged / Sold buckets and append-only movement ledger."
        actions={
          <>
            <button type="button" onClick={exportInventory} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            {canEdit && (
              <button type="button" onClick={() => setPoModalOpen(true)} className="btn-coral">
                <Plus className="h-4 w-4" />
                Raise Purchase Order
              </button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4 border-b border-cream-200 dark:border-[#44222f]">
        {[
          { id: 'inventory', label: 'Blank Inventory', icon: PackagePlus },
          { id: 'ledger', label: `Movement Ledger (${filteredMovements.length})`, icon: History },
          { id: 'pos', label: `Purchase Orders (${filteredPOs.length})`, icon: ArrowDownUp },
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
                  : 'border-transparent text-burgundy-600/80 dark:text-cream-300/70 hover:text-burgundy-950'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'inventory' && (
        <>
          <div className="studio-card p-3.5 mb-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="h-4 w-4 text-burgundy-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search blank SKU, material, supplier…"
                className="studio-input pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="studio-input w-auto"
            >
              <option value="All">All Stock States</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>

          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                  <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                    <th className="px-4 py-3">Ref / Branch</th>
                    <th className="px-4 py-3">Blank SKU & Material</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3 text-right">Avail.</th>
                    <th className="px-4 py-3 text-right">Resv.</th>
                    <th className="px-4 py-3 text-right">Dmg.</th>
                    <th className="px-4 py-3 text-right">Sold</th>
                    <th className="px-4 py-3 text-right">Reorder</th>
                    <th className="px-4 py-3 text-right">Unit Cost</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                  {filteredStock.map((st) => (
                    <tr key={st.id} className="hover:bg-cream-50/70 dark:hover:bg-[#2b151e]/60">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold">{st.refId}</div>
                        <div className="text-[10px] text-burgundy-500">{getBranchCode(st.branchId)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-burgundy-900 dark:text-cream-100">
                          {st.blankSku}
                        </div>
                        <div className="text-[11px] text-burgundy-700/80 dark:text-cream-300/75">
                          {st.material}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{getSupplierName(st.supplierId)}</td>
                      <td className="px-4 py-3 text-xs font-bold text-right text-emerald-700 dark:text-emerald-300">
                        {st.availableQty}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-right text-amber-700 dark:text-amber-300">
                        {st.reservedQty}
                      </td>
                      <td className="px-4 py-3 text-xs text-right text-red-600">{st.damagedQty}</td>
                      <td className="px-4 py-3 text-xs text-right">{st.soldQty}</td>
                      <td className="px-4 py-3 text-xs text-right">{st.reorderLevel}</td>
                      <td className="px-4 py-3 text-xs text-right">{formatINR(st.cost)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={st.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setAdjItem(st);
                              setAdjDelta(10);
                              setAdjBucket('available');
                              setAdjType('Adjustment');
                            }}
                            className="btn-secondary text-xs py-1 px-2.5"
                          >
                            Adjust
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'ledger' && (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Bucket</th>
                  <th className="px-4 py-3 text-right">Delta</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{m.refId}</td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">{formatDateTime(m.timestamp)}</td>
                    <td className="px-4 py-2.5 text-xs">{getStockLabel(m.stockItemId)}</td>
                    <td className="px-4 py-2.5 text-xs font-medium">{m.type}</td>
                    <td className="px-4 py-2.5 text-xs capitalize">{m.bucket}</td>
                    <td
                      className={`px-4 py-2.5 text-xs font-bold text-right ${
                        m.qtyDelta > 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {m.qtyDelta > 0 ? `+${m.qtyDelta}` : m.qtyDelta}
                    </td>
                    <td className="px-4 py-2.5 text-xs max-w-[240px] truncate">{m.reason}</td>
                    <td className="px-4 py-2.5 text-xs">{m.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pos' && (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">PO Ref</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Total Cost</th>
                  <th className="px-4 py-3">Ordered</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredPOs.map((po) => (
                  <tr key={po.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{po.refId}</td>
                    <td className="px-4 py-3 text-xs">{getSupplierName(po.supplierId)}</td>
                    <td className="px-4 py-3 text-xs">{getStockLabel(po.stockItemId)}</td>
                    <td className="px-4 py-3 text-xs text-right font-semibold">{po.quantity}</td>
                    <td className="px-4 py-3 text-xs text-right font-semibold">{formatINR(po.totalCost)}</td>
                    <td className="px-4 py-3 text-xs">{formatDate(po.orderedDate, settings.dateFormat)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={po.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {canEdit && po.status === 'Ordered' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const res = receivePurchaseOrder(po.id);
                              if (res.ok) {
                                pushToast({
                                  title: `Received ${po.refId}`,
                                  description: `Added +${po.quantity} units to available stock.`,
                                  variant: 'success',
                                });
                              }
                            }}
                            className="btn-primary text-xs py-1 px-2.5 mr-1.5"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Receive
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              cancelPurchaseOrder(po.id);
                              pushToast({ title: `Cancelled ${po.refId}`, variant: 'info' });
                            }}
                            className="btn-secondary text-xs py-1 px-2"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjItem)}
        onClose={() => setAdjItem(null)}
        title={adjItem ? `Adjust Stock — ${adjItem.blankSku}` : ''}
        subtitle="Every adjustment is recorded in the append-only Inventory Movement Ledger."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setAdjItem(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="adj-form" className="btn-coral">
              Record Movement
            </button>
          </>
        }
      >
        <form id="adj-form" onSubmit={handleAdjust} className="space-y-3">
          <div>
            <label className="studio-label">Movement Type</label>
            <select
              className="studio-input"
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as StockMovementType)}
            >
              <option value="Adjustment">Adjustment</option>
              <option value="Damaged">Damaged</option>
              <option value="Purchase Receive">Purchase Receive</option>
              <option value="Return Restock">Return Restock</option>
            </select>
          </div>
          <div>
            <label className="studio-label">Stock Bucket</label>
            <select
              className="studio-input"
              value={adjBucket}
              onChange={(e) => setAdjBucket(e.target.value as StockBucket)}
            >
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="damaged">Damaged</option>
              <option value="sold">Sold</option>
            </select>
          </div>
          <div>
            <label className="studio-label">Quantity Delta (use negative to deduct)</label>
            <input
              type="number"
              className="studio-input"
              value={adjDelta}
              onChange={(e) => setAdjDelta(Number(e.target.value))}
              required
            />
          </div>
          <div>
            <label className="studio-label">Reason *</label>
            <input
              className="studio-input"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g., Physical cycle count reconciliation"
              required
            />
          </div>
        </form>
      </Modal>

      {/* New PO Modal */}
      <Modal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Raise Purchase Order"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setPoModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="po-form" className="btn-coral">
              Create PO
            </button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleCreatePO} className="space-y-3">
          <div>
            <label className="studio-label">Blank Stock Item *</label>
            <select
              className="studio-input"
              value={poStockId}
              onChange={(e) => setPoStockId(e.target.value)}
            >
              {stockItems.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.blankSku} — {st.material} ({formatINR(st.cost)}/unit)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">Order Quantity *</label>
            <input
              type="number"
              min={1}
              className="studio-input"
              value={poQty}
              onChange={(e) => setPoQty(Math.max(1, Number(e.target.value)))}
              required
            />
          </div>
          <div>
            <label className="studio-label">Notes</label>
            <textarea
              rows={2}
              className="studio-input"
              value={poNotes}
              onChange={(e) => setPoNotes(e.target.value)}
              placeholder="Urgent restock for upcoming orders…"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
