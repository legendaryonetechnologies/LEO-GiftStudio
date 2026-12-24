export type RoleId =
  | 'studio_owner'
  | 'designer'
  | 'production_operator'
  | 'dispatch_clerk'
  | 'sales_adviser';

export type ModuleKey =
  | 'dashboard'
  | 'templates'
  | 'orders'
  | 'artworks'
  | 'production'
  | 'stock'
  | 'delivery'
  | 'customers'
  | 'reports'
  | 'settings';

export type PermissionAction = 'view' | 'create' | 'edit' | 'approve' | 'archive' | 'export';

export type RolePermissions = Record<RoleId, Record<ModuleKey, PermissionAction[]>>;

export type ProductType =
  | 'Mug'
  | 'Acrylic Frame'
  | 'Wooden Plaque'
  | 'Gift Hamper'
  | 'Engraved Pen'
  | 'Tote Bag'
  | 'Photo Lamp'
  | 'Desk Organizer';

export type TemplateStatus = 'Active' | 'Draft' | 'Seasonal' | 'Archived';

export type OrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Artwork Review'
  | 'Approved'
  | 'In Production'
  | 'Ready to Dispatch'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type ArtworkStatus =
  | 'Pending Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Superseded'
  | 'Rejected';

export type ProductionStage =
  | 'Queued'
  | 'Printing'
  | 'Finishing'
  | 'QC'
  | 'Packed'
  | 'Completed';

export type WorkstationType =
  | 'Sublimation Press'
  | 'Laser Engraver'
  | 'UV Flatbed'
  | 'Gift Assembly'
  | 'QC Bench'
  | 'Packing Station';

export type ReprintReason =
  | 'None'
  | 'Colour Mismatch'
  | 'Alignment Error'
  | 'Text Typo'
  | 'Blank Defect'
  | 'Damage in Finish';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Discontinued';

export type StockMovementType =
  | 'Opening'
  | 'Purchase Receive'
  | 'Reserve'
  | 'Release Reserve'
  | 'Production Consume'
  | 'Sale Deduct'
  | 'Damaged'
  | 'Return Restock'
  | 'Adjustment';

export type StockBucket = 'available' | 'reserved' | 'damaged' | 'sold';

export type DeliveryMode =
  | 'Studio Pickup'
  | 'Local Courier'
  | 'State Express'
  | 'National Parcel';

export type DispatchStatus =
  | 'Packing'
  | 'Label Ready'
  | 'In Transit'
  | 'Delivered'
  | 'Returned';

export type InvoiceStatus = 'Draft' | 'Posted' | 'Void';

export type PaymentMethod =
  | 'UPI (Demo)'
  | 'Cash (Demo)'
  | 'Card (Demo)'
  | 'Bank Transfer (Demo)';

export type PaymentType = 'Deposit' | 'Balance' | 'Refund';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  manager: string;
  active: boolean;
}

