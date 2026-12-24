import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  // General / Templates
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Draft: 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700',
  Seasonal: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  Archived: 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700',

  // Orders
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  'Artwork Review': 'bg-coral-50 text-coral-800 border-coral-200 dark:bg-coral-950/60 dark:text-coral-300 dark:border-coral-800',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  'In Production': 'bg-burgundy-50 text-burgundy-800 border-burgundy-200 dark:bg-burgundy-950/70 dark:text-burgundy-200 dark:border-burgundy-800',
  'Ready to Dispatch': 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  Dispatched: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Delivered: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700',
  Cancelled: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',

  // Artworks
  'Pending Review': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'Changes Requested': 'bg-coral-50 text-coral-800 border-coral-200 dark:bg-coral-950/60 dark:text-coral-300 dark:border-coral-800',
  Superseded: 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700',
  Rejected: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',

  // Production
  Queued: 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700',
  Printing: 'bg-coral-50 text-coral-800 border-coral-200 dark:bg-coral-950/60 dark:text-coral-300 dark:border-coral-800',
  Finishing: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  QC: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  Packed: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  Completed: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700',

  // Stock
  'In Stock': 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  'Low Stock': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'Out of Stock': 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  Discontinued: 'bg-stone-100 text-stone-600 border-stone-200',

  // PO / Delivery / Invoice
  Ordered: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  Received: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Packing: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'Label Ready': 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  'In Transit': 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Returned: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  Posted: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Void: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  Paid: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Partial: 'bg-amber-50 text-amber-800 border-amber-200',
  Unpaid: 'bg-red-50 text-red-800 border-red-200',
  Rush: 'bg-coral-100 text-coral-900 border-coral-300 dark:bg-coral-950 dark:text-coral-200 dark:border-coral-700',
  'Corporate Bulk': 'bg-burgundy-50 text-burgundy-800 border-burgundy-200 dark:bg-burgundy-950 dark:text-burgundy-200 dark:border-burgundy-700',
  Normal: 'bg-cream-100 text-burgundy-800 border-cream-300 dark:bg-[#2b151e] dark:text-cream-200 dark:border-[#4e2a38]',
  Processed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Logged: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style =
    STATUS_STYLES[status] ??
    'bg-cream-100 text-burgundy-800 border-cream-300 dark:bg-[#2b151e] dark:text-cream-200';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight',
        style,
        className
      )}
    >
      {status}
    </span>
  );
}
