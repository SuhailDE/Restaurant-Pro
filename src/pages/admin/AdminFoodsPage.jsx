import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import SafeImage from '../../components/common/SafeImage.jsx';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';
import { formatCurrency } from '../../utils/formatters.js';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '/src/assets/images/dish_woodfired_pizza_1795780402690.jpg',
  ingredients: '',
  availability: true,
  isFeatured: false,
  prepTimeMinutes: 15,
};

export default function AdminFoodsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [foodsRes, catsRes] = await Promise.all([
        api.get('/foods', { params: { search: search.trim(), limit: 50 } }),
        api.get('/categories'),
      ]);
      setFoods(foodsRes.data.foods || []);
      setCategories(catsRes.data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [search]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (food) => {
    setEditingId(food._id);
    setForm({
      name: food.name,
      description: food.description,
      price: food.price,
      category: typeof food.category === 'object' ? food.category?._id : food.category,
      image: food.image,
      ingredients: Array.isArray(food.ingredients) ? food.ingredients.join(', ') : '',
      availability: food.availability !== false,
      isFeatured: Boolean(food.isFeatured),
      prepTimeMinutes: food.prepTimeMinutes || 15,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, image: data.url }));
      addToast('Image uploaded');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Upload failed'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        prepTimeMinutes: Number(form.prepTimeMinutes) || 15,
        ingredients: form.ingredients
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingId) {
        const { data } = await api.put(`/foods/${editingId}`, payload);
        setFoods((prev) => prev.map((f) => (f._id === editingId ? data.food : f)));
        addToast('Dish updated');
      } else {
        const { data } = await api.post('/foods', payload);
        setFoods((prev) => [data.food, ...prev]);
        addToast('Dish created');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not save dish'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (food) => {
    try {
      const { data } = await api.put(`/foods/${food._id}`, {
        availability: !food.availability,
      });
      setFoods((prev) => prev.map((f) => (f._id === food._id ? data.food : f)));
      addToast(`${food.name} marked ${data.food.availability ? 'available' : 'unavailable'}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Update failed'), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/foods/${id}`);
      setFoods((prev) => prev.filter((f) => f._id !== id));
      addToast('Dish deleted');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Delete failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B]">Menu Management</h1>
          <p className="text-sm text-zinc-600">
            Create dishes, upload food photography, adjust prices, and control daily availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Add New Dish
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
          />
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Dish</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Availability</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-zinc-400">
                    Loading menu items...
                  </td>
                </tr>
              ) : (
                foods.map((food) => (
                  <tr key={food._id} className="hover:bg-zinc-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={food.image}
                          alt={food.name}
                          className="w-12 h-10 rounded-lg object-cover shrink-0 bg-stone-100"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#18181B] truncate">{food.name}</p>
                          <p className="text-xs text-zinc-500 truncate max-w-xs">
                            {food.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-600">
                      {typeof food.category === 'object' ? food.category?.name : 'Menu'}
                    </td>
                    <td className="px-5 py-3.5 font-mono tabular-nums font-semibold">
                      {formatCurrency(food.price)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(food)}
                        className={`text-xs font-semibold cursor-pointer ${
                          food.availability ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {food.availability ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(food)}
                        className="p-1.5 text-zinc-500 hover:text-[#18181B] cursor-pointer"
                        title="Edit Dish"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(food._id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                        title="Delete Dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Dish Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 border border-zinc-200 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h2 className="text-lg font-semibold text-[#18181B]">
                {editingId ? 'Edit Dish' : 'Add New Dish'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Price (USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Prep Time (min)</label>
                <input
                  type="number"
                  min="1"
                  value={form.prepTimeMinutes}
                  onChange={(e) => setForm({ ...form, prepTimeMinutes: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Ingredients (comma-separated)
              </label>
              <input
                type="text"
                value={form.ingredients}
                onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                placeholder="Sourdough Flour, San Marzano Tomato, Mozzarella"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold">Dish Image *</label>
              <div className="flex items-center gap-3">
                <SafeImage
                  src={form.image}
                  alt="Preview"
                  className="w-16 h-12 rounded-lg object-cover border border-zinc-200"
                />
                <input
                  type="text"
                  required
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="flex-1 px-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.availability}
                  onChange={(e) => setForm({ ...form, availability: e.target.checked })}
                />
                Available for ordering
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                Feature on Home Page
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold bg-[#EA580C] text-white hover:bg-[#C2410C] rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
