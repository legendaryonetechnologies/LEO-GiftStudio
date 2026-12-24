import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudioStore } from '@/store/useStudioStore';
import { computeRevenueSummary, computeTotalStockValue, PRODUCTION_STAGES } from '@/lib/calculations';
import { exportToCSV, exportToExcel, exportToPDF } from '@/lib/exports';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatDate, formatINR, isOverdue } from '@/lib/utils';

type ReportTab = 'revenue' | 'artwork' | 'bottlenecks' | 'dispatch' | 'stock';

export function ReportsPage() {
  const orders = useStudioStore((s) => s.orders);
  const artworks = useStudioStore((s) => s.artworks);
  const productionJobs = useStudioStore((s) => s.productionJobs);
  const deliveries = useStudioStore((s) => s.deliveries);
  const invoices = useStudioStore((s) => s.invoices);
  const payments = useStudioStore((s) => s.payments);
  const stockItems = useStudioStore((s) => s.stockItems);
  const customers = useStudioStore((s) => s.customers);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const settings = useStudioStore((s) => s.settings);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [tab, setTab] = useState<ReportTab>('revenue');

  const inBranch = <T extends { branchId?: string }>(list: T[]) =>
    activeBranchId === 'all' ? list : list.filter((item) => item.branchId === activeBranchId);

  const bOrders = useMemo(() => inBranch(orders).filter((o) => !o.archived), [orders, activeBranchId]);
  const bOrderIds = useMemo(() => new Set(bOrders.map((o) => o.id)), [bOrders]);
  const bArtworks = useMemo(
    () => artworks.filter((a) => !a.archived && bOrderIds.has(a.orderId)),
    [artworks, bOrderIds]
  );
  const bJobs = useMemo(
    () => inBranch(productionJobs).filter((j) => !j.archived),
    [productionJobs, activeBranchId]
  );
  const bDeliveries = useMemo(
    () => inBranch(deliveries).filter((d) => !d.archived),
    [deliveries, activeBranchId]
  );
  const bInvoices = useMemo(() => inBranch(invoices), [invoices, activeBranchId]);
  const bPayments = useMemo(() => {
    const ids = new Set(bInvoices.map((i) => i.id));
    return payments.filter((p) => ids.has(p.invoiceId));
  }, [payments, bInvoices]);
  const bStock = useMemo(() => inBranch(stockItems), [stockItems, activeBranchId]);

  const revenue = computeRevenueSummary(bInvoices, bPayments);
  const stockValue = computeTotalStockValue(bStock);
  const pendingArt = bArtworks.filter((a) =>
    ['Pending Review', 'Changes Requested'].includes(a.approvalStatus)
  );
  const overdueOrders = bOrders.filter((o) => isOverdue(o.deadline, o.status));

  const getCustomerName = (id: string) =>
    customers.find((c) => c.id === id)?.name ?? 'Customer';

  const currentExportData = useMemo(() => {
    if (tab === 'revenue') {
      return {
        title: 'Revenue & Billing Summary (Demo)',
        headers: ['Invoice', 'Order', 'Customer', 'Status', 'Subtotal', 'Tax', 'Total', 'Paid', 'Balance'],
        rows: bInvoices.map((i) => [
          i.refId,
          bOrders.find((o) => o.id === i.orderId)?.refId ?? '—',
          getCustomerName(i.customerId),
          i.status,
          i.subtotal,
          i.taxAmount,
          i.totalAmount,
          i.paidAmount,
          i.balanceAmount,
        ]),
      };
    }
    if (tab === 'artwork') {
      return {
        title: 'Artwork Awaiting Approval Report',
        headers: ['Proof Ref', 'Order', 'Revision', 'Status', 'Date', 'Comments'],
        rows: pendingArt.map((a) => [
          a.refId,
          bOrders.find((o) => o.id === a.orderId)?.refId ?? '—',
          a.revision,
          a.approvalStatus,
          formatDate(a.date, settings.dateFormat),
          a.comments,
        ]),
      };
    }
    if (tab === 'bottlenecks') {
      return {
        title: 'Production Queue & Rework Report',
        headers: ['Job Ref', 'Order', 'Workstation', 'Operator', 'Qty', 'Stage', 'Reprint Reason', 'Reprints'],
        rows: bJobs.map((j) => [
          j.refId,
          bOrders.find((o) => o.id === j.orderId)?.refId ?? '—',
          j.workstation,
          j.operator,
          j.quantity,
          j.stage,
          j.reprintReason,
          j.reprintCount,
        ]),
      };
    }
    if (tab === 'dispatch') {
      return {
        title: 'Dispatch Pipeline & Delivery Report',
        headers: ['Ref', 'Order', 'Mode', 'Tracking Label', 'Address', 'Status'],
        rows: bDeliveries.map((d) => [
          d.refId,
          bOrders.find((o) => o.id === d.orderId)?.refId ?? '—',
          d.deliveryMode,
          d.trackingLabel,
          d.shippingAddress,
          d.dispatchStatus,
        ]),
      };
    }
    return {
      title: 'Inventory Valuation & Stock Levels',
      headers: ['SKU', 'Material', 'Available', 'Reserved', 'Damaged', 'Sold', 'Unit Cost', 'Status'],
      rows: bStock.map((s) => [
        s.blankSku,
        s.material,
        s.availableQty,
        s.reservedQty,
        s.damagedQty,
        s.soldQty,
        s.cost,
        s.status,
      ]),
    };
  }, [tab, bInvoices, bOrders, pendingArt, bJobs, bDeliveries, bStock, customers, settings.dateFormat]);

  const stageChartData = PRODUCTION_STAGES.map((stage) => ({
    stage,
    jobs: bJobs.filter((j) => j.stage === stage).length,
    reprints: bJobs.filter((j) => j.stage === stage).reduce((s, j) => s + j.reprintCount, 0),
  }));

  const doExport = (kind: 'csv' | 'xlsx' | 'pdf') => {
    const { title, headers, rows } = currentExportData;
    const base = `leo-giftstudio-${tab}-report`;
    if (kind === 'csv') exportToCSV(base, headers, rows);
    else if (kind === 'xlsx') exportToExcel(base, tab, headers, rows);
    else exportToPDF(base, title, `Filtered rows: ${rows.length} · Currency: INR`, headers, rows);
    pushToast({ title: `Exported ${kind.toUpperCase()} report`, variant: 'success' });
  };

  return (
    <div>
      <PageHeader
        title="Report Center"
        description="Operational analytics computed directly from live local studio records — charts and exports share identical filtered data."
        actions={
          <>
            <button type="button" onClick={() => doExport('csv')} className="btn-secondary">
              <Download className="h-4 w-4" />
              CSV
            </button>
            <button type="button" onClick={() => doExport('xlsx')} className="btn-secondary">
              <FileSpreadsheet className="h-4 w-4" />
              Excel
            </button>
            <button type="button" onClick={() => doExport('pdf')} className="btn-secondary">
              <FileText className="h-4 w-4" />
              PDF
            </button>
            <button type="button" onClick={() => window.print()} className="btn-primary">
              <Printer className="h-4 w-4" />
              Print
            </button>
          </>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
        <div className="studio-card p-3.5">
          <div className="text-[10px] font-bold uppercase text-burgundy-500">Billed (Posted)</div>
          <div className="font-display text-xl font-bold mt-1">{formatINR(revenue.billed)}</div>
        </div>
        <div className="studio-card p-3.5">
          <div className="text-[10px] font-bold uppercase text-burgundy-500">Collected</div>
          <div className="font-display text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
            {formatINR(revenue.collected)}
          </div>
        </div>
        <div className="studio-card p-3.5">
          <div className="text-[10px] font-bold uppercase text-burgundy-500">Outstanding</div>
          <div className="font-display text-xl font-bold text-coral-600 dark:text-coral-300 mt-1">
            {formatINR(revenue.outstanding)}
          </div>
        </div>
        <div className="studio-card p-3.5">
          <div className="text-[10px] font-bold uppercase text-burgundy-500">Pending Art / Overdue</div>
          <div className="font-display text-xl font-bold mt-1">
            {pendingArt.length} / {overdueOrders.length}
          </div>
        </div>
        <div className="studio-card p-3.5">
          <div className="text-[10px] font-bold uppercase text-burgundy-500">Stock Value</div>
          <div className="font-display text-xl font-bold mt-1">{formatINR(stockValue)}</div>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 mb-4 no-print">
        {[
          { id: 'revenue', label: 'Revenue & Billing' },
          { id: 'artwork', label: 'Artwork Awaiting Approval' },
          { id: 'bottlenecks', label: 'Production Bottlenecks' },
          { id: 'dispatch', label: 'Dispatch Pipeline' },
          { id: 'stock', label: 'Inventory Valuation' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as ReportTab)}
            className={
              tab === t.id
                ? 'btn-coral text-xs py-1.5 px-3.5'
                : 'btn-secondary text-xs py-1.5 px-3.5'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bottlenecks' && (
        <div className="studio-card p-4 mb-5">
          <h3 className="font-display font-semibold text-sm mb-3">
            Jobs & Reprints by Production Stage
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecdbc3" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="jobs" name="Active Jobs" fill="#6e1b33" radius={[5, 5, 0, 0]} />
                <Bar dataKey="reprints" name="Reprints" fill="#ee5d3c" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="studio-card overflow-hidden">
        <div className="px-4 py-3 border-b border-cream-200 dark:border-[#44222f] bg-cream-50 dark:bg-[#2b151e] flex items-center justify-between">
          <h2 className="font-display font-semibold text-base">{currentExportData.title}</h2>
          <span className="text-xs text-burgundy-600 dark:text-cream-300">
            {currentExportData.rows.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-cream-50/50 dark:bg-[#1f0d14] border-b border-cream-200 dark:border-[#44222f]">
              <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                {currentExportData.headers.map((h) => (
                  <th key={h} className="px-4 py-2.5 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
              {currentExportData.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={currentExportData.headers.length}
                    className="px-4 py-8 text-center text-xs text-burgundy-600"
                  >
                    No records match the current branch and report filter.
                  </td>
                </tr>
              ) : (
                currentExportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-cream-50/60 dark:hover:bg-[#2b151e]/40">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-4 py-2.5 text-xs whitespace-nowrap">
                        {String(cell ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
