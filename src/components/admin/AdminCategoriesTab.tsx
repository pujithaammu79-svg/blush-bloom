import React, { useState } from 'react';
import { Loader2, Pencil, Plus, X } from 'lucide-react';
import {
  CategoryPayload,
  createCategory,
  removeCategory,
  slugify,
  updateCategory,
} from '../../lib/firestore';
import { Category } from '../../types';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminCategoriesTabProps {
  categories: Category[];
  onChanged: () => Promise<void>;
}

export function AdminCategoriesTab({ categories, onChanged }: AdminCategoriesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CategoryPayload>({
    name: '',
    slug: '',
    description: '',
    sortOrder: 1,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', slug: '', description: '', sortOrder: categories.length + 1 });
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
    });
    setError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateCategory(editingId, form);
      } else {
        await createCategory(form);
      }
      setFormOpen(false);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      await removeCategory(cat.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm focus:border-[#C98294] focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold">Categories</h2>
          <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
            Organize your collection filter tabs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {error && (
        <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
          {error}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white dark:bg-[#261C21] p-6 space-y-4 shadow-[0_14px_40px_-22px_rgba(69,52,58,0.2)]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-semibold">
              {editingId ? 'Edit Category' : 'New Category'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-2 rounded-full hover:bg-[#F8DDE3]/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Name *</label>
              <input
                type="text"
                required
                maxLength={60}
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    slug: editingId ? form.slug : slugify(e.target.value),
                  })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Slug *</label>
              <input
                type="text"
                required
                maxLength={60}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Order</label>
              <input
                type="number"
                min={0}
                max={10000}
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Description</label>
            <input
              type="text"
              maxLength={240}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingId ? 'Save Changes' : 'Create Category'}</span>
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-5 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-sm cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#261C21] divide-y divide-[#45343A]/8 dark:divide-[#F7ECEE]/8 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)]">
        {categories.map((cat) => (
          <div key={cat.id} className="p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold">{cat.name}</p>
              <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65">
                {cat.slug} · Order {cat.sortOrder}
              </p>
              {cat.description && (
                <p className="text-xs text-[#45343A]/70 dark:text-[#F7ECEE]/70 mt-1">
                  {cat.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="p-2 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 hover:border-[#C98294] cursor-pointer"
                aria-label={`Edit ${cat.name}`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <InlineDeleteButton
                label={`Delete ${cat.name}`}
                onConfirm={() => handleDelete(cat)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
