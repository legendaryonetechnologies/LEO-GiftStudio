import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  Lock,
  MessageSquare,
  Palette,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { generateGiftPreviewDataUrl } from '@/lib/artworks';
import { PageHeader, EmptyState } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { formatDate, readFileAsDataURL, todayISO } from '@/lib/utils';
import type { ArtworkApproval, ArtworkStatus } from '@/types';

const ART_STATUSES: ArtworkStatus[] = [
  'Pending Review',
  'Changes Requested',
  'Approved',
  'Superseded',
  'Rejected',
];

export function ArtworksPage() {
  const [params] = useSearchParams();
  const artworks = useStudioStore((s) => s.artworks);
  const orders = useStudioStore((s) => s.orders);
  const customers = useStudioStore((s) => s.customers);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);

  const createArtwork = useStudioStore((s) => s.createArtwork);
  const setArtworkStatus = useStudioStore((s) => s.setArtworkStatus);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canCreate = hasPermission(currentRole, 'artworks', 'create');
  const canApprove = hasPermission(currentRole, 'artworks', 'approve');

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? 'All');
  const [modalOpen, setModalOpen] = useState(false);
  const [inspect, setInspect] = useState<ArtworkApproval | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [autoQueue, setAutoQueue] = useState(true);

  // Create form
  const [orderId, setOrderId] = useState(orders[0]?.id ?? '');
  const [previewFile, setPreviewFile] = useState('');
  const [previewFileName, setPreviewFileName] = useState('');
  const [comments, setComments] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [date, setDate] = useState(todayISO());

  const getOrder = (id: string) => orders.find((o) => o.id === id);
  const getCustomerName = (ordId: string) => {
    const o = getOrder(ordId);
    return o ? customers.find((c) => c.id === o.customerId)?.name ?? 'Customer' : '—';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((a) => {
      if (a.archived) return false;
      if (statusFilter !== 'All' && a.approvalStatus !== statusFilter) return false;
      if (q) {
        const o = getOrder(a.orderId);
        const hay = `${a.refId} ${a.revision} ${o?.refId ?? ''} ${a.comments} ${a.recipientTextSnapshot} ${getCustomerName(a.orderId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [artworks, orders, customers, search, statusFilter]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      pushToast({ title: 'File too large', description: 'Max 1.5 MB for local demo.', variant: 'error' });
      return;
    }
    const url = await readFileAsDataURL(file);
    setPreviewFile(url);
    setPreviewFileName(file.name);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createArtwork({
      orderId,
      localPreviewFile: previewFile,
      previewFileName,
      comments: comments || 'New proof uploaded for customer review.',
      date,
      reviewerName: reviewerName || getCustomerName(orderId),
    });
    if (!res.ok) {
      pushToast({ title: res.error ?? 'Failed', variant: 'error' });
      return;
    }
    pushToast({
      title: `Created ${res.data?.refId} (${res.data?.revision})`,
      description: 'Previous pending proofs marked Superseded.',
      variant: 'success',
    });
    setModalOpen(false);
    setComments('');
    setPreviewFile('');
    setPreviewFileName('');
  };

  const handleReviewAction = (art: ArtworkApproval, status: ArtworkStatus) => {
    const res = setArtworkStatus(art.id, status, reviewComment || art.comments, autoQueue);
    if (!res.ok) {
      pushToast({ title: res.error ?? 'Failed', variant: 'error' });
      return;
    }
    pushToast({
      title: `${art.refId} marked ${status}`,
      description:
        status === 'Approved'
          ? autoQueue
            ? 'Specification locked & queued to Production.'
            : 'Production specification locked.'
          : 'Feedback saved locally.',
      variant: status === 'Approved' ? 'success' : 'info',
    });
    setInspect(null);
    setReviewComment('');
  };

  return (
    <div>
      <PageHeader
        title="Artwork Approvals"
        description="Manage proof revisions, client comments, and approval locks before sending orders to production."
        actions={
          canCreate ? (
            <button type="button" onClick={() => setModalOpen(true)} className="btn-coral">
              <Plus className="h-4 w-4" />
              New Revision
            </button>
          ) : undefined
        }
      />

      <div className="studio-card p-3.5 mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="h-4 w-4 text-burgundy-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search proof ID, order, comment…"
            className="studio-input pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="studio-input w-auto"
        >
          <option value="All">All Statuses</option>
          {ART_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No artwork proofs match"
          description="Upload a new revision or adjust your status filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((a) => {
            const ord = getOrder(a.orderId);
            const preview = generateGiftPreviewDataUrl(
              a.localPreviewFile,
              a.recipientTextSnapshot,
              `${a.finishSnapshot} · ${a.revision}`,
              ord?.refId ?? a.refId
            );
            return (
              <div
                key={a.id}
                className="studio-card overflow-hidden flex flex-col hover:border-coral-300 dark:hover:border-coral-700 transition-colors"
              >
                <div className="relative border-b border-cream-200 dark:border-[#44222f]">
                  <img src={preview} alt={a.previewFileName} className="w-full h-44 object-cover" />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="rounded-full bg-burgundy-900/90 text-white text-[10px] font-mono font-bold px-2.5 py-0.5">
                      {a.revision}
                    </span>
                    {a.lockedSpec && (
                      <span className="rounded-full bg-emerald-700 text-white text-[10px] font-semibold px-2 py-0.5 inline-flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" /> Locked
                      </span>
                    )}
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge status={a.approvalStatus} />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[11px] font-mono text-burgundy-600 dark:text-cream-300">
                    <span>{a.refId}</span>
                    <span>{ord?.refId ?? '—'}</span>
                  </div>
                  <h3 className="font-display font-semibold text-sm text-burgundy-950 dark:text-cream-50 mt-1">
                    {getCustomerName(a.orderId)}
                  </h3>
                  <p className="text-xs text-burgundy-700/80 dark:text-cream-300/75 mt-1 line-clamp-2 flex-1">
                    {a.comments}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-cream-100 dark:border-[#3a1d28] flex items-center justify-between">
                    <span className="text-[11px] text-burgundy-500">
                      {formatDate(a.date, settings.dateFormat)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setInspect(a);
                        setReviewComment(a.comments);
                      }}
                      className="btn-secondary text-xs py-1 px-2.5"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {canApprove && a.approvalStatus === 'Pending Review' ? 'Review' : 'View'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Revision Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Upload Artwork Revision"
        subtitle="Creating a new revision automatically marks prior pending proofs as Superseded."
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="art-form" className="btn-coral">
              Save Revision
            </button>
          </>
        }
      >
        <form id="art-form" onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="studio-label">Linked Order *</label>
            <select
              className="studio-input"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            >
              {orders
                .filter((o) => !o.archived && o.status !== 'Cancelled')
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.refId} — {getCustomerName(o.id)} ({o.templateNameSnapshot})
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="studio-label">Reviewer Name</label>
              <input
                className="studio-input"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Customer or studio reviewer"
              />
            </div>
            <div>
              <label className="studio-label">Proof Date</label>
              <input
                type="date"
                className="studio-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="studio-label">Local Preview File</label>
            <label className="flex items-center gap-2 studio-input cursor-pointer">
              <Upload className="h-4 w-4 text-coral-500" />
              <span className="text-xs truncate">
                {previewFileName || 'Upload local proof image (optional — uses auto-render otherwise)'}
              </span>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          <div>
            <label className="studio-label">Revision Notes / Comments</label>
            <textarea
              rows={3}
              className="studio-input"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Font adjustments, border colour, photo crop notes…"
            />
          </div>
        </form>
      </Modal>

      {/* Review / Inspect Modal */}
      <Modal
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={inspect ? `${inspect.refId} (${inspect.revision})` : ''}
        subtitle={
          inspect
            ? `${getOrder(inspect.orderId)?.refId ?? ''} · ${getCustomerName(inspect.orderId)}`
            : ''
        }
        size="lg"
        footer={
          inspect && (
            <>
              <button type="button" onClick={() => setInspect(null)} className="btn-secondary">
                Close
              </button>
              {canApprove && !inspect.lockedSpec && (
                <>
                  <button
                    type="button"
                    onClick={() => handleReviewAction(inspect, 'Changes Requested')}
                    className="btn-secondary text-coral-700 dark:text-coral-300"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Request Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewAction(inspect, 'Approved')}
                    className="btn-primary bg-emerald-700 hover:bg-emerald-600"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve & Lock Spec
                  </button>
                </>
              )}
            </>
          )
        }
      >
        {inspect && (
          <div className="space-y-4">
            <img
              src={generateGiftPreviewDataUrl(
                inspect.localPreviewFile,
                inspect.recipientTextSnapshot,
                inspect.finishSnapshot,
                inspect.revision
              )}
              alt={inspect.previewFileName}
              className="w-full h-56 object-cover rounded-xl border border-cream-200 dark:border-[#44222f]"
            />
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={inspect.approvalStatus} />
              {inspect.lockedSpec && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold px-2.5 py-0.5">
                  <Lock className="h-3 w-3" /> Specification Locked for Production
                </span>
              )}
              <span className="text-xs text-burgundy-600 dark:text-cream-300 ml-auto">
                File: {inspect.previewFileName}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Locked Text</div>
                <div className="font-semibold mt-0.5">{inspect.recipientTextSnapshot}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-[10px] font-bold uppercase text-burgundy-500">Finish</div>
                <div className="font-semibold mt-0.5">{inspect.finishSnapshot}</div>
              </div>
            </div>

            <div>
              <label className="studio-label">Review Comments</label>
              <textarea
                rows={3}
                className="studio-input"
                value={reviewComment}
                disabled={inspect.lockedSpec || !canApprove}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </div>

            {canApprove && !inspect.lockedSpec && (
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoQueue}
                  onChange={(e) => setAutoQueue(e.target.checked)}
                  className="rounded border-cream-300 text-coral-500"
                />
                Automatically create Production Queue job on approval
              </label>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
