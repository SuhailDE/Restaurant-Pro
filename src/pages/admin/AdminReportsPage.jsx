import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../services/api.js';
import { exportRowsToCsv, formatCurrency } from '../../utils/formatters.js';

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('daily');
  const [salesSeries, setSalesSeries] = useState([]);
  const [categories, setCategories] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    (async () => {
      const [salesRes, popRes, statsRes] = await Promise.all([
        api.get('/dashboard/sales', { params: { period } }),
        api.get('/dashboard/popular-foods'),
        api.get('/dashboard/stats'),
      ]);
      setSalesSeries(salesRes.data.salesSeries || []);
      setCategories(salesRes.data.bestSellingCategories || []);
      setPopularFoods(popRes.data.popularFoods || []);
      setStats(statsRes.data.stats);
    })();
  }, [period]);

  const handleExportSalesCsv = () => {
    exportRowsToCsv(
      `restaurantpro-sales-${period}.csv`,
      salesSeries.map((s) => ({
        Period: s.label,
        Orders: s.orders,
        RevenueUSD: s.revenue,
      }))
    );
  };

  const handleExportFoodsCsv = () => {
    exportRowsToCsv(
      'restaurantpro-popular-dishes.csv',
      popularFoods.map((f) => ({
        Dish: f.name,
        Category: f.category?.name || '',
        PriceUSD: f.price,
        UnitsSold: f.orderCount,
        EstimatedRevenueUSD: f.estimatedRevenue,
        Rating: f.rating,
      }))
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B]">
            Sales Reports &amp; Exports
          </h1>
          <p className="text-sm text-zinc-600">
            Analyze daily, weekly, and monthly revenue alongside category performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-zinc-200 rounded-lg p-1">
            {['daily', 'weekly', 'monthly'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-semibold capitalize rounded-md cursor-pointer ${
                  period === p ? 'bg-[#18181B] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportSalesCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Sales CSV
          </button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <p className="text-xs text-zinc-500">Total Revenue</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] mt-1">
              {formatCurrency(stats.totalRevenue)}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <p className="text-xs text-zinc-500">Best-Selling Category</p>
            <p className="text-xl font-bold text-[#18181B] mt-1">
              {categories[0]?.name || '—'}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <p className="text-xs text-zinc-500">Top Dish</p>
            <p className="text-xl font-bold text-[#18181B] mt-1 truncate">
              {popularFoods[0]?.name || '—'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#18181B] mb-4 capitalize">
            {period} Sales Revenue
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#71717A' }} />
                <YAxis tick={{ fontSize: 12, fill: '#71717A' }} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} />
                <Bar dataKey="revenue" fill="#EA580C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#18181B] mb-4">
            Best-Selling Categories
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#71717A' }} />
                <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11, fill: '#27272A' }} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} />
                <Bar dataKey="revenue" fill="#18181B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Popular Dishes Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#18181B]">Top Performing Dishes</h2>
          <button
            type="button"
            onClick={handleExportFoodsCsv}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Dishes CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Dish</th>
                <th className="px-6 py-3 font-semibold">Category</th>
                <th className="px-6 py-3 font-semibold">Price</th>
                <th className="px-6 py-3 font-semibold">Orders</th>
                <th className="px-6 py-3 font-semibold text-right">Est. Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {popularFoods.map((dish) => (
                <tr key={dish._id}>
                  <td className="px-6 py-3.5 font-semibold text-[#18181B]">{dish.name}</td>
                  <td className="px-6 py-3.5 text-zinc-600">{dish.category?.name || '—'}</td>
                  <td className="px-6 py-3.5 font-mono tabular-nums">
                    {formatCurrency(dish.price)}
                  </td>
                  <td className="px-6 py-3.5 font-mono tabular-nums">{dish.orderCount}</td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold">
                    {formatCurrency(dish.estimatedRevenue)}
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
