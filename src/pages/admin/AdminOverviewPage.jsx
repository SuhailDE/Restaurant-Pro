import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatusText from '../../components/common/StatusText.jsx';
import api from '../../services/api.js';
import { getSocket } from '../../services/socket.js';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [salesSeries, setSalesSeries] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    try {
      const [statsRes, salesRes, popRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/sales', { params: { period: 'daily' } }),
        api.get('/dashboard/popular-foods'),
      ]);
      setStats(statsRes.data.stats);
      setRecentOrders(statsRes.data.recentOrders || []);
      setSalesSeries(salesRes.data.salesSeries || []);
      setPopularFoods(popRes.data.popularFoods || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    const socket = getSocket();
    const refresh = () => loadOverview();
    socket.on('order:created', refresh);
    socket.on('order:statusUpdated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:statusUpdated', refresh);
    };
  }, []);

  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-zinc-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const kpis = [
    { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue) },
    { label: 'Total Orders', value: stats.totalOrders },
    { label: 'Active / Pending Orders', value: stats.pendingOrders },
    { label: 'Completed Orders', value: stats.completedOrders },
    { label: 'Total Customers', value: stats.totalCustomers },
    { label: 'Menu Items', value: stats.totalFoodItems },
    { label: 'Reservations', value: stats.totalReservations },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B]">
          Operations Overview
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Live revenue, order throughput, reservations, and kitchen performance.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-zinc-500">{kpi.label}</span>
            <span className="mt-2 text-xl font-bold font-mono tabular-nums text-[#18181B]">
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {/* Charts & Popular Foods Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-[#18181B] font-sans">
                Daily Revenue Trend
              </h2>
              <p className="text-xs text-zinc-500">Completed &amp; active order volume</p>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-[#EA580C] hover:underline">
              Full Reports
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesSeries}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA580C" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#71717A' }} />
                <YAxis tick={{ fontSize: 12, fill: '#71717A' }} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E4E4E7', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#EA580C"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#18181B] font-sans">Popular Dishes</h2>
            <Link to="/admin/foods" className="text-xs font-semibold text-[#EA580C] hover:underline">
              Manage
            </Link>
          </div>
          <ul className="divide-y divide-zinc-100">
            {popularFoods.slice(0, 5).map((dish, i) => (
              <li key={dish._id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#18181B] truncate">
                    <span className="font-mono text-xs text-zinc-400 mr-2">0{i + 1}.</span>
                    {dish.name}
                  </p>
                  <p className="text-xs text-zinc-500 font-mono tabular-nums">
                    {dish.orderCount || 0} sold
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#18181B] shrink-0">
                  {formatCurrency(dish.estimatedRevenue)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#18181B] font-sans">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-[#EA580C] hover:underline">
            View All Orders
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Order</th>
                <th className="px-6 py-3 font-semibold">Customer</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Payment</th>
                <th className="px-6 py-3 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {recentOrders.map((ord) => (
                <tr key={ord._id} className="hover:bg-zinc-50/60">
                  <td className="px-6 py-3.5 font-mono font-semibold text-[#18181B]">
                    {ord.orderNumber}
                  </td>
                  <td className="px-6 py-3.5 text-zinc-700">{ord.user?.name || 'Guest'}</td>
                  <td className="px-6 py-3.5 font-mono text-xs text-zinc-500">
                    {formatDateTime(ord.createdAt)}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusText status={ord.orderStatus} />
                  </td>
                  <td className="px-6 py-3.5 text-xs uppercase font-mono text-zinc-600">
                    {ord.paymentMethod} · {ord.paymentStatus}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#18181B]">
                    {formatCurrency(ord.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
