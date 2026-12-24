import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  Printer,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { getRoleMeta, hasPermission, ROLES } from '@/lib/permissions';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { cn, formatDateTime, formatINR } from '@/lib/utils';
import type { ModuleKey } from '@/types';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  module: ModuleKey;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Studio',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard' },
      { to: '/templates', label: 'Product Templates', icon: Gift, module: 'templates' },
      { to: '/orders', label: 'Custom Orders', icon: ShoppingBag, module: 'orders' },
      { to: '/artworks', label: 'Artwork Approvals', icon: Palette, module: 'artworks' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/production', label: 'Production Queue', icon: Printer, module: 'production' },
      { to: '/stock', label: 'Stock & Purchasing', icon: Boxes, module: 'stock' },
      { to: '/delivery', label: 'Delivery & Billing', icon: Truck, module: 'delivery' },
      { to: '/customers', label: 'Customers & Suppliers', icon: Users, module: 'customers' },
    ],
  },
  {
    label: 'Insights & Admin',
    items: [
      { to: '/reports', label: 'Report Center', icon: BarChart3, module: 'reports' },
      { to: '/settings', label: 'Settings', icon: Settings, module: 'settings' },
    ],
  },
];

const ROUTE_LABELS: Record<string, string> = {
  '': 'Dashboard',
  templates: 'Product Templates',
  orders: 'Custom Order Builder',
  artworks: 'Artwork Approvals',
  production: 'Production Queue',
  stock: 'Stock & Purchasing',
  delivery: 'Delivery & Billing',
  customers: 'Customers & Suppliers',
  reports: 'Report Center',
  settings: 'Settings',
};

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const currentRole = useStudioStore((s) => s.currentRole);
  const setRole = useStudioStore((s) => s.setRole);
  const branches = useStudioStore((s) => s.branches);
  const activeBranchId = useStudioStore((s) => s.activeBranchId);
  const setActiveBranch = useStudioStore((s) => s.setActiveBranch);
  const sidebarCollapsed = useStudioStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useStudioStore((s) => s.toggleSidebar);
  const settings = useStudioStore((s) => s.settings);
  const setTheme = useStudioStore((s) => s.setTheme);
  const notifications = useStudioStore((s) => s.notifications);
  const markNotificationRead = useStudioStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useStudioStore((s) => s.markAllNotificationsRead);

  // For global quick lookup
  const orders = useStudioStore((s) => s.orders);
  const templates = useStudioStore((s) => s.templates);
  const customers = useStudioStore((s) => s.customers);
  const stockItems = useStudioStore((s) => s.stockItems);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const roleMeta = getRoleMeta(currentRole);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; label: string; sub: string; to: string }[] = [];

    for (const o of orders) {
      if (
        o.refId.toLowerCase().includes(q) ||
        o.recipientText.toLowerCase().includes(q) ||
        o.skuSnapshot.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Order',
          label: `${o.refId} — ${o.templateNameSnapshot}`,
          sub: `${o.status} · ${formatINR(o.totalAmount)}`,
          to: `/orders?search=${encodeURIComponent(o.refId)}`,
        });
      }
    }
    for (const t of templates) {
      if (t.sku.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)) {
        results.push({
          type: 'Template',
          label: `${t.sku} — ${t.name}`,
          sub: `${t.productType} · ${formatINR(t.retailPrice)}`,
          to: `/templates?search=${encodeURIComponent(t.sku)}`,
        });
      }
    }
    for (const c of customers) {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.refId.toLowerCase().includes(q)) {
        results.push({
          type: 'Customer',
          label: `${c.name} (${c.refId})`,
          sub: `${c.city} · ${c.phone}`,
          to: `/customers?search=${encodeURIComponent(c.name)}`,
        });
      }
    }
    for (const st of stockItems) {
      if (st.blankSku.toLowerCase().includes(q) || st.material.toLowerCase().includes(q)) {
        results.push({
          type: 'Stock',
          label: `${st.blankSku} — ${st.material}`,
          sub: `${st.availableQty} ${st.unit} available · ${st.status}`,
          to: `/stock?search=${encodeURIComponent(st.blankSku)}`,
        });
      }
    }
    return results.slice(0, 8);
  }, [query, orders, templates, customers, stockItems]);

  const pathSeg = location.pathname.replace(/^\//, '').split('/')[0] ?? '';
  const currentLabel = ROUTE_LABELS[pathSeg] ?? 'Workspace';

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) =>
          hasPermission(currentRole, item.module, 'view')
        );
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.label}>
            {(!sidebarCollapsed || isMobile) && (
              <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cream-200/55">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const active =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={sidebarCollapsed && !isMobile ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-coral-500 text-white shadow-sm'
                        : 'text-cream-100/85 hover:bg-white/10 hover:text-white',
                      sidebarCollapsed && !isMobile && 'justify-center px-2'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!sidebarCollapsed || isMobile) && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="h-screen overflow-hidden flex bg-cream-50 dark:bg-[#170b10]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-burgundy-900 dark:bg-[#1f0c14] text-cream-50 border-r border-burgundy-800/80 dark:border-[#3c1a27] shrink-0 transition-all duration-200 h-full no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="min-w-0">
            <BrandLogo compact={sidebarCollapsed} invertText />
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'rounded-lg p-1.5 text-cream-200/75 hover:text-white hover:bg-white/10 transition-colors',
              sidebarCollapsed && 'hidden'
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            className="mx-auto mt-2 rounded-lg p-1.5 text-cream-200/75 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {renderNavLinks(false)}

        <div className="p-3 border-t border-white/10">
          {!sidebarCollapsed ? (
            <div className="rounded-lg bg-white/5 px-3 py-2 text-[11px] text-cream-200/80">
              <div className="font-semibold text-cream-50">Frontend Demo Mode</div>
              <div className="opacity-75 mt-0.5">Local browser storage · No server</div>
            </div>
          ) : (
            <div className="text-[10px] text-center text-cream-200/70 font-semibold">DEMO</div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-burgundy-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-burgundy-900 text-cream-50 flex flex-col h-full shadow-elevated">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <BrandLogo invertText />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-cream-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto overflow-x-hidden">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#221017]/95 backdrop-blur border-b border-cream-200 dark:border-[#44222f] px-3 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-burgundy-900 dark:text-cream-100 hover:bg-cream-200 dark:hover:bg-[#3a1d28]"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumb */}
            <div className="hidden md:flex items-center gap-1.5 text-xs text-burgundy-600/80 dark:text-cream-300/75 whitespace-nowrap">
              <Link to="/" className="hover:text-coral-600 font-medium">
                LEO GiftStudio
              </Link>
              {pathSeg && (
                <>
                  <span>/</span>
                  <span className="font-semibold text-burgundy-950 dark:text-cream-50">
                    {currentLabel}
                  </span>
                </>
              )}
            </div>

            {/* Global Counter Search */}
            <div ref={searchRef} className="relative flex-1 max-w-md ml-0 md:ml-3">
              <Search className="h-4 w-4 text-burgundy-400 dark:text-cream-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Quick lookup: order, SKU, customer, stock…"
                aria-label="Global quick lookup"
                className="w-full rounded-lg border border-cream-300 dark:border-[#4e2a38] bg-cream-50/70 dark:bg-[#170b10] pl-9 pr-3 py-1.5 text-sm text-burgundy-950 dark:text-cream-100 placeholder:text-burgundy-500/60 focus:border-coral-500 focus:ring-2 focus:ring-coral-500/20 focus:outline-none"
              />
              {searchFocused && query.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-cream-200 dark:border-[#44222f] bg-white dark:bg-[#221017] shadow-elevated overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="p-3 text-xs text-burgundy-600 dark:text-cream-300">
                      No matching orders, templates, customers, or stock items.
                    </div>
                  ) : (
                    <ul className="divide-y divide-cream-100 dark:divide-[#3a1d28] max-h-80 overflow-y-auto">
                      {searchResults.map((r, i) => (
                        <li key={`${r.type}-${i}`}>
                          <button
                            type="button"
                            onClick={() => {
                              navigate(r.to);
                              setSearchFocused(false);
                              setQuery('');
                            }}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-cream-100 dark:hover:bg-[#2f1720] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-burgundy-950 dark:text-cream-50 truncate">
                                {r.label}
                              </div>
                              <div className="text-[11px] text-burgundy-600/80 dark:text-cream-300/75 truncate">
                                {r.sub}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-coral-50 text-coral-700 dark:bg-coral-950/60 dark:text-coral-300 shrink-0">
                              {r.type}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Branch Switcher */}
            <select
              value={activeBranchId}
              onChange={(e) => setActiveBranch(e.target.value)}
              aria-label="Filter active branch"
              className="hidden sm:block rounded-lg border border-cream-300 dark:border-[#4e2a38] bg-cream-50 dark:bg-[#170b10] px-2.5 py-1.5 text-xs font-medium text-burgundy-900 dark:text-cream-100 focus:border-coral-500 focus:outline-none"
            >
              <option value="all">All Branches (3)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.city} ({b.code})
                </option>
              ))}
            </select>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle light or dark theme"
              className="rounded-lg p-2 text-burgundy-800 dark:text-cream-200 hover:bg-cream-200/70 dark:hover:bg-[#3a1d28] transition-colors"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Open notifications"
                className="relative rounded-lg p-2 text-burgundy-800 dark:text-cream-200 hover:bg-cream-200/70 dark:hover:bg-[#3a1d28] transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-[16px] rounded-full bg-coral-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] rounded-xl border border-cream-200 dark:border-[#44222f] bg-white dark:bg-[#221017] shadow-elevated z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-cream-200 dark:border-[#44222f] flex items-center justify-between bg-cream-50 dark:bg-[#2b151e]">
                    <span className="text-xs font-bold text-burgundy-950 dark:text-cream-50">
                      Studio Alerts ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-coral-600 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-cream-100 dark:divide-[#3a1d28]">
                    {notifications.slice(0, 8).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(n.link);
                        }}
                        className={cn(
                          'w-full text-left px-4 py-2.5 hover:bg-cream-50 dark:hover:bg-[#2b151e] transition-colors',
                          !n.read && 'bg-coral-50/40 dark:bg-coral-950/20'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-burgundy-950 dark:text-cream-50">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span className="h-2 w-2 rounded-full bg-coral-500 shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-[11px] text-burgundy-700/80 dark:text-cream-300/75 mt-0.5">
                          {n.message}
                        </p>
                        <div className="text-[10px] text-burgundy-500/70 dark:text-cream-400/60 mt-1">
                          {formatDateTime(n.timestamp)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Role / Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Open role switcher and profile menu"
                className="flex items-center gap-2 rounded-lg border border-cream-200 dark:border-[#4e2a38] bg-cream-50/80 dark:bg-[#2b151e] hover:bg-cream-100 dark:hover:bg-[#361b26] px-2.5 py-1.5 transition-colors"
              >
                <span
                  className={cn(
                    'h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0',
                    roleMeta.colorClass
                  )}
                >
                  {roleMeta.userName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-burgundy-950 dark:text-cream-50">
                    {roleMeta.shortLabel}
                  </div>
                  <div className="text-[10px] text-burgundy-600/80 dark:text-cream-300/75">
                    {roleMeta.userName.split(' ')[0]}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-burgundy-500" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-cream-200 dark:border-[#44222f] bg-white dark:bg-[#221017] shadow-elevated z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-cream-200 dark:border-[#44222f] bg-cream-50 dark:bg-[#2b151e]">
                    <div className="text-xs font-bold text-burgundy-950 dark:text-cream-50">
                      Switch Demo Persona
                    </div>
                    <div className="text-[10px] text-burgundy-700/75 dark:text-cream-300/75 mt-0.5">
                      Frontend role simulation only — not production security.
                    </div>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    {ROLES.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setRole(r.id);
                          setProfileOpen(false);
                        }}
                        className={cn(
                          'w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between gap-2',
                          currentRole === r.id
                            ? 'bg-coral-50 dark:bg-coral-950/40 text-coral-800 dark:text-coral-200'
                            : 'hover:bg-cream-100 dark:hover:bg-[#2f1720] text-burgundy-900 dark:text-cream-100'
                        )}
                      >
                        <div>
                          <div className="text-xs font-semibold">{r.label}</div>
                          <div className="text-[10px] opacity-75">{r.userName}</div>
                        </div>
                        {currentRole === r.id && (
                          <span className="text-[10px] font-bold uppercase text-coral-600 dark:text-coral-300">
                            Active
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-5 w-full">{children}</main>

        {/* Subtle Footer */}
        <footer className="px-6 py-3 border-t border-cream-200 dark:border-[#3c1a27] text-[11px] text-burgundy-600/75 dark:text-cream-300/65 flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            LEO GiftStudio · Demo workspace using local browser data (all payments & shipments are simulated)
          </span>
          <span>
            Powered by{' '}
            <a
              href="https://www.legendaryone.in"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-burgundy-800 dark:text-coral-300 hover:underline"
            >
              Legendary One
            </a>{' '}
            — Where Innovation Meets Excellence
          </span>
        </footer>
      </div>

      <ToastContainer />
    </div>
  );
}
