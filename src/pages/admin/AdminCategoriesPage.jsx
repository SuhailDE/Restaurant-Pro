import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import SafeImage from '../../components/common/SafeImage.jsx';
import api, { extractErrorMessage } from '../../services/api.js';
import { useToastStore } from '../../store/useOrderStore.js';

export default function AdminCategoriesPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('/src/assets/images/dish_pasta_ragu_1795780402804.jpg');
  const [editingId, setEditingId] = useState(null);

  const loadCategories = async () => {
    const { data } = await api.get('/categories');
    setCategories(data.categories || []);
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const { data } = await api.put(`/categories/${editingId}`, { name, description, image });
        setCategories((prev) =>
          prev.map((c) => (c._id === editingId ? { ...c, ...data.category } : c))
        );
        addToast('Category updated');
      } else {
        const { data } = await api.post('/categories', { name, description, image });
        setCategories((prev) => [...prev, { ...data.category, foodCount: 0 }]);
        addToast('Category created');
      }
      setName('');
      setDescription('');
      setEditingId(null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Category save failed'), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      addToast('Category deleted');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Cannot delete category'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#18181B]">Category Management</h1>
        <p className="text-sm text-zinc-600">
          Organize menu sections and manage dish counts across categories.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#18181B]">
            {editingId ? 'Edit Category' : 'New Category'}
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Category Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Seasonal Salads"
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Cover Image Path</label>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {editingId ? 'Update' : 'Create Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setDescription('');
                }}
                className="px-3 py-2 text-xs font-semibold text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Dishes</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {categories.map((cat) => (
                <tr key={cat._id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={cat.image}
                        alt={cat.name}
                        className="w-12 h-9 rounded-md object-cover bg-stone-100 shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-[#18181B]">{cat.name}</p>
                        <p className="text-xs text-zinc-500 line-clamp-1">{cat.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono tabular-nums text-zinc-600">
                    {cat.foodCount || 0}
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat._id);
                        setName(cat.name);
                        setDescription(cat.description || '');
                        setImage(cat.image || '');
                      }}
                      className="p-1.5 text-zinc-500 hover:text-[#18181B] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat._id)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
