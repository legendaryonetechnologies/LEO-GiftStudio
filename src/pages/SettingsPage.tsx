import { useState } from 'react';
import {
  Database,
  Download,
  RotateCcw,
  Save,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { ROLE_PERMISSIONS, ROLES } from '@/lib/permissions';
import { downloadJSON } from '@/lib/exports';
import { PageHeader } from '@/components/ui/PageHeader';
import { ConfirmDialog } from '@/components/ui/ToastContainer';
import { formatDateTime } from '@/lib/utils';
import type { ModuleKey } from '@/types';

const MODULES: ModuleKey[] = [
  'dashboard',
  'templates',
  'orders',
  'artworks',
  'production',
  'stock',
  'delivery',
  'customers',
  'reports',
  'settings',
];

export function SettingsPage() {
  const settings = useStudioStore((s) => s.settings);
  const branches = useStudioStore((s) => s.branches);
  const activities = useStudioStore((s) => s.activities);
  const updateSettings = useStudioStore((s) => s.updateSettings);
  const setTheme = useStudioStore((s) => s.setTheme);
  const exportSnapshot = useStudioStore((s) => s.exportSnapshot);
  const importSnapshot = useStudioStore((s) => s.importSnapshot);
  const resetDemoData = useStudioStore((s) => s.resetDemoData);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [tab, setTab] = useState<'business' | 'roles' | 'data' | 'activity'>('business');
  const [form, setForm] = useState(settings);
  const [resetOpen, setResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    if (form.theme !== settings.theme) setTheme(form.theme);
    pushToast({
      title: 'Settings saved',
      description: 'Changes persist locally and apply to printouts & new orders.',
      variant: 'success',
    });
  };

  const handleBackup = () => {
    const snap = exportSnapshot();
    downloadJSON(`leo-giftstudio-backup-${new Date().toISOString().slice(0, 10)}.json`, snap);
    pushToast({ title: 'JSON backup downloaded', variant: 'success' });
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = importSnapshot(parsed);
      if (!res.ok) {
        pushToast({ title: 'Restore failed', description: res.error, variant: 'error' });
      } else {
        pushToast({ title: 'Backup restored successfully', variant: 'success' });
      }
    } catch {
      pushToast({ title: 'Invalid JSON file', variant: 'error' });
    }
    e.target.value = '';
  };

  return (
    <div>
      <PageHeader
        title="Settings & Governance"
        description="Configure studio profile, tax/deposit demo rules, appearance, role visibility, backups, and activity history."
      />

      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { id: 'business', label: 'Business & Policies' },
          { id: 'roles', label: 'Roles Matrix (Demo)' },
          { id: 'data', label: 'Backup & Reset' },
          { id: 'activity', label: `Activity Log (${activities.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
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

      {tab === 'business' && (
        <form onSubmit={handleSave} className="studio-card p-5 space-y-5 max-w-4xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="studio-label">Business Name</label>
              <input
                className="studio-input"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </div>
            <div>
              <label className="studio-label">Legal Name (Demo)</label>
              <input
                className="studio-input"
                value={form.legalName}
                onChange={(e) => setForm({ ...form, legalName: e.target.value })}
              />
            </div>
            <div>
              <label className="studio-label">Phone</label>
              <input
                className="studio-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="studio-label">Email</label>
              <input
                className="studio-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="studio-label">Studio Address (appears on labels & printouts)</label>
              <input
                className="studio-input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <label className="studio-label">Default Demo Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                className="studio-input"
                value={form.defaultTaxRate}
                onChange={(e) => setForm({ ...form, defaultTaxRate: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="studio-label">Minimum Deposit (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="studio-input"
                value={form.minDepositPercent}
                onChange={(e) => setForm({ ...form, minDepositPercent: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="studio-label">Date Display Format</label>
              <select
                className="studio-input"
                value={form.dateFormat}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dateFormat: e.target.value as typeof form.dateFormat,
                  })
                }
              >
                <option value="DD MMM YYYY">DD MMM YYYY (24 Dec 2026)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (24/12/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-24)</option>
              </select>
            </div>
            <div>
              <label className="studio-label">Theme Appearance</label>
              <select
                className="studio-input"
                value={form.theme}
                onChange={(e) =>
                  setForm({ ...form, theme: e.target.value as 'light' | 'dark' })
                }
              >
                <option value="light">Light (Cream & Burgundy)</option>
                <option value="dark">Dark (Velvet Burgundy)</option>
              </select>
            </div>
            <div>
              <label className="studio-label">Operating Hours</label>
              <input
                className="studio-input"
                value={form.operatingHours}
                onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              />
            </div>
            <div>
              <label className="studio-label">Weekly Off</label>
              <input
                className="studio-input"
                value={form.weeklyOff}
                onChange={(e) => setForm({ ...form, weeklyOff: e.target.value })}
              />
            </div>
          </div>

          <div className="border-t border-cream-200 dark:border-[#44222f] pt-4">
            <div className="studio-label mb-2">Active Studio Branches (Tamil Nadu)</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {branches.map((b) => (
                <div key={b.id} className="rounded-lg bg-cream-50 dark:bg-[#2b151e] p-3 border border-cream-200 dark:border-[#44222f]">
                  <div className="font-mono font-bold text-coral-600">{b.code}</div>
                  <div className="font-semibold mt-0.5">{b.name}</div>
                  <div className="opacity-75 mt-0.5">{b.address}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-coral">
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </form>
      )}

      {tab === 'roles' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Frontend demo controls only:</strong> Role permissions below simulate studio personas inside the browser and are not production-grade authentication or security.
            </span>
          </div>
          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                  <tr>
                    <th className="text-left px-4 py-3 font-bold uppercase">Module</th>
                    {ROLES.map((r) => (
                      <th key={r.id} className="text-left px-3 py-3 font-bold uppercase">
                        {r.shortLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                  {MODULES.map((m) => (
                    <tr key={m}>
                      <td className="px-4 py-2.5 font-semibold capitalize">{m}</td>
                      {ROLES.map((r) => (
                        <td key={r.id} className="px-3 py-2.5 opacity-85">
                          {ROLE_PERMISSIONS[r.id][m].join(', ')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl">
          <div className="studio-card p-5 space-y-3">
            <Database className="h-6 w-6 text-burgundy-700 dark:text-coral-300" />
            <h3 className="font-display font-semibold text-base">Export JSON Backup</h3>
            <p className="text-xs text-burgundy-700/80 dark:text-cream-300/75">
              Download all studio records, ledgers, invoices, and settings as a versioned JSON snapshot.
            </p>
            <button type="button" onClick={handleBackup} className="btn-primary w-full">
              <Download className="h-4 w-4" />
              Download Backup
            </button>
          </div>

          <div className="studio-card p-5 space-y-3">
            <Upload className="h-6 w-6 text-coral-600" />
            <h3 className="font-display font-semibold text-base">Restore from Backup</h3>
            <p className="text-xs text-burgundy-700/80 dark:text-cream-300/75">
              Validate and restore a previously exported LEO GiftStudio JSON backup file.
            </p>
            <label className="btn-secondary w-full cursor-pointer">
              <Upload className="h-4 w-4" />
              Choose JSON File
              <input type="file" accept=".json,application/json" onChange={handleRestore} className="hidden" />
            </label>
          </div>

          <div className="studio-card p-5 space-y-3 border-red-200 dark:border-red-900">
            <RotateCcw className="h-6 w-6 text-red-600" />
            <h3 className="font-display font-semibold text-base">Reset Demo Data</h3>
            <p className="text-xs text-burgundy-700/80 dark:text-cream-300/75">
              Restore the original interconnected Tamil Nadu seed dataset. Local changes will be replaced.
            </p>
            <button type="button" onClick={() => setResetOpen(true)} className="btn-danger w-full">
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left uppercase font-bold text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {activities.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDateTime(a.timestamp)}</td>
                    <td className="px-4 py-2.5 font-medium">{a.actor}</td>
                    <td className="px-4 py-2.5 capitalize">{a.module}</td>
                    <td className="px-4 py-2.5 font-semibold">{a.action}</td>
                    <td className="px-4 py-2.5 font-mono">{a.entityRef}</td>
                    <td className="px-4 py-2.5">{a.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset all demo data?"
        description="This will replace all locally saved changes in LEO GiftStudio with the initial realistic seed dataset."
        confirmLabel="Yes, Reset Data"
        danger
      />
    </div>
  );
}
