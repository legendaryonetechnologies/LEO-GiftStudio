import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  Copy,
  Download,
  Edit3,
  Eye,
  Gift,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { generateGiftPreviewDataUrl, getPresetKeyFromProductType } from '@/lib/artworks';
import { computeMarginPercent } from '@/lib/calculations';
import { exportToCSV, exportToExcel } from '@/lib/exports';
import { PageHeader, EmptyState } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Drawer, Modal } from '@/components/ui/Modal';
import { formatDate, formatINR, readFileAsDataURL } from '@/lib/utils';
import type { ProductTemplate, ProductType, TemplateStatus } from '@/types';

const PRODUCT_TYPES: ProductType[] = [
  'Mug',
  'Acrylic Frame',
  'Wooden Plaque',
  'Gift Hamper',
  'Engraved Pen',
  'Tote Bag',
  'Photo Lamp',
  'Desk Organizer',
];

const TEMPLATE_STATUSES: TemplateStatus[] = ['Active', 'Draft', 'Seasonal', 'Archived'];

export function TemplatesPage() {
  const [params] = useSearchParams();
  const templates = useStudioStore((s) => s.templates);
  const stockItems = useStudioStore((s) => s.stockItems);
  const currentRole = useStudioStore((s) => s.currentRole);
  const settings = useStudioStore((s) => s.settings);
  const createTemplate = useStudioStore((s) => s.createTemplate);
  const updateTemplate = useStudioStore((s) => s.updateTemplate);
  const archiveTemplate = useStudioStore((s) => s.archiveTemplate);
  const duplicateTemplate = useStudioStore((s) => s.duplicateTemplate);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canCreate = hasPermission(currentRole, 'templates', 'create');
  const canEdit = hasPermission(currentRole, 'templates', 'edit');
  const canArchive = hasPermission(currentRole, 'templates', 'archive');
  const canExport = hasPermission(currentRole, 'templates', 'export');

  const [view, setView] = useState<'gallery' | 'table'>('gallery');
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductTemplate | null>(null);
  const [detail, setDetail] = useState<ProductTemplate | null>(null);
  const [formError, setFormError] = useState('');

  // Form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [productType, setProductType] = useState<ProductType>('Mug');
  const [material, setMaterial] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [printArea, setPrintArea] = useState('');
  const [optionsText, setOptionsText] = useState('Classic White, Coral Rim');
  const [maxChars, setMaxChars] = useState(48);
  const [supportsPhoto, setSupportsPhoto] = useState(true);
  const [baseCost, setBaseCost] = useState(120);
  const [retailPrice, setRetailPrice] = useState(399);
  const [status, setStatus] = useState<TemplateStatus>('Active');
  const [defaultStockItemId, setDefaultStockItemId] = useState(stockItems[0]?.id ?? '');
  const [image, setImage] = useState('mug');
  const [description, setDescription] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (!showArchived && t.archived) return false;
      if (typeFilter !== 'All' && t.productType !== typeFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (
        q &&
        !`${t.refId} ${t.sku} ${t.name} ${t.material} ${t.productType}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [templates, search, typeFilter, statusFilter, showArchived]);

  const openCreate = () => {
    setEditing(null);
    setSku('');
    setName('');
    setProductType('Mug');
    setMaterial('AAA Ceramic');
    setDimensions('8.2 × 9.5 cm');
    setPrintArea('20 × 8.5 cm');
    setOptionsText('Classic White, Coral Rim, Inside Burgundy');
    setMaxChars(48);
    setSupportsPhoto(true);
    setBaseCost(120);
    setRetailPrice(349);
    setStatus('Active');
    setDefaultStockItemId(stockItems[0]?.id ?? '');
    setImage('mug');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (t: ProductTemplate) => {
    setEditing(t);
    setSku(t.sku);
    setName(t.name);
    setProductType(t.productType);
    setMaterial(t.material);
    setDimensions(t.dimensions);
    setPrintArea(t.printArea);
    setOptionsText(t.allowedOptions.join(', '));
    setMaxChars(t.maxChars);
    setSupportsPhoto(t.supportsPhoto);
    setBaseCost(t.baseCost);
    setRetailPrice(t.retailPrice);
    setStatus(t.status);
    setDefaultStockItemId(t.defaultStockItemId);
    setImage(t.image);
    setDescription(t.description);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim() || !material.trim()) {
      setFormError('SKU, Template Name, and Material are required.');
      return;
    }
    if (baseCost < 0 || retailPrice < 0) {
      setFormError('Costs and prices must be non-negative.');
      return;
    }
    const allowedOptions = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      productType,
      material: material.trim(),
      dimensions: dimensions.trim() || 'Standard',
      printArea: printArea.trim() || 'Standard',
      option: allowedOptions.join(' / ') || 'Standard',
      allowedOptions: allowedOptions.length > 0 ? allowedOptions : ['Standard'],
      maxChars: Math.max(10, Number(maxChars) || 40),
      supportsPhoto,
      baseCost: Number(baseCost) || 0,
      retailPrice: Number(retailPrice) || 0,
      image: image || getPresetKeyFromProductType(productType),
      defaultStockItemId,
      status,
      description,
      archived: status === 'Archived',
    };

    const res = editing ? updateTemplate(editing.id, payload) : createTemplate(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save template.');
      return;
    }
    pushToast({
      title: editing ? 'Template updated' : 'Template created',
      description: `${payload.sku} — ${payload.name}`,
      variant: 'success',
    });
    setModalOpen(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setFormError('Image must be smaller than 1.5 MB for local demo storage.');
      return;
    }
    const url = await readFileAsDataURL(file);
    setImage(url);
  };

  const doExport = (kind: 'csv' | 'xlsx') => {
    const headers = [
      'Ref ID',
      'SKU',
      'Name',
      'Product Type',
      'Material',
      'Dimensions',
      'Print Area',
      'Options',
      'Base Cost (INR)',
      'Retail Price (INR)',
      'Status',
      'Updated',
    ];
    const rows = filtered.map((t) => [
      t.refId,
      t.sku,
      t.name,
      t.productType,
      t.material,
      t.dimensions,
      t.printArea,
      t.option,
      t.baseCost,
      t.retailPrice,
      t.status,
      formatDate(t.updatedAt, settings.dateFormat),
    ]);
    if (kind === 'csv') exportToCSV('leo-giftstudio-templates', headers, rows);
    else exportToExcel('leo-giftstudio-templates', 'Templates', headers, rows);
    pushToast({ title: `Exported ${filtered.length} template(s)`, variant: 'success' });
  };

  const getStockLabel = (id: string) => {
    const st = stockItems.find((s) => s.id === id);
    return st ? `${st.blankSku} (${st.availableQty} avail.)` : 'Unlinked';
  };

  return (
    <div>
      <PageHeader
        title="Product Templates"
        description="Manage gift blanks, variants, allowed personalisation fields, print areas, and pricing margins."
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
              <button type="button" onClick={openCreate} className="btn-coral">
                <Plus className="h-4 w-4" />
                New Template
              </button>
            )}
          </>
        }
      />

      {/* Toolbar */}
      <div className="studio-card p-3.5 mb-5 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="h-4 w-4 text-burgundy-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, name, material…"
              className="studio-input pl-9"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="studio-input w-auto"
          >
            <option value="All">All Types</option>
            {PRODUCT_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="studio-input w-auto"
          >
            <option value="All">All Statuses</option>
            {TEMPLATE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-burgundy-800 dark:text-cream-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-cream-300 text-coral-500 focus:ring-coral-500"
            />
            Show archived
          </label>
        </div>

        <div className="inline-flex rounded-lg border border-cream-300 dark:border-[#4e2a38] p-0.5 bg-cream-50 dark:bg-[#170b10]">
          <button
            type="button"
            onClick={() => setView('gallery')}
            aria-label="Gallery view"
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 ${
              view === 'gallery'
                ? 'bg-burgundy-800 text-white'
                : 'text-burgundy-800 dark:text-cream-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Gallery
          </button>
          <button
            type="button"
            onClick={() => setView('table')}
            aria-label="Table view"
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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="No matching templates"
          description="Try clearing your filters or create a new personalised product template."
          action={
            canCreate ? (
              <button type="button" onClick={openCreate} className="btn-coral">
                <Plus className="h-4 w-4" />
                Add Template
              </button>
            ) : undefined
          }
        />
      ) : view === 'gallery' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((t) => {
            const preview = generateGiftPreviewDataUrl(t.image, t.name, t.printArea, t.sku);
            const margin = computeMarginPercent(t.baseCost, t.retailPrice);
            return (
              <div
                key={t.id}
                className="studio-card overflow-hidden flex flex-col hover:border-coral-300 dark:hover:border-coral-700 transition-colors"
              >
                <div className="relative bg-cream-100 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                  <img
                    src={preview}
                    alt={t.name}
                    className="w-full h-40 object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[11px] font-mono text-burgundy-600 dark:text-cream-300">
                    <span>{t.refId}</span>
                    <span>{t.productType}</span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-burgundy-950 dark:text-cream-50 mt-1 line-clamp-1">
                    {t.name}
                  </h3>
                  <p className="text-xs text-burgundy-700/75 dark:text-cream-300/75 mt-0.5 line-clamp-1">
                    {t.material} · {t.dimensions}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <span className="font-display font-bold text-lg text-burgundy-900 dark:text-coral-300">
                        {formatINR(t.retailPrice)}
                      </span>
                      <span className="text-[11px] text-burgundy-500/80 ml-1.5">
                        cost {formatINR(t.baseCost)}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {margin}% margin
                    </span>
                  </div>
                  <div className="mt-2.5 pt-2.5 border-t border-cream-100 dark:border-[#3a1d28] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-burgundy-600/80 dark:text-cream-300/70 truncate">
                      Max {t.maxChars} chars · {t.supportsPhoto ? 'Photo OK' : 'Text only'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetail(t)}
                        aria-label={`View ${t.name}`}
                        className="btn-ghost p-1.5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Edit ${t.name}`}
                          className="btn-ghost p-1.5"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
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
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Dimensions</th>
                  <th className="px-4 py-3">Print Area</th>
                  <th className="px-4 py-3">Option</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-cream-50/70 dark:hover:bg-[#2b151e]/60">
                    <td className="px-4 py-3 font-mono text-xs">{t.refId}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-xs text-burgundy-950 dark:text-cream-50">
                        {t.sku}
                      </div>
                      <div className="text-[11px] text-burgundy-600/80 dark:text-cream-300/75">
                        {t.name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{t.productType}</td>
                    <td className="px-4 py-3 text-xs">{t.material}</td>
                    <td className="px-4 py-3 text-xs">{t.dimensions}</td>
                    <td className="px-4 py-3 text-xs">{t.printArea}</td>
                    <td className="px-4 py-3 text-xs max-w-[160px] truncate">{t.option}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{formatINR(t.retailPrice)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {formatDate(t.updatedAt, settings.dateFormat)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetail(t)}
                        className="btn-ghost p-1.5"
                        title="View details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="btn-ghost p-1.5"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canCreate && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = duplicateTemplate(t.id);
                            if (res.ok) pushToast({ title: 'Template duplicated', variant: 'success' });
                          }}
                          className="btn-ghost p-1.5"
                          title="Duplicate"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canArchive && (
                        <button
                          type="button"
                          onClick={() => {
                            archiveTemplate(t.id, !t.archived);
                            pushToast({
                              title: t.archived ? 'Template restored' : 'Template archived',
                              variant: 'info',
                            });
                          }}
                          className="btn-ghost p-1.5"
                          title={t.archived ? 'Restore' : 'Archive'}
                        >
                          {t.archived ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Template — ${editing.sku}` : 'Create Product Template'}
        subtitle="Define blank specifications, print area limits, customisation finishes, and pricing."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="tpl-form" className="btn-coral">
              {editing ? 'Save Changes' : 'Create Template'}
            </button>
          </>
        }
      >
        <form id="tpl-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="studio-label">SKU *</label>
              <input
                className="studio-input font-mono uppercase"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="GS-MUG-PRO"
                required
              />
            </div>
            <div>
              <label className="studio-label">Template Name *</label>
              <input
                className="studio-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Signature Monogram Mug"
                required
              />
            </div>
            <div>
              <label className="studio-label">Product Type</label>
              <select
                className="studio-input"
                value={productType}
                onChange={(e) => {
                  const pt = e.target.value as ProductType;
                  setProductType(pt);
                  if (!editing) setImage(getPresetKeyFromProductType(pt));
                }}
              >
                {PRODUCT_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label">Material *</label>
              <input
                className="studio-input"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="studio-label">Dimensions</label>
              <input
                className="studio-input"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
              />
            </div>
            <div>
              <label className="studio-label">Print / Engraving Area</label>
              <input
                className="studio-input"
                value={printArea}
                onChange={(e) => setPrintArea(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="studio-label">Allowed Finishes / Options (comma-separated)</label>
              <input
                className="studio-input"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="Classic White, Coral Rim, Inside Burgundy"
              />
            </div>
            <div>
              <label className="studio-label">Base Cost (₹)</label>
              <input
                type="number"
                min={0}
                className="studio-input"
                value={baseCost}
                onChange={(e) => setBaseCost(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="studio-label">Retail Price (₹)</label>
              <input
                type="number"
                min={0}
                className="studio-input"
                value={retailPrice}
                onChange={(e) => setRetailPrice(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="studio-label">Max Custom Text Characters</label>
              <input
                type="number"
                min={10}
                max={300}
                className="studio-input"
                value={maxChars}
                onChange={(e) => setMaxChars(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="studio-label">Linked Blank Stock</label>
              <select
                className="studio-input"
                value={defaultStockItemId}
                onChange={(e) => setDefaultStockItemId(e.target.value)}
              >
                {stockItems.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.blankSku} — {st.material} ({st.availableQty} avail.)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label">Status</label>
              <select
                className="studio-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as TemplateStatus)}
              >
                {TEMPLATE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label">Local Image Upload (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="studio-input text-xs py-1.5"
              />
            </div>
            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                id="supports-photo"
                type="checkbox"
                checked={supportsPhoto}
                onChange={(e) => setSupportsPhoto(e.target.checked)}
                className="rounded border-cream-300 text-coral-500"
              />
              <label htmlFor="supports-photo" className="text-xs font-medium">
                Supports customer photo upload reference
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="studio-label">Description</label>
              <textarea
                rows={2}
                className="studio-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.name ?? ''}
        subtitle={detail ? `${detail.refId} · ${detail.sku}` : ''}
        footer={
          detail && canEdit ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const res = duplicateTemplate(detail.id);
                  if (res.ok) pushToast({ title: 'Template duplicated', variant: 'success' });
                }}
                className="btn-secondary"
              >
                <Copy className="h-4 w-4" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  openEdit(detail);
                  setDetail(null);
                }}
                className="btn-coral"
              >
                <Edit3 className="h-4 w-4" />
                Edit Template
              </button>
            </>
          ) : undefined
        }
      >
        {detail && (
          <div className="space-y-4">
            <img
              src={generateGiftPreviewDataUrl(detail.image, detail.name, detail.printArea, detail.sku)}
              alt={detail.name}
              className="w-full h-48 object-cover rounded-xl border border-cream-200 dark:border-[#44222f]"
            />
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={detail.status} />
              <span className="text-xs rounded-full bg-cream-100 dark:bg-[#2b151e] px-2.5 py-0.5 font-medium">
                {detail.productType}
              </span>
              <span className="text-xs rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 font-semibold">
                {computeMarginPercent(detail.baseCost, detail.retailPrice)}% Margin
              </span>
            </div>
            <p className="text-sm text-burgundy-800 dark:text-cream-200">{detail.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Material</div>
                <div className="font-semibold mt-0.5">{detail.material}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Dimensions</div>
                <div className="font-semibold mt-0.5">{detail.dimensions}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Print Area</div>
                <div className="font-semibold mt-0.5">{detail.printArea}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Blank Stock</div>
                <div className="font-semibold mt-0.5">{getStockLabel(detail.defaultStockItemId)}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Base Cost</div>
                <div className="font-semibold mt-0.5">{formatINR(detail.baseCost)}</div>
              </div>
              <div className="p-3 rounded-lg bg-cream-50 dark:bg-[#2b151e]">
                <div className="text-burgundy-500 uppercase text-[10px] font-bold">Retail Price</div>
                <div className="font-semibold mt-0.5">{formatINR(detail.retailPrice)}</div>
              </div>
            </div>
            <div>
              <div className="studio-label">Allowed Finishes / Options</div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {detail.allowedOptions.map((opt) => (
                  <span
                    key={opt}
                    className="rounded-lg border border-cream-300 dark:border-[#4e2a38] px-2.5 py-1 text-xs font-medium bg-white dark:bg-[#1b0d12]"
                  >
                    {opt}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
