import type { ModuleKey, PermissionAction, RoleId, RolePermissions } from '@/types';

export interface RoleMeta {
  id: RoleId;
  label: string;
  shortLabel: string;
  userName: string;
  email: string;
  description: string;
  colorClass: string;
}

export const ROLES: RoleMeta[] = [
  {
    id: 'studio_owner',
    label: 'Studio Owner',
    shortLabel: 'Owner',
    userName: 'Ananya Sundaram',
    email: 'ananya@leogiftstudio.demo',
    description: 'Full studio access across templates, orders, artwork approvals, production, stock, billing, reports, and settings.',
    colorClass: 'bg-burgundy-800 text-white',
  },
  {
    id: 'designer',
    label: 'Designer',
    shortLabel: 'Designer',
    userName: 'Karthik Subramanian',
    email: 'karthik@leogiftstudio.demo',
    description: 'Manages templates, artwork revisions, proof previews, and approval workflows.',
    colorClass: 'bg-coral-500 text-white',
  },
  {
    id: 'production_operator',
    label: 'Production Operator',
    shortLabel: 'Production',
    userName: 'Muthuvel Rajendran',
    email: 'muthuvel@leogiftstudio.demo',
    description: 'Runs the production queue, workstation checklists, reprints, QC checks, and stock deductions.',
    colorClass: 'bg-amber-600 text-white',
  },
  {
    id: 'dispatch_clerk',
    label: 'Dispatch Clerk',
    shortLabel: 'Dispatch',
    userName: 'Priya Venkatesh',
    email: 'priya@leogiftstudio.demo',
    description: 'Handles packing manifests, printable labels, simulated shipments, returns, and balance tracking.',
    colorClass: 'bg-teal-700 text-white',
  },
  {
    id: 'sales_adviser',
    label: 'Sales Adviser',
    shortLabel: 'Sales',
    userName: 'Divya Natarajan',
    email: 'divya@leogiftstudio.demo',
    description: 'Builds custom orders, looks up items, manages customer profiles, deposits, and quotes.',
    colorClass: 'bg-rose-600 text-white',
  },
];

const ALL: PermissionAction[] = ['view', 'create', 'edit', 'approve', 'archive', 'export'];

export const ROLE_PERMISSIONS: RolePermissions = {
  studio_owner: {
    dashboard: ALL,
    templates: ALL,
    orders: ALL,
    artworks: ALL,
    production: ALL,
    stock: ALL,
    delivery: ALL,
    customers: ALL,
    reports: ALL,
    settings: ALL,
  },
  designer: {
    dashboard: ['view'],
    templates: ['view', 'create', 'edit', 'export'],
    orders: ['view'],
    artworks: ['view', 'create', 'edit', 'approve', 'export'],
    production: ['view'],
    stock: ['view'],
    delivery: ['view'],
    customers: ['view'],
    reports: ['view'],
    settings: ['view'],
  },
  production_operator: {
    dashboard: ['view'],
    templates: ['view'],
    orders: ['view'],
    artworks: ['view'],
    production: ['view', 'create', 'edit', 'approve', 'export'],
    stock: ['view', 'edit'],
    delivery: ['view'],
    customers: ['view'],
    reports: ['view'],
    settings: ['view'],
  },
  dispatch_clerk: {
    dashboard: ['view'],
    templates: ['view'],
    orders: ['view', 'edit'],
    artworks: ['view'],
    production: ['view'],
    stock: ['view', 'edit'],
    delivery: ['view', 'create', 'edit', 'approve', 'export'],
    customers: ['view'],
    reports: ['view', 'export'],
    settings: ['view'],
  },
  sales_adviser: {
    dashboard: ['view'],
    templates: ['view'],
    orders: ['view', 'create', 'edit', 'export'],
    artworks: ['view', 'create'],
    production: ['view'],
    stock: ['view'],
    delivery: ['view'],
    customers: ['view', 'create', 'edit', 'export'],
    reports: ['view'],
    settings: ['view'],
  },
};

export function hasPermission(
  role: RoleId,
  module: ModuleKey,
  action: PermissionAction
): boolean {
  return ROLE_PERMISSIONS[role]?.[module]?.includes(action) ?? false;
}

export function getRoleMeta(role: RoleId): RoleMeta {
  return ROLES.find((r) => r.id === role) ?? ROLES[0];
}
