import React, { useState } from 'react';
import { Loader2, Pencil, Plus, X } from 'lucide-react';
import {
  createGalleryItem,
  GalleryPayload,
  removeGalleryItem,
  updateGalleryItem,
} from '../../lib/firestore';
import { GalleryItem } from '../../types';
import { EditorialPhotoFrame } from '../BotanicalVisuals';
import { ImageUploadField } from './ImageUploadField';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminGalleryTabProps {
  items: GalleryItem[];
  onChanged: () => Promise<void>;
}

const EMPTY_FORM: GalleryPayload = {
  title: '',
  caption: '',
  categoryName: '',
  imageUrl: '',
  aspectRatio: 'portrait',
  sortOrder: 1,
};

export function AdminGalleryTab({ items, onChanged }: AdminGalleryTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<GalleryPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: items.length + 1 });
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (item: GalleryItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      caption: item.caption,
      categoryName: item.categoryName,
      imageUrl: item.imageUrl,
      aspectRatio: item.aspectRatio,
      sortOrder: item.sortOrder,
    });
    setError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim()) {
      setError('Please enter a title.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateGalleryItem(editingId, form);
      } else {
        await createGalleryItem(form);
      }
      setFormOpen(false);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    try {
      await removeGalleryItem(item.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete item.');
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm focus:border-[#C98294] focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold">Gallery</h2>
          <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
            Upload and organize photographs shown in the masonry gallery and lightbox.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Photo</span>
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
              {editingId ? 'Edit Gallery Photo' : 'New Gallery Photo'}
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
              <label className="block text-xs font-medium mb-1.5">Title *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Category Label</label>
              <input
                type="text"
                maxLength={60}
                value={form.categoryName}
                onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Aspect Ratio</label>
              <select
                value={form.aspectRatio}
                onChange={(e) =>
                  setForm({
                    ...form,
                    aspectRatio: e.target.value as GalleryPayload['aspectRatio'],
                  })
                }
                className={inputClass}
              >
                <option value="portrait">Portrait (3:4)</option>
                <option value="square">Square (1:1)</option>
                <option value="landscape">Landscape (4:3)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Caption</label>
            <input
              type="text"
              maxLength={260}
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              className={inputClass}
            />
          </div>
          <ImageUploadField
            label="Gallery Photograph"
            value={form.imageUrl}
            folder="gallery"
            onChange={(url) => setForm({ ...form, imageUrl: url })}
          />
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingId ? 'Save Changes' : 'Add to Gallery'}</span>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-white dark:bg-[#261C21] overflow-hidden shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)]"
          >
            <EditorialPhotoFrame
              src={item.imageUrl}
              alt={item.title}
              label={item.title}
              className="aspect-[4/3] w-full"
              compact
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold truncate">{item.title}</p>
                <p className="text-[11px] text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                  {item.aspectRatio} · {item.categoryName || 'General'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 hover:border-[#C98294] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <InlineDeleteButton
                  label={`Delete ${item.title}`}
                  onConfirm={() => handleDelete(item)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
