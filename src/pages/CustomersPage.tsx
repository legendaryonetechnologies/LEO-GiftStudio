import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Plus, Search, Users } from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { hasPermission } from '@/lib/permissions';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { formatINR } from '@/lib/utils';

export function CustomersPage() {
  const [params] = useSearchParams();
  const customers = useStudioStore((s) => s.customers);
  const suppliers = useStudioStore((s) => s.suppliers);
  const orders = useStudioStore((s) => s.orders);
  const purchaseOrders = useStudioStore((s) => s.purchaseOrders);
  const currentRole = useStudioStore((s) => s.currentRole);
  const createCustomer = useStudioStore((s) => s.createCustomer);
  const pushToast = useStudioStore((s) => s.pushToast);

  const canCreate = hasPermission(currentRole, 'customers', 'create');

  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Chennai');
  const [address, setAddress] = useState('');
  const [customerType, setCustomerType] = useState<'Retail' | 'Corporate' | 'Wedding/Event'>('Retail');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !c.archived &&
        (!q || `${c.refId} ${c.name} ${c.phone} ${c.city} ${c.customerType}`.toLowerCase().includes(q))
    );
  }, [customers, search]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !s.archived &&
        (!q || `${s.refId} ${s.name} ${s.city} ${s.category}`.toLowerCase().includes(q))
    );
  }, [suppliers, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createCustomer({
      name,
      phone,
      email,
      city,
      address,
      customerType,
      notes: '',
    });
    if (!res.ok) {
      pushToast({ title: res.error ?? 'Failed', variant: 'error' });
      return;
    }
    pushToast({ title: `Added customer ${res.data?.name}`, variant: 'success' });
    setModalOpen(false);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
  };

  return (
    <div>
      <PageHeader
        title="Customers & Suppliers"
        description="Track client order history, lifetime spend, and blank-material supplier lead times."
        actions={
          canCreate && tab === 'customers' ? (
            <button type="button" onClick={() => setModalOpen(true)} className="btn-coral">
              <Plus className="h-4 w-4" />
              Add Customer
            </button>
          ) : undefined
        }
      />

      <div className="flex items-center gap-2 mb-4 border-b border-cream-200 dark:border-[#44222f]">
        <button
          type="button"
          onClick={() => setTab('customers')}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 ${
            tab === 'customers'
              ? 'border-coral-500 text-burgundy-950 dark:text-cream-50'
              : 'border-transparent text-burgundy-600/80'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Customers ({customers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('suppliers')}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 ${
            tab === 'suppliers'
              ? 'border-coral-500 text-burgundy-950 dark:text-cream-50'
              : 'border-transparent text-burgundy-600/80'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          Suppliers ({suppliers.length})
        </button>
      </div>

      <div className="studio-card p-3.5 mb-4 max-w-sm">
        <div className="relative">
          <Search className="h-4 w-4 text-burgundy-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${tab}…`}
            className="studio-input pl-9"
          />
        </div>
      </div>

      {tab === 'customers' ? (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Total Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredCustomers.map((c) => {
                  const custOrders = orders.filter((o) => o.customerId === c.id && o.status !== 'Cancelled');
                  const spend = custOrders.reduce((s, o) => s + o.totalAmount, 0);
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono text-xs">{c.refId}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold">{c.name}</div>
                        <div className="text-[11px] opacity-70">{c.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{c.customerType}</td>
                      <td className="px-4 py-3 text-xs font-mono">{c.phone}</td>
                      <td className="px-4 py-3 text-xs">{c.city}</td>
                      <td className="px-4 py-3 text-xs text-right font-semibold">{custOrders.length}</td>
                      <td className="px-4 py-3 text-xs text-right font-bold">{formatINR(spend)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="studio-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 dark:bg-[#2b151e] border-b border-cream-200 dark:border-[#44222f]">
                <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-burgundy-700 dark:text-cream-200">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3 text-right">Lead Time</th>
                  <th className="px-4 py-3 text-right">POs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100 dark:divide-[#3a1d28]">
                {filteredSuppliers.map((sup) => (
                  <tr key={sup.id}>
                    <td className="px-4 py-3 font-mono text-xs">{sup.refId}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{sup.name}</td>
                    <td className="px-4 py-3 text-xs">{sup.category}</td>
                    <td className="px-4 py-3 text-xs">
                      <div>{sup.contactPerson}</div>
                      <div className="font-mono text-[11px] opacity-70">{sup.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{sup.city}</td>
                    <td className="px-4 py-3 text-xs text-right">{sup.leadTimeDays} days</td>
                    <td className="px-4 py-3 text-xs text-right font-semibold">
                      {purchaseOrders.filter((p) => p.supplierId === sup.id).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Customer"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="cust-form" className="btn-coral">
              Save Customer
            </button>
          </>
        }
      >
        <form id="cust-form" onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="studio-label">Full Name *</label>
            <input className="studio-input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="studio-label">Phone *</label>
            <input className="studio-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div>
            <label className="studio-label">Email</label>
            <input type="email" className="studio-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="studio-label">City</label>
              <input className="studio-input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label className="studio-label">Type</label>
              <select
                className="studio-input"
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value as 'Retail' | 'Corporate' | 'Wedding/Event')}
              >
                <option value="Retail">Retail</option>
                <option value="Corporate">Corporate</option>
                <option value="Wedding/Event">Wedding/Event</option>
              </select>
            </div>
          </div>
          <div>
            <label className="studio-label">Shipping Address</label>
            <textarea rows={2} className="studio-input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
