import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  KanbanSquare,
  List,
  Plus,
  RefreshCcw,
  Square,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { nextProductionStage, PRODUCTION_STAGES } from '@/lib/calculations';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Drawer, Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import type { ProductionJob, ProductionStage, ReprintReason, WorkstationType } from '@/types';

const WORKSTATIONS: WorkstationType[] = [
  'Sublimation Press',
  'Laser Engraver',
  'UV Flatbed',
  'Gift Assembly',
  'QC Bench',
  'Packing Station',
];

const REPRINT_REASONS: ReprintReason[] = [
  'Colour Mismatch',
  'Alignment Error',
  'Text Typo',
  'Blank Defect',
  'Damage in Finish',
];

export function ProductionPage() {
  const jobs = useStudioStore((s) => s.productionJobs);
  const orders = useStudioStore((s) => s.orders);
  const customers = useStudioStore((s) => s.customers);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);

  const createProductionJob = useStudioStore((s) => s.createProductionJob);
  const advanceProductionStage = useStudioStore((s) => s.advanceProductionStage);
  const toggleChecklistItem = useStudioStore((s) => s.toggleChecklistItem);
  const logReprint = useStudioStore((s) => s.logReprint);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canCreate = hasPermission(currentRole, 'production', 'create');
  const canEdit = hasPermission(currentRole, 'production', 'edit');

  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [reprintReason, setReprintReason] = useState<ReprintReason>('Colour Mismatch');
  const [reprintNote, setReprintNote] = useState('');

  // New job form
  const eligibleOrders = orders.filter(
    (o) => !o.archived && ['Approved', 'In Production'].includes(o.status)
  );
  const [orderId, setOrderId] = useState(eligibleOrders[0]?.id ?? '');
  const [workstation, setWorkstation] = useState<WorkstationType>('Sublimation Press');
  const [operator, setOperator] = useState('Muthuvel Rajendran');
  const [notes, setNotes] = useState('');

  const filteredJobs = useMemo(
    () =>
      jobs.filter(
        (j) => !j.archived && (activeBranchId === 'all' || j.branchId === activeBranchId)
      ),
    [jobs, activeBranchId]
  );

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? null;

  const getOrder = (id: string) => orders.find((o) => o.id === id);
  const getCustomerName = (ordId: string) => {
    const o = getOrder(ordId);
    return o ? customers.find((c) => c.id === o.customerId)?.name ?? 'Customer' : '—';
  };

  const handleAdvance = (job: ProductionJob, stage: ProductionStage) => {
    const res = advanceProductionStage(job.id, stage);
    if (!res.ok) {
      pushToast({ title: 'Cannot advance job', description: res.error, variant: 'error' });
      return;
    }
    pushToast({
      title: `${job.refId} → ${stage}`,
      description:
        (stage === 'Packed' || stage === 'Completed') && !job.materialDeducted
          ? 'Blank materials deducted once & dispatch label created.'
          : 'Production stage updated.',
      variant: 'success',
    });
  };

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createProductionJob({ orderId, workstation, operator, notes });
    if (!res.ok) {
      pushToast({ title: 'Blocked', description: res.error, variant: 'error' });
      return;
    }
    pushToast({ title: `Queued ${res.data?.refId}`, variant: 'success' });
    setModalOpen(false);
    setNotes('');
  };

  return (
    <div>
      <PageHeader
        title="Production Queue"
        description="Kanban workflow from Queued → Printing → Finishing → QC → Packed with reprint tracking and single-deduction material control."
        actions={
          <>
            <div className="inline-flex rounded-lg border border-cream-300 dark:border-[#4e2a38] p-0.5 bg-white dark:bg-[#1b0d12]">
              <button
                type="button"
                onClick={() => setView('kanban')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                  view === 'kanban'
                    ? 'bg-burgundy-800 text-white'
                    : 'text-burgundy-800 dark:text-cream-200'
                }`}
              >
                <KanbanSquare className="h-3.5 w-3.5" />
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setView('table')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                  view === 'table'
                    ? 'bg-burgundy-800 text-white'
                    : 'text-burgundy-800 dark:text-cream-200'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
            {canCreate && (
              <button type="button" onClick={() => setModalOpen(true)} className="btn-coral">
                <Plus className="h-4 w-4" />
                Queue Job
              </button>
            )}
          </>
        }
      />

      {view === 'kanban' ? (
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {PRODUCTION_STAGES.map((stage) => {
            const stageJobs = filteredJobs.filter((j) => j.stage === stage);
            return (
              <div
                key={stage}
                className="w-72 shrink-0 rounded-xl bg-cream-100/80 dark:bg-[#1f0d14] border border-cream-200 dark:border-[#3e1e2a] p-3 flex flex-col"
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold text-sm text-burgundy-950 dark:text-cream-50">
                      {stage}
                    </span>
                    <span className="h-5 min-w-[20px] rounded-full bg-white dark:bg-[#2b151e] border border-cream-300 dark:border-[#4e2a38] text-[11px] font-bold flex items-center justify-center px-1.5">
                      {stageJobs.length}
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5 flex-1">
                  {stageJobs.map((job) => {
                    const ord = getOrder(job.orderId);
                    const doneCount = job.checklist.filter((c) => c.done).length;
                    const nextStage = nextProductionStage(job.stage);
                    return (
                      <div
                        key={job.id}
                        className="studio-card p-3 space-y-2 hover:border-coral-300 dark:hover:border-coral-700 transition-colors cursor-pointer"
                        onClick={() => setSelectedJobId(job.id)}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-burgundy-900 dark:text-cream-100">
                            {job.refId}
                          </span>
                          <span className="text-coral-600 dark:text-coral-300">{ord?.refId}</span>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-burgundy-950 dark:text-cream-50 line-clamp-1">
                            {ord?.templateNameSnapshot ?? 'Custom Gift'}
                          </div>
                          <div className="text-[11px] text-burgundy-700/75 dark:text-cream-300/75">
                            {getCustomerName(job.orderId)} · {job.quantity} pcs
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-burgundy-600 dark:text-cream-300">
                          <span className="rounded bg-cream-100 dark:bg-[#2b151e] px-1.5 py-0.5 font-medium">
                            {job.workstation}
                          </span>
                          <span>
                            QC {doneCount}/{job.checklist.length}
                          </span>
                        </div>
                        {job.reprintCount > 0 && (
                          <div className="text-[10px] font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded inline-flex items-center gap-1">
                            <RefreshCcw className="h-2.5 w-2.5" />
                            Reprint ×{job.reprintCount} ({job.reprintReason})
                          </div>
                        )}
                        {job.materialDeducted && (
                          <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            ✓ Stock deducted
                          </div>
                        )}
                        {canEdit && nextStage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdvance(job, nextStage);
                            }}
                            className="w-full btn-secondary text-[11px] py-1 mt-1"
                          >
                            Move to {nextStage}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {stageJobs.length === 0 && (
                    <div className="rounded-lg border border-dashed border-cream-300 dark:border-[#4e2a38] p-4 text-center text-[11px] text-burgundy-500/70">
                      No jobs in {stage}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Ref ID</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Workstation</th>
                  <th className="px-4 py-3">Operator</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Checklist</th>
                  <th className="px-4 py-3">Reprint</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredJobs.map((j) => (
                  <tr
                    key={j.id}
                    onClick={() => setSelectedJobId(j.id)}
                    className="hover:bg-cream-50 dark:hover:bg-[#2b151e] cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{j.refId}</td>
                    <td className="px-4 py-3 text-xs">{getOrder(j.orderId)?.refId ?? '—'}</td>
                    <td className="px-4 py-3 text-xs">{j.workstation}</td>
                    <td className="px-4 py-3 text-xs">{j.operator}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{j.quantity}</td>
                    <td className="px-4 py-3 text-xs">
                      {j.checklist.filter((c) => c.done).length}/{j.checklist.length} done
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {j.reprintReason === 'None' ? '—' : `${j.reprintReason} (×${j.reprintCount})`}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={j.stage} />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {formatDate(j.updatedAt, settings.dateFormat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Job Detail Drawer */}
      <Drawer
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJobId(null)}
        title={selectedJob ? `${selectedJob.refId} — ${selectedJob.workstation}` : ''}
        subtitle={
          selectedJob
            ? `${getOrder(selectedJob.orderId)?.refId ?? ''} · ${getCustomerName(selectedJob.orderId)}`
            : ''
        }
      >
        {selectedJob && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={selectedJob.stage} />
              <span className="text-xs rounded-full bg-cream-100 dark:bg-[#2b151e] px-2.5 py-0.5 font-medium">
                {selectedJob.operator}
              </span>
              <span className="text-xs rounded-full bg-cream-100 dark:bg-[#2b151e] px-2.5 py-0.5 font-medium">
                {selectedJob.quantity} pcs
              </span>
              {selectedJob.materialDeducted && (
                <span className="text-xs rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 font-semibold">
                  Stock Deducted
                </span>
              )}
            </div>

            <div>
              <div className="studio-label">Workstation Checklist</div>
              <div className="space-y-1.5 mt-1">
                {selectedJob.checklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleChecklistItem(selectedJob.id, item.id)}
                    className="w-full text-left flex items-center gap-2.5 rounded-lg border border-cream-200 dark:border-[#44222f] px-3 py-2 text-xs hover:bg-cream-50 dark:hover:bg-[#2b151e]"
                  >
                    {item.done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-burgundy-400 shrink-0" />
                    )}
                    <span className={item.done ? 'line-through opacity-70' : ''}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {canEdit && (
              <div className="p-3 rounded-xl bg-cream-50 dark:bg-[#2b151e] border border-cream-200 dark:border-[#44222f] space-y-2">
                <div className="studio-label">Advance Stage</div>
                <div className="flex flex-wrap gap-1.5">
                  {PRODUCTION_STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={st === selectedJob.stage}
                      onClick={() => handleAdvance(selectedJob, st)}
                      className={
                        st === selectedJob.stage
                          ? 'btn-primary text-xs py-1 px-2.5'
                          : 'btn-secondary text-xs py-1 px-2.5'
                      }
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {canEdit && (
              <div className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 space-y-2">
                <div className="text-xs font-bold text-red-800 dark:text-red-300">
                  Log Rework / Reprint
                </div>
                <select
                  className="studio-input text-xs"
                  value={reprintReason}
                  onChange={(e) => setReprintReason(e.target.value as ReprintReason)}
                >
                  {REPRINT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  className="studio-input text-xs"
                  value={reprintNote}
                  onChange={(e) => setReprintNote(e.target.value)}
                  placeholder="Optional rework note…"
                />
                <button
                  type="button"
                  onClick={() => {
                    logReprint(selectedJob.id, reprintReason, reprintNote);
                    setReprintNote('');
                    pushToast({
                      title: 'Reprint logged',
                      description: `Job moved back to Printing (${reprintReason}).`,
                      variant: 'warning',
                    });
                  }}
                  className="btn-secondary text-xs py-1 text-red-700"
                >
                  <RefreshCcw className="h-3.5 w-3.5" />
                  Record Reprint
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Queue New Job Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Queue New Production Job"
        subtitle="Only orders with an approved artwork revision can enter production."
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="prd-form" className="btn-coral">
              Add to Queue
            </button>
          </>
        }
      >
        <form id="prd-form" onSubmit={handleCreateJob} className="space-y-3.5">
          <div>
            <label className="studio-label">Approved Order *</label>
            <select
              className="studio-input"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              required
            >
              {eligibleOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.refId} — {o.templateNameSnapshot} ({o.quantity} pcs)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="studio-label">Workstation</label>
              <select
                className="studio-input"
                value={workstation}
                onChange={(e) => setWorkstation(e.target.value as WorkstationType)}
              >
                {WORKSTATIONS.map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label">Operator</label>
              <input
                className="studio-input"
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="studio-label">Production Notes</label>
            <textarea
              rows={2}
              className="studio-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
