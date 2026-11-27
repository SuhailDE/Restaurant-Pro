import { Check, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';

export default function AdminReservationsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [newTableNum, setNewTableNum] = useState('');
  const [newTableCap, setNewTableCap] = useState(4);
  const [newTableSection, setNewTableSection] = useState('Main Dining Room');

  const loadAll = async () => {
    const [resData, tabData] = await Promise.all([
      api.get('/reservations', { params: { status: statusFilter, limit: 50 } }),
      api.get('/reservations/tables'),
    ]);
    setReservations(resData.data.reservations || []);
    setTables(tabData.data.tables || []);
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleStatusUpdate = async (id, status, tableNumber) => {
    try {
      const { data } = await api.patch(`/reservations/${id}/status`, { status, tableNumber });
      setReservations((prev) => prev.map((r) => (r._id === id ? data.reservation : r)));
      addToast(`Reservation updated to ${status}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Update failed'), 'error');
    }
  };

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/reservations/tables', {
        tableNumber: newTableNum,
        capacity: Number(newTableCap),
        section: newTableSection,
      });
      setTables((prev) => [...prev, data.table]);
      setNewTableNum('');
      addToast(`Table ${data.table.tableNumber} added`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not add table'), 'error');
    }
  };

  const handleDeleteTable = async (id) => {
    try {
      await api.delete(`/reservations/tables/${id}`);
      setTables((prev) => prev.filter((t) => t._id !== id));
      addToast('Table removed');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Remove failed'), 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B]">
            Reservations &amp; Floor Tables
          </h1>
          <p className="text-sm text-zinc-600">
            Approve incoming bookings, assign dining tables, and configure seating capacity.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs font-semibold bg-white border border-zinc-200 rounded-lg self-start"
        >
          <option value="all">All Bookings</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Seated">Seated</option>
          <option value="Completed">Completed</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Reservations Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Code</th>
                <th className="px-5 py-3.5 font-semibold">Guest</th>
                <th className="px-5 py-3.5 font-semibold">Date &amp; Time</th>
                <th className="px-5 py-3.5 font-semibold">Party</th>
                <th className="px-5 py-3.5 font-semibold">Table</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {reservations.map((res) => (
                <tr key={res._id}>
                  <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                    {res.reservationCode}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-[#18181B]">{res.customerName}</p>
                    <p className="text-xs font-mono text-zinc-500">{res.phone}</p>
                    {res.specialRequests && (
                      <p className="text-xs text-amber-700 mt-0.5">{res.specialRequests}</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-mono tabular-nums text-xs">
                    {res.date} · {res.time}
                  </td>
                  <td className="px-5 py-3.5 font-mono tabular-nums">{res.numberOfGuests}</td>
                  <td className="px-5 py-3.5 font-mono">{res.tableNumber || '—'}</td>
                  <td className="px-5 py-3.5 font-semibold text-xs">{res.status}</td>
                  <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                    {res.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(res._id, 'Confirmed', res.tableNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-md cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(res._id, 'Rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-600 text-white rounded-md cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          Reject
                        </button>
                      </>
                    )}
                    {res.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(res._id, 'Seated')}
                        className="px-2.5 py-1 text-xs font-semibold bg-[#18181B] text-white rounded-md cursor-pointer"
                      >
                        Mark Seated
                      </button>
                    )}
                    {res.status === 'Seated' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(res._id, 'Completed')}
                        className="px-2.5 py-1 text-xs font-semibold bg-zinc-200 text-[#18181B] rounded-md cursor-pointer"
                      >
                        Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floor Table Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateTable}
          className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#18181B]">Add Dining Table</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Table Number *</label>
            <input
              type="text"
              required
              value={newTableNum}
              onChange={(e) => setNewTableNum(e.target.value)}
              placeholder="e.g. T-09"
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Seating Capacity</label>
            <input
              type="number"
              min="1"
              max="20"
              value={newTableCap}
              onChange={(e) => setNewTableCap(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Dining Section</label>
            <input
              type="text"
              value={newTableSection}
              onChange={(e) => setNewTableSection(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Table
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#18181B] mb-4">
            Configured Floor Tables ({tables.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {tables.map((t) => (
              <div
                key={t._id}
                className="border border-zinc-200 rounded-xl p-3.5 flex items-start justify-between bg-[#FAFAF9]"
              >
                <div>
                  <p className="font-mono font-bold text-sm text-[#18181B]">{t.tableNumber}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{t.capacity} seats</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{t.section}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTable(t._id)}
                  className="text-zinc-400 hover:text-red-600 cursor-pointer"
                  aria-label={`Remove ${t.tableNumber}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
