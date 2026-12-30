import React, { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { MEDICINE_CATEGORIES } from '../../lib/constants';
import type { MedicineItem, MedicineRecord, StockStatusOverride } from '../../types/pharmacy';

interface MedicineFormModalProps {
  open: boolean;
  editingItem: MedicineItem | null;
  saving: boolean;
  onSave: (record: Omit<MedicineRecord, 'updatedAt'>, editingId?: string) => Promise<void>;
  onClose: () => void;
}

const CUSTOM_CATEGORY_VALUE = '__custom__';

const EMPTY_FORM: Omit<MedicineRecord, 'updatedAt'> = {
  name: '',
  genericName: '',
  brand: '',
  manufacturer: '',
  category: 'Fever & Pain Relief',
  packSize: '',
  mrp: 0,
  quantity: 0,
  statusOverride: '',
  batchNumber: '',
  expiryDate: '',
  prescriptionRequired: false,
  notes: '',
};

export function MedicineFormModal({
  open,
  editingItem,
  saving,
  onSave,
  onClose,
}: MedicineFormModalProps) {
  const [form, setForm] = useState<Omit<MedicineRecord, 'updatedAt'>>(EMPTY_FORM);
  const [categorySelect, setCategorySelect] = useState<string>('Fever & Pain Relief');
  const [customCategory, setCustomCategory] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      const { id: _id, updatedAt: _u, ...rest } = editingItem;
      setForm(rest);
      if (MEDICINE_CATEGORIES.includes(rest.category)) {
        setCategorySelect(rest.category);
        setCustomCategory('');
      } else {
        setCategorySelect(CUSTOM_CATEGORY_VALUE);
        setCustomCategory(rest.category || '');
      }
    } else {
      setForm(EMPTY_FORM);
      setCategorySelect('Fever & Pain Relief');
      setCustomCategory('');
    }
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError('Medicine name is required.');
      return;
    }
    const finalCategory =
      categorySelect === CUSTOM_CATEGORY_VALUE
        ? customCategory.trim() || 'Other'
        : categorySelect;

    if (form.mrp < 0 || Number.isNaN(form.mrp)) {
      setError('MRP cannot be negative.');
      return;
    }
    if (form.quantity < 0 || Number.isNaN(form.quantity)) {
      setError('Quantity cannot be negative.');
      return;
    }

    try {
      await onSave({ ...form, category: finalCategory }, editingItem?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save medicine.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="med-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="med-modal-title" className="text-lg font-bold text-slate-900">
            {editingItem ? 'Edit Medicine' : 'Add Medicine'}
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="med-name" className="block text-sm font-semibold text-slate-800">
                  Medicine Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="med-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Dolo 650 Tablet"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="med-generic" className="block text-sm font-semibold text-slate-800">
                  Generic Name / Salt Composition
                </label>
                <input
                  id="med-generic"
                  type="text"
                  value={form.genericName}
                  onChange={(e) => setForm({ ...form, genericName: e.target.value })}
                  placeholder="e.g. Paracetamol 650mg"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-brand" className="block text-sm font-semibold text-slate-800">
                  Brand
                </label>
                <input
                  id="med-brand"
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. Dolo"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-manufacturer" className="block text-sm font-semibold text-slate-800">
                  Manufacturer
                </label>
                <input
                  id="med-manufacturer"
                  type="text"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                  placeholder="e.g. Micro Labs Ltd"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-category" className="block text-sm font-semibold text-slate-800">
                  Category
                </label>
                <select
                  id="med-category"
                  value={categorySelect}
                  onChange={(e) => setCategorySelect(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                >
                  {MEDICINE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value={CUSTOM_CATEGORY_VALUE}>+ Custom category...</option>
                </select>
              </div>

              {categorySelect === CUSTOM_CATEGORY_VALUE ? (
                <div>
                  <label htmlFor="med-custom-cat" className="block text-sm font-semibold text-slate-800">
                    Custom Category Name
                  </label>
                  <input
                    id="med-custom-cat"
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="e.g. Ortho Care"
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="med-pack" className="block text-sm font-semibold text-slate-800">
                    Pack Size
                  </label>
                  <input
                    id="med-pack"
                    type="text"
                    value={form.packSize}
                    onChange={(e) => setForm({ ...form, packSize: e.target.value })}
                    placeholder="e.g. Strip of 15 tablets"
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>
              )}

              {categorySelect === CUSTOM_CATEGORY_VALUE && (
                <div className="sm:col-span-2">
                  <label htmlFor="med-pack-custom" className="block text-sm font-semibold text-slate-800">
                    Pack Size
                  </label>
                  <input
                    id="med-pack-custom"
                    type="text"
                    value={form.packSize}
                    onChange={(e) => setForm({ ...form, packSize: e.target.value })}
                    placeholder="e.g. Strip of 15 tablets"
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="med-mrp" className="block text-sm font-semibold text-slate-800">
                  MRP (₹)
                </label>
                <input
                  id="med-mrp"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-qty" className="block text-sm font-semibold text-slate-800">
                  Stock Quantity
                </label>
                <input
                  id="med-qty"
                  type="number"
                  min={0}
                  step={1}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-status-override" className="block text-sm font-semibold text-slate-800">
                  Stock Status
                </label>
                <select
                  id="med-status-override"
                  value={form.statusOverride}
                  onChange={(e) =>
                    setForm({ ...form, statusOverride: e.target.value as StockStatusOverride })
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                >
                  <option value="">Auto (from quantity)</option>
                  <option value="in_stock">Force: In Stock</option>
                  <option value="low_stock">Force: Low Stock</option>
                  <option value="out_of_stock">Force: Out of Stock</option>
                </select>
              </div>

              <div>
                <label htmlFor="med-batch" className="block text-sm font-semibold text-slate-800">
                  Batch Number (optional)
                </label>
                <input
                  id="med-batch"
                  type="text"
                  value={form.batchNumber}
                  onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
                  placeholder="e.g. DL2408A"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="med-expiry" className="block text-sm font-semibold text-slate-800">
                  Expiry Date (optional)
                </label>
                <input
                  id="med-expiry"
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <label className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={form.prescriptionRequired}
                    onChange={(e) => setForm({ ...form, prescriptionRequired: e.target.checked })}
                    className="h-4.5 w-4.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  Prescription Required (Rx)
                </label>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="med-notes" className="block text-sm font-semibold text-slate-800">
                  Notes (optional)
                </label>
                <textarea
                  id="med-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Storage note, Schedule H reminder, etc."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : editingItem ? 'Update Medicine' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
