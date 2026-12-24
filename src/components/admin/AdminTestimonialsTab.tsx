import React, { useState } from 'react';
import { Loader2, Pencil, Plus, Star, X } from 'lucide-react';
import {
  createTestimonial,
  removeTestimonial,
  TestimonialPayload,
  updateTestimonial,
} from '../../lib/firestore';
import { Testimonial } from '../../types';
import { ImageUploadField } from './ImageUploadField';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminTestimonialsTabProps {
  testimonials: Testimonial[];
  onChanged: () => Promise<void>;
}

const EMPTY_FORM: TestimonialPayload = {
  customerName: '',
  review: '',
  rating: 5,
  photoUrl: '',
  occasion: '',
  isSample: false,
  sortOrder: 1,
};

export function AdminTestimonialsTab({ testimonials, onChanged }: AdminTestimonialsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TestimonialPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: testimonials.length + 1 });
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (t: Testimonial) => {
    setEditingId(t.id);
    setForm({
      customerName: t.customerName,
      review: t.review,
      rating: t.rating,
      photoUrl: t.photoUrl,
      occasion: t.occasion,
      isSample: t.isSample,
      sortOrder: t.sortOrder,
    });
    setError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.customerName.trim().length < 2 || form.review.trim().length < 5) {
      setError('Please enter a customer name and review.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateTestimonial(editingId, form);
      } else {
        await createTestimonial(form);
      }
      setFormOpen(false);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Testimonial) => {
    try {
      await removeTestimonial(t.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete testimonial.');
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm focus:border-[#C98294] focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold">Testimonials</h2>
          <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
            Replace sample placeholders with real customer love notes.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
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
              {editingId ? 'Edit Testimonial' : 'New Testimonial'}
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
              <label className="block text-xs font-medium mb-1.5">Customer Name *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Occasion</label>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g., Birthday Gift"
                value={form.occasion}
                onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Rating (1–5)</label>
              <select
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                className={inputClass}
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Review *</label>
            <textarea
              rows={3}
              required
              maxLength={800}
              value={form.review}
              onChange={(e) => setForm({ ...form, review: e.target.value })}
              className={`${inputClass} resize-none`}
            />
          </div>
          <ImageUploadField
            label="Optional Customer Photo"
            value={form.photoUrl}
            folder="testimonials"
            previewAspect="aspect-square"
            onChange={(url) => setForm({ ...form, photoUrl: url })}
          />
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isSample}
              onChange={(e) => setForm({ ...form, isSample: e.target.checked })}
              className="accent-[#C98294] w-4 h-4"
            />
            <span>Mark as sample placeholder</span>
          </label>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingId ? 'Save Changes' : 'Add Testimonial'}</span>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {testimonials.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl bg-white dark:bg-[#261C21] p-6 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)] space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-semibold">{t.customerName}</p>
                <p className="text-[11px] text-[#A95F73] dark:text-[#D99AA9]">
                  {t.isSample ? 'Sample Placeholder' : 'Verified Review'}
                  {t.occasion ? ` · ${t.occasion}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 text-[#C98294]">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-3.5 h-3.5" fill={s <= t.rating ? 'currentColor' : 'none'} />
                ))}
              </div>
            </div>
            <p className="text-sm text-[#45343A]/78 dark:text-[#F7ECEE]/78 leading-relaxed">
              “{t.review}”
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => openEdit(t)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 text-xs font-medium hover:border-[#C98294] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <InlineDeleteButton
                label={`Delete testimonial from ${t.customerName}`}
                onConfirm={() => handleDelete(t)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
