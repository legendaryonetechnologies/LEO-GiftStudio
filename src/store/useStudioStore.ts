import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  ActivityEntry,
  AppNotification,
  AppSettings,
  ArtworkApproval,
  ArtworkStatus,
  Branch,
  Customer,
  CustomOrder,
  DeliveryMode,
  DeliveryRecord,
  DemoDataSnapshot,
  DispatchStatus,
  Invoice,
  ModuleKey,
  OrderStatus,
  Payment,
  PaymentMethod,
  PaymentType,
  ProductionJob,
  ProductionStage,
  ProductTemplate,
  PurchaseOrder,
  ReprintReason,
  ReturnRecord,
  RoleId,
  StockBucket,
  StockItem,
  StockMovement,
  StockMovementType,
  Supplier,
  WorkstationType,
} from '@/types';
import { createSeedData, SCHEMA_VERSION } from '@/data/seed';
import {
  calculateOrderPricing,
  canTransitionOrder,
  computeInvoiceBalance,
  deriveStockStatus,
} from '@/lib/calculations';
import { getRoleMeta } from '@/lib/permissions';
import { makeId, roundCurrency, todayISO } from '@/lib/utils';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}

export interface StudioResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface StudioState extends DemoDataSnapshot {
  currentRole: RoleId;
  activeBranchId: string; // 'all' or branch id
  toasts: ToastItem[];
  sidebarCollapsed: boolean;

  // UI & Session
  setRole: (role: RoleId) => void;
  setActiveBranch: (branchId: string) => void;
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Templates
  createTemplate: (
    payload: Omit<ProductTemplate, 'id' | 'refId' | 'createdAt' | 'updatedAt'>
  ) => StudioResult<ProductTemplate>;
  updateTemplate: (id: string, patch: Partial<ProductTemplate>) => StudioResult;
  archiveTemplate: (id: string, archive?: boolean) => StudioResult;
  duplicateTemplate: (id: string) => StudioResult<ProductTemplate>;

  // Customers & Suppliers
  createCustomer: (
    payload: Omit<Customer, 'id' | 'refId' | 'createdAt' | 'updatedAt'>
  ) => StudioResult<Customer>;
  updateCustomer: (id: string, patch: Partial<Customer>) => StudioResult;
  archiveCustomer: (id: string, archive?: boolean) => StudioResult;
  createSupplier: (
    payload: Omit<Supplier, 'id' | 'refId' | 'createdAt' | 'updatedAt'>
  ) => StudioResult<Supplier>;
  updateSupplier: (id: string, patch: Partial<Supplier>) => StudioResult;

  // Custom Orders
  createOrder: (payload: {
    branchId: string;
    customerId: string;
    templateId: string;
    recipientText: string;
    uploadedReference: string;
    referenceFileName: string;
    finish: string;
    quantity: number;
    deadline: string;
    advance: number;
    discountAmount: number;
    priority: 'Normal' | 'Rush' | 'Corporate Bulk';
    assignedTo: string;
    notes: string;
    sendToArtwork?: boolean;
  }) => StudioResult<CustomOrder>;
  updateOrder: (id: string, patch: Partial<CustomOrder>) => StudioResult;
  transitionOrderStatus: (id: string, nextStatus: OrderStatus) => StudioResult;
  archiveOrder: (id: string, archive?: boolean) => StudioResult;

  // Artwork Approvals
  createArtwork: (payload: {
    orderId: string;
    localPreviewFile: string;
    previewFileName: string;
    comments: string;
    date: string;
    reviewerName: string;
  }) => StudioResult<ArtworkApproval>;
  setArtworkStatus: (
    id: string,
    status: ArtworkStatus,
    comments: string,
    autoQueueProduction?: boolean
  ) => StudioResult;

  // Production Queue
  createProductionJob: (payload: {
    orderId: string;
    artworkId?: string;
    workstation: WorkstationType;
    operator: string;
    notes?: string;
  }) => StudioResult<ProductionJob>;
  updateProductionJob: (id: string, patch: Partial<ProductionJob>) => StudioResult;
  advanceProductionStage: (id: string, stage: ProductionStage) => StudioResult;
  toggleChecklistItem: (jobId: string, itemId: string) => StudioResult;
  logReprint: (jobId: string, reason: ReprintReason, note?: string) => StudioResult;

  // Stock & Purchasing
  createStockItem: (
    payload: Omit<
      StockItem,
      'id' | 'refId' | 'createdAt' | 'updatedAt' | 'status' | 'soldQty' | 'damagedQty' | 'reservedQty'
    >
  ) => StudioResult<StockItem>;
  updateStockItem: (id: string, patch: Partial<StockItem>) => StudioResult;
  adjustStock: (payload: {
    stockItemId: string;
    type: StockMovementType;
    bucket: StockBucket;
    qtyDelta: number;
    reason: string;
    relatedOrderId?: string;
    relatedJobId?: string;
  }) => StudioResult;
  createPurchaseOrder: (payload: {
    branchId: string;
    supplierId: string;
    stockItemId: string;
    quantity: number;
    unitCost: number;
    notes: string;
  }) => StudioResult<PurchaseOrder>;
  receivePurchaseOrder: (poId: string) => StudioResult;
  cancelPurchaseOrder: (poId: string) => StudioResult;

  // Delivery & Billing
  createDelivery: (payload: {
    orderId: string;
    packaging: string;
    shippingAddress: string;
    deliveryMode: DeliveryMode;
    trackingLabel?: string;
    notes?: string;
  }) => StudioResult<DeliveryRecord>;
  updateDeliveryStatus: (id: string, status: DispatchStatus, trackingLabel?: string) => StudioResult;
  postInvoice: (id: string) => StudioResult;
  voidInvoice: (id: string, reason: string) => StudioResult;
  recordPayment: (payload: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    type: PaymentType;
    date: string;
    note: string;
  }) => StudioResult<Payment>;
  createReturn: (payload: {
    orderId: string;
    stockItemId: string;
    quantity: number;
    reason: string;
    disposition: 'Restock' | 'Damaged' | 'Reprint';
    refundAmount: number;
  }) => StudioResult<ReturnRecord>;

  // Settings & Data Management
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateBranch: (id: string, patch: Partial<Branch>) => void;
  exportSnapshot: () => DemoDataSnapshot;
  importSnapshot: (data: unknown) => StudioResult;
  resetDemoData: () => void;
}

function nowISO() {
  return new Date().toISOString();
}

function appendActivity(
  state: StudioState,
  module: ModuleKey,
  action: string,
  entityType: string,
  entityId: string,
  entityRef: string,
  summary: string
): ActivityEntry {
  const meta = getRoleMeta(state.currentRole);
  return {
    id: makeId('act'),
    timestamp: nowISO(),
    actor: meta.userName,
    role: state.currentRole,
    module,
    action,
    entityType,
    entityId,
    entityRef,
    summary,
  };
}

