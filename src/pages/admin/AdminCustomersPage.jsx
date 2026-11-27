import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';

export default function AdminCustomersPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/users', {
        params: { search: search.trim(), role: roleFilter, limit: 50 },
      });
      setCustomers(data.customers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadCustomers, 150);
    return () => clearTimeout(t);
  }, [search, roleFilter]);

  const handleToggleActive = async (account) => {
    try {
      const { data } = await api.patch(`/auth/users/${account._id}`, {
        isActive: account.isActive === false,
      });
      setCustomers((prev) =>
        prev.map((u) => (u._id === account._id ? { ...u, isActive: data.user.isActive } : u))
      );
      addToast(`Account ${data.user.isActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Update failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#18181B]">
          Customers &amp; Staff Accounts
        </h1>
        <p className="text-sm text-zinc-600">
          Search customer accounts, review lifetime spend, and manage account access.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
        >
          <option value="">All Roles</option>
          <option value="customer">Customers</option>
          <option value="kitchen">Kitchen Staff</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">User</th>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Joined</th>
                <th className="px-5 py-3.5 font-semibold">Orders</th>
                <th className="px-5 py-3.5 font-semibold">Total Spend</th>
                <th className="px-5 py-3.5 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-400">
                    Loading accounts...
                  </td>
                </tr>
              ) : (
                customers.map((u) => (
                  <tr key={u._id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#18181B]">{u.name}</p>
                      <p className="text-xs text-zinc-500 font-mono">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-xs font-semibold text-zinc-700">
                      {u.role}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-zinc-500">
                      {formatDateTime(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 font-mono tabular-nums">{u.orderCount || 0}</td>
                    <td className="px-5 py-3.5 font-mono tabular-nums font-semibold">
                      {formatCurrency(u.totalSpent || 0)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className={`text-xs font-semibold cursor-pointer ${
                          u.isActive !== false ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {u.isActive !== false ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
