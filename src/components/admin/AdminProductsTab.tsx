import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FolderPlus, Loader2, Pencil, Plus, Upload, X } from 'lucide-react';
import {
  createCategory,
  createProduct,
  ensureCategoryExists,
  ProductPayload,
  removeProduct,
  seedStarterStorefront,
  slugify,
  updateProduct,
} from '../../lib/firestore';
import { formatProductPrice } from '../../lib/whatsapp';
import { Category, Product } from '../../types';
import { EditorialPhotoFrame } from '../BotanicalVisuals';
import { ImageUploadField } from './ImageUploadField';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  currencySymbol: string;
  isUsingStarterFallbacks: boolean;
  onChanged: () => Promise<void>;
}

const VIRTUAL_BIRTHDAY_CATEGORY: Category = {
  id: 'birthday-bouquets',
  name: 'Birthday Bouquets',
  slug: 'birthday-bouquets',
  description: 'Shown in the scrolling Birthday showcase at the top of the storefront.',
  sortOrder: 0,
};

const EMPTY_FORM: ProductPayload = {
  name: '',
  categoryId: '',
  categoryName: '',
  shortDescription: '',
  fullDescription: '',
  price: 0,
  priceLabel: 'Price on request',
  imageUrl: '',
  galleryUrls: [],
  stemsInfo: '',
  featured: true,
  available: true,
  sortOrder: 10,
};

function priorityRank(cat: Category): number {
  const lower = cat.name.toLowerCase();
  if (cat.id === 'birthday-bouquets' || lower.includes('birthday')) return 0;
  if (cat.id === 'anniversary-bouquets' || lower.includes('anniversary')) return 1;
  if (cat.id === 'special-bouquets' || lower.includes('special')) return 2;
  return 10 + (cat.sortOrder ?? 0);
}