export interface Customer {
  id: string;
  refId: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  customerType: 'Retail' | 'Corporate' | 'Wedding/Event';
  notes: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface Supplier {
  id: string;
  refId: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  leadTimeDays: number;
  category: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface ProductTemplate {
  id: string;
  refId: string;
  sku: string;
  name: string;
  productType: ProductType;
  material: string;
  dimensions: string;
  printArea: string;
  option: string;
  allowedOptions: string[];
  maxChars: number;
  supportsPhoto: boolean;
  baseCost: number;
  retailPrice: number;
  image: string; // art preset key or local data URL
  defaultStockItemId: string;
  status: TemplateStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface CustomOrder {
  id: string;
  refId: string;
  branchId: string;
  customerId: string;
  templateId: string;
  templateNameSnapshot: string;
  skuSnapshot: string;
  recipientText: string;
  uploadedReference: string; // local data URL or sample preview key
  referenceFileName: string;
  finish: string;
  quantity: number;
  deadline: string; // YYYY-MM-DD
  advance: number;
  unitPriceSnapshot: number;
  discountAmount: number;
  taxRateSnapshot: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: OrderStatus;
  priority: 'Normal' | 'Rush' | 'Corporate Bulk';
  assignedTo: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface ArtworkApproval {
  id: string;
  refId: string;
  orderId: string;
  revision: string;
  revisionNumber: number;
  localPreviewFile: string; // data URL or preview key
  previewFileName: string;
  comments: string;
  date: string;
  approvalStatus: ArtworkStatus;
  lockedSpec: boolean;
  reviewerName: string;
  recipientTextSnapshot: string;
  finishSnapshot: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ProductionJob {
  id: string;
  refId: string;
  orderId: string;
  branchId: string;
  artworkId: string;
  workstation: WorkstationType;
  operator: string;
  quantity: number;
  checklist: ChecklistItem[];
  stage: ProductionStage;
  reprintReason: ReprintReason;
  reprintCount: number;
  materialDeducted: boolean;
  notes: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface StockItem {
  id: string;
  refId: string;
  branchId: string;
  material: string;
  blankSku: string;
  supplierId: string;
  availableQty: number;
  reservedQty: number;
  damagedQty: number;
  soldQty: number;
  unit: string;
  cost: number;
  reorderLevel: number;
  status: StockStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface StockMovement {
  id: string;
  refId: string;
  stockItemId: string;
  branchId: string;
  type: StockMovementType;
  bucket: StockBucket;
  qtyDelta: number; // positive or negative
  relatedOrderId?: string;
  relatedJobId?: string;
  relatedPoId?: string;
  reason: string;
  performedBy: string;
  timestamp: string;
}

export interface PurchaseOrder {
  id: string;
  refId: string;
  branchId: string;
  supplierId: string;
  stockItemId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  status: 'Ordered' | 'Received' | 'Cancelled';
  orderedDate: string;
  receivedDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  sku: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  refId: string;
  orderId: string;
  customerId: string;
  branchId: string;
  status: InvoiceStatus;
  lines: InvoiceLine[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  issuedDate: string;
  dueDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  refId: string;
  invoiceId: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  type: PaymentType;
  date: string;
  note: string;
  recordedBy: string;
  createdAt: string;
}

export interface DeliveryRecord {
  id: string;
  refId: string;
  orderId: string;
  branchId: string;
  packaging: string;
  shippingAddress: string;
  deliveryMode: DeliveryMode;
  trackingLabel: string;
  invoiceId: string;
  dispatchStatus: DispatchStatus;
  dispatchedAt?: string;
  deliveredAt?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface ReturnRecord {
  id: string;
  refId: string;
  orderId: string;
  customerId: string;
  stockItemId: string;
  quantity: number;
  reason: string;
  disposition: 'Restock' | 'Damaged' | 'Reprint';
  refundAmount: number;
  date: string;
  status: 'Logged' | 'Processed';
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: RoleId;
  module: ModuleKey;
  action: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  summary: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'danger' | 'success';
  link: string;
  read: boolean;
  timestamp: string;
}

export interface ReferenceFormats {
  templatePrefix: string;
  orderPrefix: string;
  artworkPrefix: string;
  productionPrefix: string;
  stockPrefix: string;
  poPrefix: string;
  deliveryPrefix: string;
  invoicePrefix: string;
  customerPrefix: string;
  supplierPrefix: string;
}

export interface AppSettings {
  businessName: string;
  legalName: string;
  gstinDemo: string;
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  defaultTaxRate: number;
  maxDiscountPercent: number;
  minDepositPercent: number;
  currency: 'INR';
  dateFormat: 'DD/MM/YYYY' | 'DD MMM YYYY' | 'YYYY-MM-DD';
  language: 'en-IN' | 'ta-IN';
  operatingHours: string;
  weeklyOff: string;
  holidays: string[];
  theme: 'light' | 'dark';
  referenceFormats: ReferenceFormats;
  lowStockAlerts: boolean;
  artworkAlerts: boolean;
  dispatchAlerts: boolean;
}

export interface DemoDataSnapshot {
  schemaVersion: number;
  branches: Branch[];
  customers: Customer[];
  suppliers: Supplier[];
  templates: ProductTemplate[];
  orders: CustomOrder[];
  artworks: ArtworkApproval[];
  productionJobs: ProductionJob[];
  stockItems: StockItem[];
  stockMovements: StockMovement[];
  purchaseOrders: PurchaseOrder[];
  invoices: Invoice[];
  payments: Payment[];
  deliveries: DeliveryRecord[];
  returns: ReturnRecord[];
  activities: ActivityEntry[];
  notifications: AppNotification[];
  settings: AppSettings;
  counters: Record<string, number>;
}
