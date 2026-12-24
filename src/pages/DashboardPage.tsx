import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  IndianRupee,
  Palette,
  Plus,
  Printer,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudioStore } from '@/store/useStudioStore';
import { computeRevenueSummary, PRODUCTION_STAGES } from '@/lib/calculations';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatDateTime, formatINR, isDueSoon, isOverdue } from '@/lib/utils';

const STAGE_COLORS = ['#94a3b8', '#ee5d3c', '#f59e0b', '#8e1f3d', '#0d9488', '#059669'];

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const branches = useStudioStore((s) => s.branches);
  const orders = useStudioStore((s) => s.orders);
  const artworks = useStudioStore((s) => s.artworks);
  const productionJobs = useStudioStore((s) => s.productionJobs);
  const deliveries = useStudioStore((s) => s.deliveries);
  const invoices = useStudioStore((s) => s.invoices);
  const payments = useStudioStore((s) => s.payments);
  const stockItems = useStudioStore((s) => s.stockItems);
  const customers = useStudioStore((s) => s.customers);
  const activities = useStudioStore((s) => s.activities);
  const settings = useStudioStore((s) => s.settings);

  const inBranch = <T extends { branchId?: string }>(list: T[]) =>
    activeBranchId === 'all' ? list : list.filter((item) => item.branchId === activeBranchId);

  const branchOrders = useMemo(
    () => inBranch(orders).filter((o) => !o.archived),
    [orders, activeBranchId]
  );
  const branchOrderIds = useMemo(() => new Set(branchOrders.map((o) => o.id)), [branchOrders]);
  const branchArtworks = useMemo(
    () => artworks.filter((a) => !a.archived && branchOrderIds.has(a.orderId)),
    [artworks, branchOrderIds]
  );
  const branchJobs = useMemo(
    () => inBranch(productionJobs).filter((j) => !j.archived),
    [productionJobs, activeBranchId]
  );
  const branchDeliveries = useMemo(
    () => inBranch(deliveries).filter((d) => !d.archived),
    [deliveries, activeBranchId]
  );
  const branchInvoices = useMemo(() => inBranch(invoices), [invoices, activeBranchId]);
  const branchPayments = useMemo(() => {
    const invIds = new Set(branchInvoices.map((i) => i.id));
    return payments.filter((p) => invIds.has(p.invoiceId));
  }, [payments, branchInvoices]);
  const branchStock = useMemo(
    () => inBranch(stockItems).filter((s) => !s.archived),
    [stockItems, activeBranchId]
  );

  // Core KPIs
  const pendingArtworks = branchArtworks.filter((a) =>
    ['Pending Review', 'Changes Requested'].includes(a.approvalStatus)
  );
  const ordersDueSoon = branchOrders.filter(
    (o) =>
      !['Delivered', 'Dispatched', 'Cancelled'].includes(o.status) &&
      (isDueSoon(o.deadline, 4) || isOverdue(o.deadline, o.status))
  );
  const overdueOrders = branchOrders.filter((o) => isOverdue(o.deadline, o.status));
  const bottlenecks = branchJobs.filter(
    (j) =>
      (j.stage === 'QC' || j.stage === 'Printing' || j.reprintCount > 0) &&
      j.stage !== 'Completed' &&
      j.stage !== 'Packed'
  );
  const dispatchReady = branchDeliveries.filter((d) =>
    ['Packing', 'Label Ready', 'In Transit'].includes(d.dispatchStatus)
  );
  const revenue = computeRevenueSummary(branchInvoices, branchPayments);
  const lowStockCount = branchStock.filter((s) =>
    ['Low Stock', 'Out of Stock'].includes(s.status)
  ).length;

  const productionStageData = PRODUCTION_STAGES.map((stage, idx) => ({
    stage,
    count: branchJobs.filter((j) => j.stage === stage).length,
    fill: STAGE_COLORS[idx],
  }));

  const orderStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    branchOrders.forEach((o) => counts.set(o.status, (counts.get(o.status) ?? 0) + 1));
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [branchOrders]);

  const activeBranchName =
    activeBranchId === 'all'
      ? 'All Branches'
      : branches.find((b) => b.id === activeBranchId)?.name ?? 'Branch';

  const getCustomerName = (id: string) =>
    customers.find((c) => c.id === id)?.name ?? 'Customer';

  const kpis = [
    {
      label: 'Artwork Awaiting Approval',
      value: pendingArtworks.length,
      sub: `${pendingArtworks.filter((a) => a.approvalStatus === 'Changes Requested').length} need revisions`,
      icon: Palette,
      accent: 'text-coral-600 bg-coral-50 dark:bg-coral-950/60 dark:text-coral-300',
      to: '/artworks?status=Pending%20Review',
    },
    {
      label: 'Orders Due (Next 4d)',
      value: ordersDueSoon.length,
      sub: overdueOrders.length > 0 ? `${overdueOrders.length} overdue` : 'All on schedule',
      icon: Clock,
      accent:
        overdueOrders.length > 0
          ? 'text-red-600 bg-red-50 dark:bg-red-950/60 dark:text-red-300'
          : 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300',
      to: '/orders',
    },
    {
      label: 'Production Bottlenecks',
      value: bottlenecks.length,
      sub: `${branchJobs.filter((j) => j.reprintCount > 0).length} with reprints`,
      icon: Printer,
      accent: 'text-burgundy-700 bg-burgundy-50 dark:bg-burgundy-950/70 dark:text-burgundy-200',
      to: '/production',
    },
    {
      label: 'Dispatch Pipeline',
      value: dispatchReady.length,
      sub: `${branchDeliveries.filter((d) => d.dispatchStatus === 'Label Ready').length} label ready`,
      icon: Truck,
      accent: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300',
      to: '/delivery',
    },
    {
      label: 'Billed Revenue (Demo)',
      value: formatINR(revenue.billed),
      sub: `${formatINR(revenue.collected)} collected · ${formatINR(revenue.outstanding)} due`,
      icon: IndianRupee,
      accent: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300',
      to: '/reports',
    },
  ];

  const piePalette = ['#6e1b33', '#ee5d3c', '#f59e0b', '#0d9488', '#8e1f3d', '#b98b5b', '#d94c6c', '#64748b'];

  return (
    <div>
      <PageHeader
        title="Studio Overview"
        description={`Live operations snapshot for ${activeBranchName} — all metrics computed from local studio records.`}
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-cream-200/80 dark:bg-[#2b151e] px-2.5 py-0.5 text-[11px] font-semibold text-burgundy-800 dark:text-cream-200">
            <Sparkles className="h-3 w-3 text-coral-500" />
            Demo Data Active
          </span>
        }
        actions={
          <>
            <Link to="/orders?new=1" className="btn-coral">
              <Plus className="h-4 w-4" />
              New Custom Order
            </Link>
            <Link to="/production" className="btn-secondary">
              <Printer className="h-4 w-4" />
              Production Board
            </Link>
          </>
        }
      />

      {/* Alert strip for low stock / overdue */}
      {(overdueOrders.length > 0 || lowStockCount > 0) && (
        <div className="mb-5 rounded-xl border border-coral-200 dark:border-coral-800/70 bg-coral-50/70 dark:bg-coral-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-burgundy-900 dark:text-cream-100">
            <AlertTriangle className="h-4 w-4 text-coral-600 shrink-0" />
            <span>
              <strong>Attention needed:</strong>{' '}
              {overdueOrders.length > 0 && `${overdueOrders.length} overdue order(s)`}
              {overdueOrders.length > 0 && lowStockCount > 0 && ' and '}
              {lowStockCount > 0 && `${lowStockCount} low/out-of-stock blank material(s)`}.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {lowStockCount > 0 && (
              <Link to="/stock?status=Low%20Stock" className="text-xs font-semibold text-coral-700 dark:text-coral-300 hover:underline">
                Review Stock →
              </Link>
            )}
            {overdueOrders.length > 0 && (
              <Link to="/orders" className="text-xs font-semibold text-burgundy-800 dark:text-cream-200 hover:underline">
                View Orders →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5 mb-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.to)}
              className="studio-card p-4 text-left hover:border-coral-300 dark:hover:border-coral-700 hover:shadow-card transition-all group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-burgundy-700/80 dark:text-cream-300/75">
                  {kpi.label}
                </span>
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-burgundy-950 dark:text-cream-50 mt-2">
                {kpi.value}
              </div>
              <div className="flex items-center justify-between gap-1 mt-1.5">
                <span className="text-[11px] text-burgundy-600/80 dark:text-cream-300/70 truncate">
                  {kpi.sub}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-coral-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <div className="studio-card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display font-semibold text-base text-burgundy-950 dark:text-cream-50">
                Production Queue by Stage
              </h2>
              <p className="text-xs text-burgundy-700/75 dark:text-cream-300/70">
                Live job count across workstations
              </p>
            </div>
            <Link to="/production" className="text-xs font-semibold text-coral-600 hover:underline">
              Open Kanban →
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productionStageData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ecdbc3" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#6e1b33' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6e1b33' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    borderColor: '#ecdbc3',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {productionStageData.map((entry) => (
                    <Cell key={entry.stage} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-card p-4">
          <div className="mb-3">
            <h2 className="font-display font-semibold text-base text-burgundy-950 dark:text-cream-50">
              Orders by Workflow Status
            </h2>
            <p className="text-xs text-burgundy-700/75 dark:text-cream-300/70">
              {branchOrders.length} active & completed orders
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {orderStatusData.map((entry, idx) => (
                    <Cell key={entry.name} fill={piePalette[idx % piePalette.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming deadlines & recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="studio-card p-4 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold text-base text-burgundy-950 dark:text-cream-50">
              Due Soon & Priority Orders
            </h2>
            <Link to="/orders" className="text-xs font-semibold text-coral-600 hover:underline">
              All Orders →
            </Link>
          </div>
          {ordersDueSoon.length === 0 ? (
            <p className="text-sm text-burgundy-700/70 dark:text-cream-300/70 py-6 text-center">
              No orders due in the next 4 days for this branch.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-burgundy-600 dark:text-cream-300 border-b border-cream-200 dark:border-[#44222f]">
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 pr-3">Deadline</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                  {ordersDueSoon.slice(0, 6).map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/orders?search=${encodeURIComponent(o.refId)}`)}
                      className="hover:bg-cream-50 dark:hover:bg-[#2b151e] cursor-pointer"
                    >
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-burgundy-900 dark:text-cream-100">
                        {o.refId}
                      </td>
                      <td className="py-2.5 pr-3 text-xs">{getCustomerName(o.customerId)}</td>
                      <td className="py-2.5 pr-3 text-xs truncate max-w-[180px]">
                        {o.quantity}× {o.templateNameSnapshot}
                      </td>
                      <td className="py-2.5 pr-3 text-xs">
                        <span
                          className={
                            isOverdue(o.deadline, o.status)
                              ? 'text-red-600 font-semibold'
                              : ''
                          }
                        >
                          {formatDate(o.deadline, settings.dateFormat)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-2.5 text-right text-xs font-semibold">
                        {formatINR(o.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="studio-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold text-base text-burgundy-950 dark:text-cream-50">
              Recent Activity
            </h2>
            <ShoppingBag className="h-4 w-4 text-coral-500" />
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {activities.slice(0, 8).map((a) => (
              <div
                key={a.id}
                className="border-l-2 border-coral-400 pl-3 py-0.5 text-xs"
              >
                <div className="font-semibold text-burgundy-950 dark:text-cream-50">
                  {a.action}{' '}
                  <span className="font-mono text-[11px] text-coral-600 dark:text-coral-300">
                    {a.entityRef}
                  </span>
                </div>
                <p className="text-burgundy-700/80 dark:text-cream-300/75 mt-0.5">
                  {a.summary}
                </p>
                <div className="text-[10px] text-burgundy-500/70 dark:text-cream-400/60 mt-0.5">
                  {a.actor} · {formatDateTime(a.timestamp)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