export function AdminProductsTab({
  products,
  categories,
  currencySymbol,
  isUsingStarterFallbacks,
  onChanged,
}: AdminProductsTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductPayload>(EMPTY_FORM);
  const [extraUrl, setExtraUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Quick add new category row state
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Ensure Birthday, Anniversary, and Special always appear first as dedicated rows
  const orderedCategories = useMemo(() => {
    const hasBirthday = categories.some(
      (c) => c.id === 'birthday-bouquets' || c.name.toLowerCase().includes('birthday')
    );
    const merged = hasBirthday ? [...categories] : [VIRTUAL_BIRTHDAY_CATEGORY, ...categories];
    return merged.sort((a, b) => priorityRank(a) - priorityRank(b));
  }, [categories]);

  // Group every bouquet into its row (supporting legacy birthday items tagged in stemsInfo)
  const groupedRows = useMemo(() => {
    const assigned = new Set<string>();
    const birthdayCat = orderedCategories.find(
      (c) => c.id === 'birthday-bouquets' || c.name.toLowerCase().includes('birthday')
    );

    const rows = orderedCategories.map((cat) => {
      const isBirthdayRow =
        cat.id === 'birthday-bouquets' || cat.name.toLowerCase().includes('birthday');
      const items = products.filter((p) => {
        if (assigned.has(p.id)) return false;
        const matchesCat = p.categoryId === cat.id || p.categoryName === cat.name;
        const isLegacyBirthday =
          isBirthdayRow &&
          cat.id === birthdayCat?.id &&
          p.stemsInfo.toLowerCase().includes('birthday') &&
          p.categoryId !== 'anniversary-bouquets' &&
          p.categoryId !== 'special-bouquets';
        if (matchesCat || isLegacyBirthday) {
          assigned.add(p.id);
          return true;
        }
        return false;
      });
      return { category: cat, items };
    });

    const unassigned = products.filter((p) => !assigned.has(p.id));
    if (unassigned.length > 0) {
      rows.push({
        category: {
          id: '__unassigned__',
          name: 'Other Bouquets',
          slug: 'other-bouquets',
          description: 'Bouquets not linked to an active category row yet.',
          sortOrder: 999,
        },
        items: unassigned,
      });
    }

    return rows;
  }, [orderedCategories, products]);

  const scrollRow = (catId: string, direction: -1 | 1) => {
    const el = rowRefs.current[catId];
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(260, Math.round(el.clientWidth * 0.72)), behavior: 'smooth' });
  };

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openCreateInRow = (category: Category) => {
    const targetCat = category.id === '__unassigned__' ? orderedCategories[0] : category;
    const isBirthday =
      targetCat?.id === 'birthday-bouquets' || targetCat?.name.toLowerCase().includes('birthday');
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: targetCat?.id || 'birthday-bouquets',
      categoryName: targetCat?.name || 'Birthday Bouquets',
      stemsInfo: isBirthday ? 'Birthday sample · Handcrafted bouquet' : '',
      sortOrder: products.length + 1,
    });
    setExtraUrl('');
    setError(null);
    setNotice(null);
    setFormOpen(true);
    scrollToForm();
  };

  const openEdit = (p: Product, rowCategory?: Category) => {
    const matchedCat =
      orderedCategories.find((c) => c.id === p.categoryId || c.name === p.categoryName) ||
      (rowCategory && rowCategory.id !== '__unassigned__' ? rowCategory : orderedCategories[0]);

    setEditingId(p.id);
    setForm({
      name: p.name,
      categoryId: matchedCat?.id || p.categoryId,
      categoryName: matchedCat?.name || p.categoryName,
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      price: p.price,
      priceLabel: p.priceLabel,
      imageUrl: p.imageUrl,
      galleryUrls: p.galleryUrls || [],
      stemsInfo: p.stemsInfo,
      featured: p.featured,
      available: p.available,
      sortOrder: p.sortOrder,
    });
    setExtraUrl('');
    setError(null);
    setNotice(null);
    setFormOpen(true);
    scrollToForm();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (form.name.trim().length < 2) {
      setError('Bouquet name must be at least 2 characters.');
      return;
    }
    if (!form.categoryId) {
      setError('Please select a category row.');
      return;
    }
    if (form.shortDescription.trim().length < 2) {
      setError('Please enter a short description.');
      return;
    }

    setSaving(true);
    try {
      // Ensure starter catalog exists in Firestore on the owner's very first edit/upload
      if (isUsingStarterFallbacks) {
        await seedStarterStorefront();
      }

      // Ensure the target category document exists (e.g. birthday-bouquets on older seeds)
      const targetCat = orderedCategories.find((c) => c.id === form.categoryId);
      if (targetCat && targetCat.id !== '__unassigned__') {
        await ensureCategoryExists(targetCat);
      }

      if (editingId) {
        await updateProduct(editingId, form);
        setNotice(`Saved changes to "${form.name.trim()}" in ${form.categoryName}.`);
      } else {
        await createProduct(form);
        setNotice(`Uploaded "${form.name.trim()}" to the ${form.categoryName} row.`);
      }
      setFormOpen(false);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save bouquet image.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    setError(null);
    setNotice(null);
    try {
      if (isUsingStarterFallbacks) {
        await seedStarterStorefront();
      }
      await removeProduct(product.id);
      setNotice(`Removed "${product.name}".`);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete bouquet.');
    }
  };

  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = newCatName.trim();
    const trimmedDesc = newCatDesc.trim();
    if (trimmedName.length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    setSavingCat(true);
    try {
      if (isUsingStarterFallbacks) {
        await seedStarterStorefront();
      }
      const nextSort = categories.length + 1;
      const slug = slugify(trimmedName);
      const id = await createCategory({
        name: trimmedName,
        slug,
        description: trimmedDesc,
        sortOrder: nextSort,
      });
      setNewCatName('');
      setNewCatDesc('');
      setNewCatOpen(false);
      await onChanged();
      // Open uploader straight inside the new row
      const created: Category = {
        id,
        name: trimmedName,
        slug,
        description: trimmedDesc,
        sortOrder: nextSort,
      };
      openCreateInRow(created);
      setNotice(`Added "${trimmedName}" row. Upload your first image below.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category row.');
    } finally {
      setSavingCat(false);
    }
  };

  const addExtraUrl = () => {
    const trimmed = extraUrl.trim();
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('/assets/')
    ) {
      return;
    }
    if (form.galleryUrls.length >= 5) return;
    setForm({ ...form, galleryUrls: [...form.galleryUrls, trimmed] });
    setExtraUrl('');
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm text-[#45343A] dark:text-[#F7ECEE] focus:border-[#C98294] focus:outline-none';

  return (
    <div className="space-y-7">
      {/* Header & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            Bouquet &amp; Category Rows
          </h2>
          <p className="text-sm text-[#45343A]/72 dark:text-[#F7ECEE]/72">
            Upload Birthday, Anniversary, Special, and other bouquet images in their own rows, or
            edit any existing photo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNewCatOpen((prev) => !prev);
              setError(null);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] hover:border-[#C98294] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-[#A95F73]" />
            <span>New Category Row</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateInRow(orderedCategories[0])}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Image</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/60 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-xs text-[#4C6242] dark:text-[#B5C2AD] bg-[#A8B5A0]/18 px-4 py-3 rounded-xl">
          {notice}
        </p>
      )}

      {/* Quick Create Category Row Drawer */}
      {newCatOpen && (
        <form
          onSubmit={handleQuickCreateCategory}
          className="rounded-3xl bg-white dark:bg-[#261C21] p-6 shadow-[0_14px_40px_-22px_rgba(69,52,58,0.2)] space-y-4 border border-[#C98294]/30"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-semibold">Create New Category Row</h3>
            <button
              type="button"
              onClick={() => setNewCatOpen(false)}
              className="p-2 rounded-full hover:bg-[#F8DDE3]/50 dark:hover:bg-[#382930] cursor-pointer"
              aria-label="Close new category form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Row / Category Name *</label>
              <input
                type="text"
                required
                maxLength={60}
                placeholder="e.g., Graduation Bouquets"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Short Subtitle</label>
              <input
                type="text"
                maxLength={240}
                placeholder="Optional description shown under this row"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
            >
              {savingCat && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Create Row &amp; Upload</span>
            </button>
            <button
              type="button"
              onClick={() => setNewCatOpen(false)}
              className="px-5 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-sm cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Upload / Edit Bouquet Form */}
      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSave}
          className="scroll-mt-20 rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-8 shadow-[0_14px_40px_-22px_rgba(69,52,58,0.22)] space-y-5 border-2 border-[#C98294]/40"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#A95F73] dark:text-[#D99AA9]">
                {form.categoryName ? `Row: ${form.categoryName}` : 'Bouquet Editor'}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold">
                {editingId ? 'Edit Image & Details' : `Upload New Image to ${form.categoryName || 'Row'}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-2 rounded-full hover:bg-[#F8DDE3]/50 dark:hover:bg-[#382930] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ImageUploadField
            label="Bouquet Photo (Upload from phone/computer or paste URL)"
            value={form.imageUrl}
            folder="products"
            previewAspect="aspect-[4/5]"
            onChange={(url) => setForm({ ...form, imageUrl: url })}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Bouquet Name *</label>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g., Pastel Pink Birthday Bouquet"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Category Row *</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => {
                  const cat = orderedCategories.find((c) => c.id === e.target.value);
                  setForm({
                    ...form,
                    categoryId: e.target.value,
                    categoryName: cat?.name || '',
                  });
                }}
                className={inputClass}
              >
                <option value="">Select row</option>
                {orderedCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Numeric Price ({currencySymbol}) — enter 0 for custom quote
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Optional Price Label (shown when price is 0)
              </label>
              <input
                type="text"
                maxLength={40}
                placeholder="e.g., Price on request"
                value={form.priceLabel}
                onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Stems / Size Note</label>
              <input
                type="text"
                maxLength={120}
                placeholder="e.g., 7 handcrafted roses"
                value={form.stemsInfo}
                onChange={(e) => setForm({ ...form, stemsInfo: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Display Order</label>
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
            <label className="block text-xs font-medium mb-1.5">Short Description *</label>
            <textarea
              rows={2}
              required
              maxLength={220}
              placeholder="A brief description shown on the bouquet card"
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              className={`${inputClass} resize-none`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Full Details Description</label>
            <textarea
              rows={3}
              maxLength={2000}
              placeholder="Optional full description shown when a customer taps View Details"
              value={form.fullDescription}
              onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
              className={`${inputClass} resize-none`}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium">
              Extra Gallery URLs ({form.galleryUrls.length}/5)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://... or /assets/..."
                value={extraUrl}
                onChange={(e) => setExtraUrl(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={addExtraUrl}
                className="px-4 py-2 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/20 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                Add URL
              </button>
            </div>
            {form.galleryUrls.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {form.galleryUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="flex items-center gap-1.5 text-[11px] bg-[#F8DDE3]/50 dark:bg-[#3A2730] px-2.5 py-1 rounded-full"
                  >
                    <span className="max-w-[160px] truncate">{url}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          galleryUrls: form.galleryUrls.filter((_, i) => i !== idx),
                        })
                      }
                      className="cursor-pointer"
                      aria-label="Remove extra image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm({ ...form, available: e.target.checked })}
                className="accent-[#C98294] w-4 h-4"
              />
              <span>Available to order</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#C98294] w-4 h-4"
              />
              <span>Featured bouquet</span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingId ? 'Save Changes' : `Add to ${form.categoryName || 'Row'}`}</span>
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

      {/* Individual Category Rows */}
      <div className="space-y-8">
        {groupedRows.map(({ category, items }) => (
          <section
            key={category.id}
            className="rounded-3xl bg-white/85 dark:bg-[#261C21] p-5 sm:p-6 shadow-[0_10px_30px_-22px_rgba(69,52,58,0.2)] space-y-4 border border-[#45343A]/8 dark:border-[#F7ECEE]/8"
          >
            {/* Row Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
                    {category.name}
                  </h3>
                  <span className="text-xs font-medium tabular-nums px-2.5 py-0.5 rounded-full bg-[#F8DDE3]/70 dark:bg-[#3A2730] text-[#A95F73] dark:text-[#F8DDE3]">
                    {items.length} {items.length === 1 ? 'image' : 'images'}
                  </span>
                </div>
                {category.description && (
                  <p className="text-xs text-[#45343A]/68 dark:text-[#F7ECEE]/68 truncate">
                    {category.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {items.length > 2 && (
                  <div className="hidden sm:flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      onClick={() => scrollRow(category.id, -1)}
                      aria-label={`Scroll ${category.name} left`}
                      className="w-8 h-8 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 flex items-center justify-center hover:border-[#C98294] cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollRow(category.id, 1)}
                      aria-label={`Scroll ${category.name} right`}
                      className="w-8 h-8 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 flex items-center justify-center hover:border-[#C98294] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {category.id !== '__unassigned__' && (
                  <button
                    type="button"
                    onClick={() => openCreateInRow(category)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload to Row</span>
                  </button>
                )}
              </div>
            </div>

            {/* Row Horizontal Scroll Track */}
            {items.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#C98294]/35 dark:border-[#D99AA9]/25 bg-[#FFF8F3]/70 dark:bg-[#1E1519]/60 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-[#45343A]/68 dark:text-[#F7ECEE]/68">
                  No images in the <strong>{category.name}</strong> row yet.
                </p>
                {category.id !== '__unassigned__' && (
                  <button
                    type="button"
                    onClick={() => openCreateInRow(category)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#C98294] text-[#A95F73] dark:text-[#F8DDE3] hover:bg-[#C98294] hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add First Image</span>
                  </button>
                )}
              </div>
            ) : (
              <div
                ref={(el) => {
                  rowRefs.current[category.id] = el;
                }}
                className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:thin]"
              >
                {items.map((p) => (
                  <div
                    key={p.id}
                    className="snap-start shrink-0 w-[235px] sm:w-[250px] rounded-2xl bg-[#FFF8F3] dark:bg-[#1E1519] overflow-hidden shadow-[0_8px_22px_-16px_rgba(69,52,58,0.2)] flex flex-col border border-[#45343A]/8 dark:border-[#F7ECEE]/8"
                  >
                    <div className="p-2.5 pb-0">
                      <EditorialPhotoFrame
                        src={p.imageUrl}
                        alt={p.name}
                        label="No photo"
                        className="aspect-[4/5] w-full rounded-xl"
                        compact
                      />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col gap-1.5">
                      <p className="text-[11px] text-[#A95F73] dark:text-[#D99AA9]">
                        {p.available ? 'Visible' : 'Hidden'}
                        {p.featured ? ' · Featured' : ''}
                      </p>
                      <h4 className="font-display text-lg font-semibold leading-snug line-clamp-1">
                        {p.name}
                      </h4>
                      <p className="text-xs font-medium tabular-nums text-[#45343A]/80 dark:text-[#F7ECEE]/80">
                        {formatProductPrice(p.price, p.priceLabel, currencySymbol)}
                      </p>
                      <div className="mt-auto pt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p, category)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-white dark:bg-[#2A1F24] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 text-xs font-medium hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <InlineDeleteButton
                          label={`Delete ${p.name}`}
                          onConfirm={() => handleDelete(p)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {/* Trailing Upload Card right inside the row */}
                {category.id !== '__unassigned__' && (
                  <button
                    type="button"
                    onClick={() => openCreateInRow(category)}
                    className="snap-start shrink-0 w-[180px] rounded-2xl border-2 border-dashed border-[#C98294]/40 dark:border-[#D99AA9]/30 bg-[#FFF8F3]/60 dark:bg-[#1E1519]/50 hover:border-[#C98294] hover:bg-[#F8DDE3]/35 dark:hover:bg-[#312229] flex flex-col items-center justify-center gap-2.5 p-5 text-center transition-colors cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#F8DDE3]/75 dark:bg-[#3A2730] text-[#A95F73] dark:text-[#F8DDE3] flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-[#45343A]/85 dark:text-[#F7ECEE]/85">
                      Add More to
                      <br />
                      {category.name}
                    </span>
                  </button>
                )}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