function pushNotif(
  title: string,
  message: string,
  level: AppNotification['level'],
  link: string
): AppNotification {
  return {
    id: makeId('notif'),
    title,
    message,
    level,
    link,
    read: false,
    timestamp: nowISO(),
  };
}

const initialSeed = createSeedData();

export const useStudioStore = create<StudioState>()(
  persist(
    (set, get) => ({
      ...initialSeed,
      currentRole: 'studio_owner',
      activeBranchId: 'all',
      toasts: [],
      sidebarCollapsed: false,

      setRole: (role) => {
        set({ currentRole: role });
        const meta = getRoleMeta(role);
        get().pushToast({
          title: `Switched to ${meta.label}`,
          description: `Demo persona: ${meta.userName} (frontend simulation only)`,
          variant: 'info',
        });
      },

      setActiveBranch: (branchId) => set({ activeBranchId: branchId }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

      setTheme: (theme) => {
        set((s) => ({ settings: { ...s.settings, theme } }));
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
      },

      pushToast: (toast) => {
        const id = makeId('toast');
        set((s) => ({ toasts: [...s.toasts.slice(-4), { ...toast, id }] }));
        if (typeof window !== 'undefined') {
          window.setTimeout(() => {
            get().dismissToast(id);
          }, 4200);
        }
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      // --- TEMPLATES ---
      createTemplate: (payload) => {
        const s = get();
        if (!payload.sku.trim() || !payload.name.trim()) {
          return { ok: false, error: 'SKU and template name are required.' };
        }
        if (s.templates.some((t) => t.sku.toLowerCase() === payload.sku.trim().toLowerCase() && !t.archived)) {
          return { ok: false, error: `SKU "${payload.sku}" already exists.` };
        }
        const nextNum = (s.counters.template ?? 1010) + 1;
        const tpl: ProductTemplate = {
          ...payload,
          id: makeId('tpl'),
          refId: `${s.settings.referenceFormats.templatePrefix}-${nextNum}`,
          sku: payload.sku.trim().toUpperCase(),
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const act = appendActivity(
          s,
          'templates',
          'Created',
          'ProductTemplate',
          tpl.id,
          tpl.refId,
          `Created template ${tpl.name} (${tpl.sku}).`
        );
        set({
          templates: [tpl, ...s.templates],
          counters: { ...s.counters, template: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: tpl };
      },

      updateTemplate: (id, patch) => {
        const s = get();
        const existing = s.templates.find((t) => t.id === id);
        if (!existing) return { ok: false, error: 'Template not found.' };
        const act = appendActivity(
          s,
          'templates',
          'Updated',
          'ProductTemplate',
          existing.id,
          existing.refId,
          `Updated template ${patch.name ?? existing.name}.`
        );
        set({
          templates: s.templates.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: nowISO() } : t
          ),
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      archiveTemplate: (id, archive = true) => {
        const s = get();
        const existing = s.templates.find((t) => t.id === id);
        if (!existing) return { ok: false, error: 'Template not found.' };
        const act = appendActivity(
          s,
          'templates',
          archive ? 'Archived' : 'Restored',
          'ProductTemplate',
          existing.id,
          existing.refId,
          `${archive ? 'Archived' : 'Restored'} template ${existing.sku}.`
        );
        set({
          templates: s.templates.map((t) =>
            t.id === id
              ? {
                  ...t,
                  archived: archive,
                  status: archive ? 'Archived' : 'Active',
                  updatedAt: nowISO(),
                }
              : t
          ),
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      duplicateTemplate: (id) => {
        const s = get();
        const existing = s.templates.find((t) => t.id === id);
        if (!existing) return { ok: false, error: 'Template not found.' };
        return get().createTemplate({
          ...existing,
          sku: `${existing.sku}-COPY-${Math.floor(Math.random() * 90 + 10)}`,
          name: `${existing.name} (Copy)`,
          status: 'Draft',
          archived: false,
        });
      },

      // --- CUSTOMERS & SUPPLIERS ---
      createCustomer: (payload) => {
        const s = get();
        if (!payload.name.trim() || !payload.phone.trim()) {
          return { ok: false, error: 'Customer name and phone are required.' };
        }
        const nextNum = (s.counters.customer ?? 110) + 1;
        const cust: Customer = {
          ...payload,
          id: makeId('cust'),
          refId: `${s.settings.referenceFormats.customerPrefix}-${nextNum}`,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const act = appendActivity(
          s,
          'customers',
          'Created',
          'Customer',
          cust.id,
          cust.refId,
          `Added customer ${cust.name}.`
        );
        set({
          customers: [cust, ...s.customers],
          counters: { ...s.counters, customer: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: cust };
      },

      updateCustomer: (id, patch) => {
        const s = get();
        if (!s.customers.some((c) => c.id === id)) return { ok: false, error: 'Customer not found.' };
        set({
          customers: s.customers.map((c) =>
            c.id === id ? { ...c, ...patch, updatedAt: nowISO() } : c
          ),
        });
        return { ok: true };
      },

      archiveCustomer: (id, archive = true) => {
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === id ? { ...c, archived: archive, updatedAt: nowISO() } : c
          ),
        }));
        return { ok: true };
      },

      createSupplier: (payload) => {
        const s = get();
        if (!payload.name.trim()) return { ok: false, error: 'Supplier name is required.' };
        const nextNum = (s.counters.supplier ?? 6) + 1;
        const sup: Supplier = {
          ...payload,
          id: makeId('sup'),
          refId: `${s.settings.referenceFormats.supplierPrefix}-${String(nextNum).padStart(2, '0')}`,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        set({
          suppliers: [sup, ...s.suppliers],
          counters: { ...s.counters, supplier: nextNum },
        });
        return { ok: true, data: sup };
      },

      updateSupplier: (id, patch) => {
        set((s) => ({
          suppliers: s.suppliers.map((sup) =>
            sup.id === id ? { ...sup, ...patch, updatedAt: nowISO() } : sup
          ),
        }));
        return { ok: true };
      },

      // --- CUSTOM ORDERS ---
      createOrder: (payload) => {
        const s = get();
        const tpl = s.templates.find((t) => t.id === payload.templateId);
        const cust = s.customers.find((c) => c.id === payload.customerId);
        if (!tpl) return { ok: false, error: 'Please select a valid product template.' };
        if (!cust) return { ok: false, error: 'Please select a valid customer.' };
        if (payload.quantity < 1) return { ok: false, error: 'Quantity must be at least 1.' };
        if (payload.recipientText.length > tpl.maxChars) {
          return {
            ok: false,
            error: `Recipient text exceeds template limit of ${tpl.maxChars} characters.`,
          };
        }

        const pricing = calculateOrderPricing({
          quantity: payload.quantity,
          unitPrice: tpl.retailPrice,
          discountAmount: payload.discountAmount,
          taxRate: s.settings.defaultTaxRate,
        });

        const advance = roundCurrency(Math.min(pricing.totalAmount, Math.max(0, payload.advance)));
        const nextOrderNum = (s.counters.order ?? 2412) + 1;
        const nextInvNum = (s.counters.invoice ?? 8008) + 1;
        let nextPayNum = s.counters.payment ?? 8109;
        let nextArtNum = s.counters.artwork ?? 3010;
        let nextMovNum = s.counters.movement ?? 9008;

        const orderId = makeId('ord');
        const orderRef = `${s.settings.referenceFormats.orderPrefix}-${nextOrderNum}`;
        const initialStatus: OrderStatus = payload.sendToArtwork ? 'Artwork Review' : 'Confirmed';

        const order: CustomOrder = {
          id: orderId,
          refId: orderRef,
          branchId: payload.branchId,
          customerId: cust.id,
          templateId: tpl.id,
          templateNameSnapshot: tpl.name,
          skuSnapshot: tpl.sku,
          recipientText: payload.recipientText.trim(),
          uploadedReference: payload.uploadedReference || tpl.image,
          referenceFileName: payload.referenceFileName || `${tpl.sku}_ref.svg`,
          finish: payload.finish || tpl.allowedOptions[0] || tpl.option,
          quantity: payload.quantity,
          deadline: payload.deadline || todayISO(),
          advance,
          unitPriceSnapshot: tpl.retailPrice,
          discountAmount: Math.min(pricing.subtotal, Math.max(0, payload.discountAmount)),
          taxRateSnapshot: s.settings.defaultTaxRate,
          subtotal: pricing.subtotal,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.totalAmount,
          status: initialStatus,
          priority: payload.priority,
          assignedTo: payload.assignedTo || getRoleMeta(s.currentRole).userName,
          notes: payload.notes,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };

        // Linked Invoice
        const invId = makeId('inv');
        const inv: Invoice = {
          id: invId,
          refId: `${s.settings.referenceFormats.invoicePrefix}-${nextInvNum}`,
          orderId,
          customerId: cust.id,
          branchId: payload.branchId,
          status: advance > 0 ? 'Posted' : 'Draft',
          lines: [
            {
              id: makeId('il'),
              description: `${tpl.name} (${order.finish})`,
              sku: tpl.sku,
              quantity: order.quantity,
              rate: tpl.retailPrice,
              amount: pricing.subtotal,
            },
          ],
          subtotal: pricing.subtotal,
          discountAmount: order.discountAmount,
          taxRate: order.taxRateSnapshot,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.totalAmount,
          paidAmount: advance,
          balanceAmount: roundCurrency(pricing.totalAmount - advance),
          issuedDate: todayISO(),
          dueDate: order.deadline,
          notes: 'Demo estimate generated with order.',
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };

        const newPayments: Payment[] = [];
        if (advance > 0) {
          nextPayNum += 1;
          newPayments.push({
            id: makeId('pay'),
            refId: `PAY-${nextPayNum}`,
            invoiceId: invId,
            orderId,
            amount: advance,
            method: 'UPI (Demo)',
            type: 'Deposit',
            date: todayISO(),
            note: 'Order creation advance deposit (simulated)',
            recordedBy: getRoleMeta(s.currentRole).userName,
            createdAt: nowISO(),
          });
        }

        // Initial Artwork Approval
        const newArtworks: ArtworkApproval[] = [];
        if (payload.sendToArtwork) {
          nextArtNum += 1;
          newArtworks.push({
            id: makeId('art'),
            refId: `${s.settings.referenceFormats.artworkPrefix}-${nextArtNum}`,
            orderId,
            revision: 'v1',
            revisionNumber: 1,
            localPreviewFile: order.uploadedReference,
            previewFileName: `${orderRef}_v1_proof.svg`,
            comments: 'Auto-created from Custom Order Builder. Awaiting review.',
            date: todayISO(),
            approvalStatus: 'Pending Review',
            lockedSpec: false,
            reviewerName: cust.name,
            recipientTextSnapshot: order.recipientText,
            finishSnapshot: order.finish,
            createdAt: nowISO(),
            updatedAt: nowISO(),
          });
        }

        // Reserve blank stock if linked & available
        let nextStockItems = s.stockItems;
        const newMovements: StockMovement[] = [];
        const stockItem = s.stockItems.find((st) => st.id === tpl.defaultStockItemId);
        if (stockItem && stockItem.availableQty >= order.quantity) {
          nextMovNum += 1;
          nextStockItems = s.stockItems.map((st) => {
            if (st.id !== stockItem.id) return st;
            const avail = st.availableQty - order.quantity;
            const res = st.reservedQty + order.quantity;
            return {
              ...st,
              availableQty: avail,
              reservedQty: res,
              status: deriveStockStatus({ ...st, availableQty: avail }),
              updatedAt: nowISO(),
            };
          });
          newMovements.push({
            id: makeId('mov'),
            refId: `MOV-${nextMovNum}`,
            stockItemId: stockItem.id,
            branchId: stockItem.branchId,
            type: 'Reserve',
            bucket: 'reserved',
            qtyDelta: order.quantity,
            relatedOrderId: orderId,
            reason: `Reserved for ${orderRef} (${order.templateNameSnapshot})`,
            performedBy: getRoleMeta(s.currentRole).userName,
            timestamp: nowISO(),
          });
        }

        const act = appendActivity(
          s,
          'orders',
          'Created',
          'CustomOrder',
          orderId,
          orderRef,
          `Created custom order ${orderRef} for ${cust.name} (${order.quantity}× ${tpl.sku}).`
        );

        const notifs = payload.sendToArtwork
          ? [
              pushNotif(
                'New artwork proof pending',
                `${orderRef} (${cust.name}) is awaiting artwork review.`,
                'warning',
                `/artworks?status=Pending%20Review`
              ),
              ...s.notifications,
            ]
          : s.notifications;

        set({
          orders: [order, ...s.orders],
          invoices: [inv, ...s.invoices],
          payments: [...newPayments, ...s.payments],
          artworks: [...newArtworks, ...s.artworks],
          stockItems: nextStockItems,
          stockMovements: [...newMovements, ...s.stockMovements],
          activities: [act, ...s.activities],
          notifications: notifs.slice(0, 25),
          counters: {
            ...s.counters,
            order: nextOrderNum,
            invoice: nextInvNum,
            payment: nextPayNum,
            artwork: nextArtNum,
            movement: nextMovNum,
          },
        });

        return { ok: true, data: order };
      },

      updateOrder: (id, patch) => {
        const s = get();
        const existing = s.orders.find((o) => o.id === id);
        if (!existing) return { ok: false, error: 'Order not found.' };
        set({
          orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: nowISO() } : o)),
        });
        return { ok: true };
      },

      transitionOrderStatus: (id, nextStatus) => {
        const s = get();
        const order = s.orders.find((o) => o.id === id);
        if (!order) return { ok: false, error: 'Order not found.' };
        if (!canTransitionOrder(order.status, nextStatus)) {
          return {
            ok: false,
            error: `Cannot move order from "${order.status}" directly to "${nextStatus}".`,
          };
        }

        // Release stock reservation if cancelling
        let nextStockItems = s.stockItems;
        const newMovements: StockMovement[] = [];
        let nextMovNum = s.counters.movement ?? 9008;

        if (nextStatus === 'Cancelled' && order.status !== 'Cancelled') {
          const reservedMov = s.stockMovements.find(
            (m) => m.relatedOrderId === order.id && m.type === 'Reserve'
          );
          if (reservedMov) {
            const stItem = s.stockItems.find((st) => st.id === reservedMov.stockItemId);
            if (stItem && stItem.reservedQty >= reservedMov.qtyDelta) {
              nextMovNum += 1;
              nextStockItems = s.stockItems.map((st) => {
                if (st.id !== stItem.id) return st;
                const avail = st.availableQty + reservedMov.qtyDelta;
                const res = Math.max(0, st.reservedQty - reservedMov.qtyDelta);
                return {
                  ...st,
                  availableQty: avail,
                  reservedQty: res,
                  status: deriveStockStatus({ ...st, availableQty: avail }),
                  updatedAt: nowISO(),
                };
              });
              newMovements.push({
                id: makeId('mov'),
                refId: `MOV-${nextMovNum}`,
                stockItemId: stItem.id,
                branchId: stItem.branchId,
                type: 'Release Reserve',
                bucket: 'available',
                qtyDelta: reservedMov.qtyDelta,
                relatedOrderId: order.id,
                reason: `Released stock on cancellation of ${order.refId}`,
                performedBy: getRoleMeta(s.currentRole).userName,
                timestamp: nowISO(),
              });
            }
          }
        }

        const act = appendActivity(
          s,
          'orders',
          'Status Changed',
          'CustomOrder',
          order.id,
          order.refId,
          `Transitioned ${order.refId} from ${order.status} to ${nextStatus}.`
        );

        set({
          orders: s.orders.map((o) =>
            o.id === id ? { ...o, status: nextStatus, updatedAt: nowISO() } : o
          ),
          stockItems: nextStockItems,
          stockMovements: [...newMovements, ...s.stockMovements],
          activities: [act, ...s.activities],
          counters: { ...s.counters, movement: nextMovNum },
        });
        return { ok: true };
      },

      archiveOrder: (id, archive = true) => {
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === id ? { ...o, archived: archive, updatedAt: nowISO() } : o
          ),
        }));
        return { ok: true };
      },

      // --- ARTWORK APPROVALS ---
      createArtwork: (payload) => {
        const s = get();
        const order = s.orders.find((o) => o.id === payload.orderId);
        if (!order) return { ok: false, error: 'Linked order not found.' };
        const existingRevs = s.artworks.filter((a) => a.orderId === order.id);
        const revNum =
          existingRevs.length > 0 ? Math.max(...existingRevs.map((a) => a.revisionNumber)) + 1 : 1;
        const nextNum = (s.counters.artwork ?? 3010) + 1;

        const art: ArtworkApproval = {
          id: makeId('art'),
          refId: `${s.settings.referenceFormats.artworkPrefix}-${nextNum}`,
          orderId: order.id,
          revision: `v${revNum}`,
          revisionNumber: revNum,
          localPreviewFile: payload.localPreviewFile || order.uploadedReference,
          previewFileName: payload.previewFileName || `${order.refId}_v${revNum}.svg`,
          comments: payload.comments,
          date: payload.date || todayISO(),
          approvalStatus: 'Pending Review',
          lockedSpec: false,
          reviewerName: payload.reviewerName || 'Studio Reviewer',
          recipientTextSnapshot: order.recipientText,
          finishSnapshot: order.finish,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };

        const act = appendActivity(
          s,
          'artworks',
          'Revision Added',
          'ArtworkApproval',
          art.id,
          art.refId,
          `Added artwork ${art.revision} for ${order.refId}.`
        );

        set({
          artworks: [
            art,
            ...s.artworks.map((a) =>
              a.orderId === order.id && a.approvalStatus === 'Pending Review'
                ? { ...a, approvalStatus: 'Superseded' as ArtworkStatus, updatedAt: nowISO() }
                : a
            ),
          ],
          orders: s.orders.map((o) =>
            o.id === order.id && ['Draft', 'Confirmed'].includes(o.status)
              ? { ...o, status: 'Artwork Review', updatedAt: nowISO() }
              : o
          ),
          counters: { ...s.counters, artwork: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: art };
      },

      setArtworkStatus: (id, status, comments, autoQueueProduction = true) => {
        const s = get();
        const art = s.artworks.find((a) => a.id === id);
        if (!art) return { ok: false, error: 'Artwork record not found.' };
        const order = s.orders.find((o) => o.id === art.orderId);
        if (!order) return { ok: false, error: 'Linked order not found.' };

        const lock = status === 'Approved';
        const nextArtworks = s.artworks.map((a) => {
          if (a.id === id) {
            return {
              ...a,
              approvalStatus: status,
              lockedSpec: lock,
              comments: comments || a.comments,
              updatedAt: nowISO(),
            };
          }
          if (lock && a.orderId === order.id && a.approvalStatus !== 'Superseded') {
            return {
              ...a,
              approvalStatus: 'Superseded' as ArtworkStatus,
              lockedSpec: false,
              updatedAt: nowISO(),
            };
          }
          return a;
        });

        let nextOrders = s.orders;
        let nextJobs = s.productionJobs;
        let nextPrdNum = s.counters.production ?? 4008;

        if (status === 'Approved') {
          const alreadyHasJob = s.productionJobs.some((j) => j.orderId === order.id);
          const nextOrderStatus: OrderStatus =
            autoQueueProduction && !alreadyHasJob ? 'In Production' : 'Approved';
          nextOrders = s.orders.map((o) =>
            o.id === order.id ? { ...o, status: nextOrderStatus, updatedAt: nowISO() } : o
          );

          if (autoQueueProduction && !alreadyHasJob) {
            nextPrdNum += 1;
            const newJob: ProductionJob = {
              id: makeId('prd'),
              refId: `${s.settings.referenceFormats.productionPrefix}-${nextPrdNum}`,
              orderId: order.id,
              branchId: order.branchId,
              artworkId: art.id,
              workstation: 'Sublimation Press',
              operator: 'Muthuvel Rajendran',
              quantity: order.quantity,
              checklist: [
                { id: 'c1', label: `Confirm locked artwork ${art.revision}`, done: true },
                { id: 'c2', label: 'Prepare & align blank stock', done: false },
                { id: 'c3', label: 'Print / engrave / assemble batch', done: false },
                { id: 'c4', label: 'Final QC & protective packing', done: false },
              ],
              stage: 'Queued',
              reprintReason: 'None',
              reprintCount: 0,
              materialDeducted: false,
              notes: `Auto-queued upon approval of ${art.refId}.`,
              createdAt: nowISO(),
              updatedAt: nowISO(),
            };
            nextJobs = [newJob, ...s.productionJobs];
          }
        }

        const act = appendActivity(
          s,
          'artworks',
          status,
          'ArtworkApproval',
          art.id,
          art.refId,
          `Marked ${art.refId} (${order.refId} ${art.revision}) as ${status}${lock ? ' & locked spec' : ''}.`
        );

        set({
          artworks: nextArtworks,
          orders: nextOrders,
          productionJobs: nextJobs,
          counters: { ...s.counters, production: nextPrdNum },
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      // --- PRODUCTION QUEUE ---
      createProductionJob: (payload) => {
        const s = get();
        const order = s.orders.find((o) => o.id === payload.orderId);
        if (!order) return { ok: false, error: 'Order not found.' };
        const approvedArt =
          (payload.artworkId && s.artworks.find((a) => a.id === payload.artworkId)) ||
          s.artworks.find((a) => a.orderId === order.id && a.approvalStatus === 'Approved');
        if (!approvedArt) {
          return {
            ok: false,
            error: 'An approved artwork revision is required before queueing production.',
          };
        }
        const nextNum = (s.counters.production ?? 4008) + 1;
        const job: ProductionJob = {
          id: makeId('prd'),
          refId: `${s.settings.referenceFormats.productionPrefix}-${nextNum}`,
          orderId: order.id,
          branchId: order.branchId,
          artworkId: approvedArt.id,
          workstation: payload.workstation,
          operator: payload.operator,
          quantity: order.quantity,
          checklist: [
            { id: 'c1', label: `Verify locked artwork ${approvedArt.revision}`, done: true },
            { id: 'c2', label: 'Prep blanks & workstation', done: false },
            { id: 'c3', label: 'Execute print/engrave cycle', done: false },
            { id: 'c4', label: 'QC & packing check', done: false },
          ],
          stage: 'Queued',
          reprintReason: 'None',
          reprintCount: 0,
          materialDeducted: false,
          notes: payload.notes ?? '',
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const act = appendActivity(
          s,
          'production',
          'Queued',
          'ProductionJob',
          job.id,
          job.refId,
          `Queued production job ${job.refId} for ${order.refId}.`
        );
        set({
          productionJobs: [job, ...s.productionJobs],
          orders: s.orders.map((o) =>
            o.id === order.id ? { ...o, status: 'In Production', updatedAt: nowISO() } : o
          ),
          counters: { ...s.counters, production: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: job };
      },

      updateProductionJob: (id, patch) => {
        set((s) => ({
          productionJobs: s.productionJobs.map((j) =>
            j.id === id ? { ...j, ...patch, updatedAt: nowISO() } : j
          ),
        }));
        return { ok: true };
      },

      advanceProductionStage: (id, stage) => {
        const s = get();
        const job = s.productionJobs.find((j) => j.id === id);
        if (!job) return { ok: false, error: 'Production job not found.' };
        const order = s.orders.find((o) => o.id === job.orderId);
        if (!order) return { ok: false, error: 'Linked order not found.' };

        const shouldDeduct = (stage === 'Packed' || stage === 'Completed') && !job.materialDeducted;
        let nextStockItems = s.stockItems;
        const newMovements: StockMovement[] = [];
        let nextMovNum = s.counters.movement ?? 9008;

        if (shouldDeduct) {
          const tpl = s.templates.find((t) => t.id === order.templateId);
          const stockItem = tpl
            ? s.stockItems.find((st) => st.id === tpl.defaultStockItemId)
            : undefined;
          if (stockItem) {
            const qty = job.quantity;
            const consumeFromReserved = Math.min(stockItem.reservedQty, qty);
            const consumeFromAvailable = Math.max(0, qty - consumeFromReserved);
            if (stockItem.availableQty < consumeFromAvailable) {
              return {
                ok: false,
                error: `Insufficient blank stock for ${stockItem.blankSku} (need ${qty}, available ${stockItem.availableQty + consumeFromReserved}).`,
              };
            }
            nextMovNum += 1;
            nextStockItems = s.stockItems.map((st) => {
              if (st.id !== stockItem.id) return st;
              const avail = st.availableQty - consumeFromAvailable;
              const res = st.reservedQty - consumeFromReserved;
              const sold = st.soldQty + qty;
              return {
                ...st,
                availableQty: avail,
                reservedQty: res,
                soldQty: sold,
                status: deriveStockStatus({ ...st, availableQty: avail }),
                updatedAt: nowISO(),
              };
            });
            newMovements.push({
              id: makeId('mov'),
              refId: `MOV-${nextMovNum}`,
              stockItemId: stockItem.id,
              branchId: stockItem.branchId,
              type: 'Production Consume',
              bucket: 'sold',
              qtyDelta: qty,
              relatedOrderId: order.id,
              relatedJobId: job.id,
              reason: `Deducted once on ${job.refId} reaching ${stage}`,
              performedBy: getRoleMeta(s.currentRole).userName,
              timestamp: nowISO(),
            });
          }
        }

        // Auto-create delivery record when packed if not present
        let nextDeliveries = s.deliveries;
        let nextDelNum = s.counters.delivery ?? 7006;
        let nextOrders = s.orders;

        if (stage === 'Packed' || stage === 'Completed') {
          const hasDel = s.deliveries.some((dl) => dl.orderId === order.id);
          if (!hasDel) {
            const cust = s.customers.find((c) => c.id === order.customerId);
            const inv = s.invoices.find((i) => i.orderId === order.id);
            nextDelNum += 1;
            const del: DeliveryRecord = {
              id: makeId('del'),
              refId: `${s.settings.referenceFormats.deliveryPrefix}-${nextDelNum}`,
              orderId: order.id,
              branchId: order.branchId,
              packaging: 'Protective Gift Box + Bubble Wrap',
              shippingAddress: cust?.address ?? 'Studio Counter Pickup',
              deliveryMode: 'Local Courier',
              trackingLabel: `LEO-${order.refId}-SIM`,
              invoiceId: inv?.id ?? '',
              dispatchStatus: 'Label Ready',
              notes: `Auto-created when ${job.refId} reached ${stage}.`,
              createdAt: nowISO(),
              updatedAt: nowISO(),
            };
            nextDeliveries = [del, ...s.deliveries];
          }
          if (['In Production', 'Approved'].includes(order.status)) {
            nextOrders = s.orders.map((o) =>
              o.id === order.id
                ? { ...o, status: 'Ready to Dispatch', updatedAt: nowISO() }
                : o
            );
          }
        }

        const act = appendActivity(
          s,
          'production',
          'Stage Advanced',
          'ProductionJob',
          job.id,
          job.refId,
          `Moved ${job.refId} (${order.refId}) to ${stage}${shouldDeduct ? ' & deducted stock' : ''}.`
        );

        set({
          productionJobs: s.productionJobs.map((j) =>
            j.id === id
              ? {
                  ...j,
                  stage,
                  materialDeducted: j.materialDeducted || shouldDeduct,
                  startedAt: j.startedAt ?? (stage !== 'Queued' ? nowISO() : undefined),
                  completedAt:
                    stage === 'Packed' || stage === 'Completed' ? nowISO() : j.completedAt,
                  updatedAt: nowISO(),
                }
              : j
          ),
          stockItems: nextStockItems,
          stockMovements: [...newMovements, ...s.stockMovements],
          deliveries: nextDeliveries,
          orders: nextOrders,
          counters: { ...s.counters, movement: nextMovNum, delivery: nextDelNum },
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      toggleChecklistItem: (jobId, itemId) => {
        set((s) => ({
          productionJobs: s.productionJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  checklist: j.checklist.map((c) =>
                    c.id === itemId ? { ...c, done: !c.done } : c
                  ),
                  updatedAt: nowISO(),
                }
              : j
          ),
        }));
        return { ok: true };
      },

      logReprint: (jobId, reason, note) => {
        const s = get();
        const job = s.productionJobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, error: 'Job not found.' };
        const act = appendActivity(
          s,
          'production',
          'Reprint Logged',
          'ProductionJob',
          job.id,
          job.refId,
          `Logged reprint (${reason}) on ${job.refId}.`
        );
        set({
          productionJobs: s.productionJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  reprintReason: reason,
                  reprintCount: j.reprintCount + 1,
                  stage: 'Printing',
                  notes: note ? `${j.notes}\nReprint: ${note}`.trim() : j.notes,
                  updatedAt: nowISO(),
                }
              : j
          ),
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      // --- STOCK & PURCHASING ---
      createStockItem: (payload) => {
        const s = get();
        if (!payload.material.trim() || !payload.blankSku.trim()) {
          return { ok: false, error: 'Material name and blank SKU are required.' };
        }
        const nextNum = (s.counters.stock ?? 5010) + 1;
        const nextMovNum = (s.counters.movement ?? 9008) + 1;
        const itemId = makeId('stk');
        const item: StockItem = {
          ...payload,
          id: itemId,
          refId: `${s.settings.referenceFormats.stockPrefix}-${nextNum}`,
          blankSku: payload.blankSku.trim().toUpperCase(),
          reservedQty: 0,
          damagedQty: 0,
          soldQty: 0,
          status: deriveStockStatus({
            availableQty: payload.availableQty,
            reorderLevel: payload.reorderLevel,
            status: 'In Stock',
          }),
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const mov: StockMovement = {
          id: makeId('mov'),
          refId: `MOV-${nextMovNum}`,
          stockItemId: itemId,
          branchId: item.branchId,
          type: 'Opening',
          bucket: 'available',
          qtyDelta: item.availableQty,
          reason: 'Initial stock creation',
          performedBy: getRoleMeta(s.currentRole).userName,
          timestamp: nowISO(),
        };
        set({
          stockItems: [item, ...s.stockItems],
          stockMovements: [mov, ...s.stockMovements],
          counters: { ...s.counters, stock: nextNum, movement: nextMovNum },
        });
        return { ok: true, data: item };
      },

      updateStockItem: (id, patch) => {
        set((s) => ({
          stockItems: s.stockItems.map((st) => {
            if (st.id !== id) return st;
            const merged = { ...st, ...patch, updatedAt: nowISO() };
            return { ...merged, status: deriveStockStatus(merged) };
          }),
        }));
        return { ok: true };
      },

      adjustStock: ({ stockItemId, type, bucket, qtyDelta, reason, relatedOrderId, relatedJobId }) => {
        const s = get();
        const item = s.stockItems.find((st) => st.id === stockItemId);
        if (!item) return { ok: false, error: 'Stock item not found.' };
        if (qtyDelta === 0) return { ok: false, error: 'Quantity adjustment cannot be zero.' };

        const fieldMap: Record<StockBucket, 'availableQty' | 'reservedQty' | 'damagedQty' | 'soldQty'> = {
          available: 'availableQty',
          reserved: 'reservedQty',
          damaged: 'damagedQty',
          sold: 'soldQty',
        };
        const targetField = fieldMap[bucket];
        const nextVal = item[targetField] + qtyDelta;
        if (nextVal < 0) {
          return {
            ok: false,
            error: `Cannot reduce ${bucket} stock below 0 (current: ${item[targetField]}).`,
          };
        }

        const nextMovNum = (s.counters.movement ?? 9008) + 1;
        const mov: StockMovement = {
          id: makeId('mov'),
          refId: `MOV-${nextMovNum}`,
          stockItemId: item.id,
          branchId: item.branchId,
          type,
          bucket,
          qtyDelta,
          relatedOrderId,
          relatedJobId,
          reason: reason.trim() || type,
          performedBy: getRoleMeta(s.currentRole).userName,
          timestamp: nowISO(),
        };

        const act = appendActivity(
          s,
          'stock',
          type,
          'StockItem',
          item.id,
          item.refId,
          `${type}: ${qtyDelta > 0 ? '+' : ''}${qtyDelta} ${item.unit} (${bucket}) on ${item.blankSku}.`
        );

        set({
          stockItems: s.stockItems.map((st) => {
            if (st.id !== item.id) return st;
            const updated = { ...st, [targetField]: nextVal, updatedAt: nowISO() };
            return { ...updated, status: deriveStockStatus(updated) };
          }),
          stockMovements: [mov, ...s.stockMovements],
          counters: { ...s.counters, movement: nextMovNum },
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      createPurchaseOrder: (payload) => {
        const s = get();
        if (payload.quantity < 1) return { ok: false, error: 'PO quantity must be at least 1.' };
        const nextNum = (s.counters.po ?? 6004) + 1;
        const po: PurchaseOrder = {
          id: makeId('po'),
          refId: `${s.settings.referenceFormats.poPrefix}-${nextNum}`,
          branchId: payload.branchId,
          supplierId: payload.supplierId,
          stockItemId: payload.stockItemId,
          quantity: payload.quantity,
          unitCost: payload.unitCost,
          totalCost: roundCurrency(payload.quantity * payload.unitCost),
          status: 'Ordered',
          orderedDate: todayISO(),
          notes: payload.notes,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const act = appendActivity(
          s,
          'stock',
          'PO Created',
          'PurchaseOrder',
          po.id,
          po.refId,
          `Raised ${po.refId} for ${po.quantity} units.`
        );
        set({
          purchaseOrders: [po, ...s.purchaseOrders],
          counters: { ...s.counters, po: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: po };
      },

      receivePurchaseOrder: (poId) => {
        const s = get();
        const po = s.purchaseOrders.find((p) => p.id === poId);
        if (!po) return { ok: false, error: 'Purchase order not found.' };
        if (po.status !== 'Ordered') return { ok: false, error: `PO is already ${po.status}.` };

        const item = s.stockItems.find((st) => st.id === po.stockItemId);
        if (!item) return { ok: false, error: 'Linked stock item missing.' };

        const nextMovNum = (s.counters.movement ?? 9008) + 1;
        const mov: StockMovement = {
          id: makeId('mov'),
          refId: `MOV-${nextMovNum}`,
          stockItemId: item.id,
          branchId: item.branchId,
          type: 'Purchase Receive',
          bucket: 'available',
          qtyDelta: po.quantity,
          relatedPoId: po.id,
          reason: `Received ${po.refId} (${po.quantity} ${item.unit})`,
          performedBy: getRoleMeta(s.currentRole).userName,
          timestamp: nowISO(),
        };

        const act = appendActivity(
          s,
          'stock',
          'PO Received',
          'PurchaseOrder',
          po.id,
          po.refId,
          `Received ${po.quantity} ${item.unit} of ${item.blankSku} via ${po.refId}.`
        );

        set({
          purchaseOrders: s.purchaseOrders.map((p) =>
            p.id === poId
              ? { ...p, status: 'Received', receivedDate: todayISO(), updatedAt: nowISO() }
              : p
          ),
          stockItems: s.stockItems.map((st) => {
            if (st.id !== item.id) return st;
            const avail = st.availableQty + po.quantity;
            return {
              ...st,
              availableQty: avail,
              cost: po.unitCost,
              status: deriveStockStatus({ ...st, availableQty: avail }),
              updatedAt: nowISO(),
            };
          }),
          stockMovements: [mov, ...s.stockMovements],
          counters: { ...s.counters, movement: nextMovNum },
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      cancelPurchaseOrder: (poId) => {
        set((s) => ({
          purchaseOrders: s.purchaseOrders.map((p) =>
            p.id === poId && p.status === 'Ordered'
              ? { ...p, status: 'Cancelled', updatedAt: nowISO() }
              : p
          ),
        }));
        return { ok: true };
      },

      // --- DELIVERY & BILLING ---
      createDelivery: (payload) => {
        const s = get();
        const order = s.orders.find((o) => o.id === payload.orderId);
        if (!order) return { ok: false, error: 'Order not found.' };
        const inv = s.invoices.find((i) => i.orderId === order.id);
        const nextNum = (s.counters.delivery ?? 7006) + 1;
        const del: DeliveryRecord = {
          id: makeId('del'),
          refId: `${s.settings.referenceFormats.deliveryPrefix}-${nextNum}`,
          orderId: order.id,
          branchId: order.branchId,
          packaging: payload.packaging,
          shippingAddress: payload.shippingAddress,
          deliveryMode: payload.deliveryMode,
          trackingLabel: payload.trackingLabel || `LEO-${order.refId}-SIM`,
          invoiceId: inv?.id ?? '',
          dispatchStatus: 'Label Ready',
          notes: payload.notes ?? '',
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        const act = appendActivity(
          s,
          'delivery',
          'Created',
          'DeliveryRecord',
          del.id,
          del.refId,
          `Created packing manifest ${del.refId} for ${order.refId}.`
        );
        set({
          deliveries: [del, ...s.deliveries],
          counters: { ...s.counters, delivery: nextNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: del };
      },

      updateDeliveryStatus: (id, status, trackingLabel) => {
        const s = get();
        const del = s.deliveries.find((d) => d.id === id);
        if (!del) return { ok: false, error: 'Delivery record not found.' };

        const orderStatusMap: Partial<Record<DispatchStatus, OrderStatus>> = {
          'In Transit': 'Dispatched',
          Delivered: 'Delivered',
        };
        const mappedOrderStatus = orderStatusMap[status];

        const act = appendActivity(
          s,
          'delivery',
          status,
          'DeliveryRecord',
          del.id,
          del.refId,
          `Updated ${del.refId} to ${status} (simulated shipment status).`
        );

        set({
          deliveries: s.deliveries.map((d) =>
            d.id === id
              ? {
                  ...d,
                  dispatchStatus: status,
                  trackingLabel: trackingLabel ?? d.trackingLabel,
                  dispatchedAt:
                    status === 'In Transit' || status === 'Delivered'
                      ? d.dispatchedAt ?? nowISO()
                      : d.dispatchedAt,
                  deliveredAt: status === 'Delivered' ? nowISO() : d.deliveredAt,
                  updatedAt: nowISO(),
                }
              : d
          ),
          orders: mappedOrderStatus
            ? s.orders.map((o) =>
                o.id === del.orderId ? { ...o, status: mappedOrderStatus, updatedAt: nowISO() } : o
              )
            : s.orders,
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      postInvoice: (id) => {
        const s = get();
        const inv = s.invoices.find((i) => i.id === id);
        if (!inv) return { ok: false, error: 'Invoice not found.' };
        if (inv.status !== 'Draft') return { ok: false, error: `Invoice is already ${inv.status}.` };
        set({
          invoices: s.invoices.map((i) =>
            i.id === id ? { ...i, status: 'Posted', updatedAt: nowISO() } : i
          ),
        });
        return { ok: true };
      },

      voidInvoice: (id, reason) => {
        const s = get();
        const inv = s.invoices.find((i) => i.id === id);
        if (!inv) return { ok: false, error: 'Invoice not found.' };
        const act = appendActivity(
          s,
          'delivery',
          'Invoice Voided',
          'Invoice',
          inv.id,
          inv.refId,
          `Voided ${inv.refId}: ${reason}`
        );
        set({
          invoices: s.invoices.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: 'Void',
                  notes: `${i.notes} | Voided: ${reason}`.trim(),
                  updatedAt: nowISO(),
                }
              : i
          ),
          activities: [act, ...s.activities],
        });
        return { ok: true };
      },

      recordPayment: (payload) => {
        const s = get();
        const inv = s.invoices.find((i) => i.id === payload.invoiceId);
        if (!inv) return { ok: false, error: 'Invoice not found.' };
        if (inv.status === 'Void') return { ok: false, error: 'Cannot record payment on a voided invoice.' };
        if (payload.amount <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };
        if (payload.type !== 'Refund' && payload.amount > inv.balanceAmount + 0.01) {
          return {
            ok: false,
            error: `Amount exceeds remaining balance (${inv.balanceAmount}).`,
          };
        }

        const nextPayNum = (s.counters.payment ?? 8109) + 1;
        const pay: Payment = {
          id: makeId('pay'),
          refId: `PAY-${nextPayNum}`,
          invoiceId: inv.id,
          orderId: inv.orderId,
          amount: roundCurrency(payload.amount),
          method: payload.method,
          type: payload.type,
          date: payload.date || todayISO(),
          note: payload.note || `${payload.type} recorded (demo)`,
          recordedBy: getRoleMeta(s.currentRole).userName,
          createdAt: nowISO(),
        };

        const invPayments = [pay, ...s.payments.filter((p) => p.invoiceId === inv.id)];
        const bal = computeInvoiceBalance(inv.totalAmount, invPayments);

        const act = appendActivity(
          s,
          'delivery',
          payload.type,
          'Payment',
          pay.id,
          pay.refId,
          `Recorded ${payload.type} of ₹${pay.amount} on ${inv.refId} (${payload.method}).`
        );

        set({
          payments: [pay, ...s.payments],
          invoices: s.invoices.map((i) =>
            i.id === inv.id
              ? {
                  ...i,
                  status: i.status === 'Draft' ? 'Posted' : i.status,
                  paidAmount: bal.paidAmount,
                  balanceAmount: bal.balanceAmount,
                  updatedAt: nowISO(),
                }
              : i
          ),
          orders: s.orders.map((o) =>
            o.id === inv.orderId ? { ...o, advance: bal.paidAmount, updatedAt: nowISO() } : o
          ),
          counters: { ...s.counters, payment: nextPayNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: pay };
      },

      createReturn: (payload) => {
        const s = get();
        const order = s.orders.find((o) => o.id === payload.orderId);
        if (!order) return { ok: false, error: 'Order not found.' };
        if (payload.quantity < 1) return { ok: false, error: 'Return quantity must be at least 1.' };

        const nextRetNum = (s.counters.return ?? 8202) + 1;
        let nextMovNum = s.counters.movement ?? 9008;
        const ret: ReturnRecord = {
          id: makeId('ret'),
          refId: `RET-${nextRetNum}`,
          orderId: order.id,
          customerId: order.customerId,
          stockItemId: payload.stockItemId,
          quantity: payload.quantity,
          reason: payload.reason,
          disposition: payload.disposition,
          refundAmount: roundCurrency(payload.refundAmount),
          date: todayISO(),
          status: 'Processed',
          createdAt: nowISO(),
        };

        let nextStockItems = s.stockItems;
        const newMovements: StockMovement[] = [];
        const stItem = s.stockItems.find((st) => st.id === payload.stockItemId);
        if (stItem && payload.disposition !== 'Reprint') {
          nextMovNum += 1;
          const bucket: StockBucket = payload.disposition === 'Restock' ? 'available' : 'damaged';
          const movType: StockMovementType =
            payload.disposition === 'Restock' ? 'Return Restock' : 'Damaged';
          nextStockItems = s.stockItems.map((st) => {
            if (st.id !== stItem.id) return st;
            const updated =
              bucket === 'available'
                ? { ...st, availableQty: st.availableQty + payload.quantity, updatedAt: nowISO() }
                : { ...st, damagedQty: st.damagedQty + payload.quantity, updatedAt: nowISO() };
            return { ...updated, status: deriveStockStatus(updated) };
          });
          newMovements.push({
            id: makeId('mov'),
            refId: `MOV-${nextMovNum}`,
            stockItemId: stItem.id,
            branchId: stItem.branchId,
            type: movType,
            bucket,
            qtyDelta: payload.quantity,
            relatedOrderId: order.id,
            reason: `Return ${ret.refId}: ${payload.reason}`,
            performedBy: getRoleMeta(s.currentRole).userName,
            timestamp: nowISO(),
          });
        }

        const act = appendActivity(
          s,
          'delivery',
          'Return Logged',
          'ReturnRecord',
          ret.id,
          ret.refId,
          `Processed return ${ret.refId} (${payload.disposition}) for ${order.refId}.`
        );

        set({
          returns: [ret, ...s.returns],
          stockItems: nextStockItems,
          stockMovements: [...newMovements, ...s.stockMovements],
          counters: { ...s.counters, return: nextRetNum, movement: nextMovNum },
          activities: [act, ...s.activities],
        });
        return { ok: true, data: ret };
      },

      // --- SETTINGS & DATA ---
      updateSettings: (patch) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
        })),

      updateBranch: (id, patch) =>
        set((s) => ({
          branches: s.branches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })),

      exportSnapshot: () => {
        const s = get();
        return {
          schemaVersion: SCHEMA_VERSION,
          branches: s.branches,
          customers: s.customers,
          suppliers: s.suppliers,
          templates: s.templates,
          orders: s.orders,
          artworks: s.artworks,
          productionJobs: s.productionJobs,
          stockItems: s.stockItems,
          stockMovements: s.stockMovements,
          purchaseOrders: s.purchaseOrders,
          invoices: s.invoices,
          payments: s.payments,
          deliveries: s.deliveries,
          returns: s.returns,
          activities: s.activities,
          notifications: s.notifications,
          settings: s.settings,
          counters: s.counters,
        };
      },

      importSnapshot: (data) => {
        if (!data || typeof data !== 'object') {
          return { ok: false, error: 'Invalid backup file format.' };
        }
        const snap = data as Partial<DemoDataSnapshot>;
        if (
          typeof snap.schemaVersion !== 'number' ||
          !Array.isArray(snap.templates) ||
          !Array.isArray(snap.orders) ||
          !Array.isArray(snap.stockItems) ||
          !snap.settings
        ) {
          return { ok: false, error: 'Backup JSON is missing required LEO GiftStudio collections.' };
        }
        set({
          ...createSeedData(),
          ...snap,
          schemaVersion: SCHEMA_VERSION,
        });
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', snap.settings.theme === 'dark');
        }
        return { ok: true };
      },

      resetDemoData: () => {
        const fresh = createSeedData();
        set({
          ...fresh,
          currentRole: 'studio_owner',
          activeBranchId: 'all',
        });
        if (typeof document !== 'undefined') {
          document.documentElement.classList.remove('dark');
        }
        get().pushToast({
          title: 'Demo data restored',
          description: 'All modules have been reset to the initial Tamil Nadu seed dataset.',
          variant: 'success',
        });
      },
    }),
    {
      name: 'leo_giftstudio_state_v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        branches: state.branches,
        customers: state.customers,
        suppliers: state.suppliers,
        templates: state.templates,
        orders: state.orders,
        artworks: state.artworks,
        productionJobs: state.productionJobs,
        stockItems: state.stockItems,
        stockMovements: state.stockMovements,
        purchaseOrders: state.purchaseOrders,
        invoices: state.invoices,
        payments: state.payments,
        deliveries: state.deliveries,
        returns: state.returns,
        activities: state.activities,
        notifications: state.notifications,
        settings: state.settings,
        counters: state.counters,
        currentRole: state.currentRole,
        activeBranchId: state.activeBranchId,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
