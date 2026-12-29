import React, { useEffect, useState } from 'react';
import { X, Trash2, Plus } from 'lucide-react';
import { PALETTE_OPTIONS, SUGGESTED_IMAGES } from '../scoring.js';

export default function GoalManagerModal({
  open,
  mode, // 'goal' | 'category'
  categories,
  initialGoal,
  initialCategory,
  onClose,
  onSaveGoal,
  onDeleteGoal,
  onSaveCategory,
  onDeleteCategory,
}) {
  const [tab, setTab] = useState(mode || 'goal');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Goal form
  const [goalForm, setGoalForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    trackingType: 'habit',
    monthlyTarget: 25,
    unit: 'days',
  });

  // Category form
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    color: PALETTE_OPTIONS[0].color,
    bgTint: PALETTE_OPTIONS[0].bgTint,
    textColor: PALETTE_OPTIONS[0].textColor,
    imageUrl: SUGGESTED_IMAGES[0].url,
  });

  useEffect(() => {
    if (!open) return;
    setError('');
    setTab(mode || 'goal');

    if (initialGoal) {
      setGoalForm({
        categoryId: initialGoal.categoryId || initialCategory?._id || categories[0]?._id || '',
        title: initialGoal.title || '',
        description: initialGoal.description || '',
        trackingType: initialGoal.trackingType || 'habit',
        monthlyTarget: initialGoal.monthlyTarget || 25,
        unit: initialGoal.unit || 'days',
      });
    } else {
      setGoalForm({
        categoryId: initialCategory?._id || categories[0]?._id || '',
        title: '',
        description: '',
        trackingType: 'habit',
        monthlyTarget: 25,
        unit: 'days',
      });
    }

    if (initialCategory && mode === 'category') {
      setCatForm({
        name: initialCategory.name || '',
        description: initialCategory.description || '',
        color: initialCategory.color || PALETTE_OPTIONS[0].color,
        bgTint: initialCategory.bgTint || PALETTE_OPTIONS[0].bgTint,
        textColor: initialCategory.textColor || PALETTE_OPTIONS[0].textColor,
        imageUrl: initialCategory.imageUrl || SUGGESTED_IMAGES[0].url,
      });
    } else {
      const nextPreset = PALETTE_OPTIONS[categories.length % PALETTE_OPTIONS.length];
      setCatForm({
        name: '',
        description: '',
        color: nextPreset.color,
        bgTint: nextPreset.bgTint,
        textColor: nextPreset.textColor,
        imageUrl: SUGGESTED_IMAGES[categories.length % SUGGESTED_IMAGES.length].url,
      });
    }
  }, [open, mode, initialGoal, initialCategory, categories]);

  if (!open) return null;

  const isEditingGoal = Boolean(initialGoal?._id);
  const isEditingCat = Boolean(initialCategory?._id && mode === 'category');

  const submitGoal = async (e) => {
    e.preventDefault();
    if (!goalForm.title.trim()) {
      setError('Please enter a goal title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSaveGoal(goalForm, initialGoal?._id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setError('Please enter a pillar name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSaveCategory(catForm, isEditingCat ? initialCategory._id : undefined);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-canvas px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('goal')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'goal'
                  ? 'bg-ink text-white'
                  : 'text-muted hover:bg-white hover:text-ink'
              }`}
            >
              {isEditingGoal ? 'Edit Goal' : 'New Goal'}
            </button>
            <button
              type="button"
              onClick={() => setTab('category')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'category'
                  ? 'bg-ink text-white'
                  : 'text-muted hover:bg-white hover:text-ink'
              }`}
            >
              {isEditingCat ? 'Edit Pillar' : 'New Pillar'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-line/50 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {tab === 'goal' ? (
            <form onSubmit={submitGoal} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Pillar
                </label>
                <select
                  value={goalForm.categoryId}
                  onChange={(e) =>
                    setGoalForm((f) => ({ ...f, categoryId: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-medium text-ink focus:border-ink focus:bg-white focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Goal Name
                </label>
                <input
                  type="text"
                  required
                  value={goalForm.title}
                  onChange={(e) =>
                    setGoalForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="e.g. 20-min Walk, Deep Work, Read 20 Pages"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Short Description (optional)
                </label>
                <input
                  type="text"
                  value={goalForm.description}
                  onChange={(e) =>
                    setGoalForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="What counts as done?"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Tracking Style
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setGoalForm((f) => ({
                        ...f,
                        trackingType: 'habit',
                        unit: f.trackingType === 'numeric' ? 'days' : f.unit,
                      }))
                    }
                    className={`rounded-xl border p-3 text-left transition ${
                      goalForm.trackingType === 'habit'
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-canvas text-ink hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold">Daily Habit Check-in</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        goalForm.trackingType === 'habit'
                          ? 'text-white/80'
                          : 'text-muted'
                      }`}
                    >
                      Tap calendar days 1–31
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGoalForm((f) => ({
                        ...f,
                        trackingType: 'numeric',
                        unit: f.trackingType === 'habit' ? 'hrs' : f.unit,
                      }))
                    }
                    className={`rounded-xl border p-3 text-left transition ${
                      goalForm.trackingType === 'numeric'
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-canvas text-ink hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold">Numeric Target</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        goalForm.trackingType === 'numeric'
                          ? 'text-white/80'
                          : 'text-muted'
                      }`}
                    >
                      Count hours, km, books, tools
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Monthly Target
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={goalForm.monthlyTarget}
                    onChange={(e) =>
                      setGoalForm((f) => ({
                        ...f,
                        monthlyTarget: Number(e.target.value) || 1,
                      }))
                    }
                    className="tabular-nums mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={goalForm.unit}
                    onChange={(e) =>
                      setGoalForm((f) => ({ ...f, unit: e.target.value }))
                    }
                    placeholder="days, hrs, tools…"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {isEditingGoal ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteGoal(initialGoal._id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink/90 disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {saving ? 'Saving…' : isEditingGoal ? 'Save Goal' : 'Add Goal'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={submitCategory} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Pillar Name
                </label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. FINANCE, CREATIVITY, MIND"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm uppercase text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Description
                </label>
                <input
                  type="text"
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Short focus statement for this pillar"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Color Theme
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PALETTE_OPTIONS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setCatForm((f) => ({
                          ...f,
                          color: p.color,
                          bgTint: p.bgTint,
                          textColor: p.textColor,
                        }))
                      }
                      className={`h-8 w-8 rounded-full border-2 transition hover:scale-105 ${
                        catForm.color === p.color
                          ? 'border-ink ring-2 ring-ink/15'
                          : 'border-white'
                      }`}
                      style={{ backgroundColor: p.color }}
                      title={p.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Online Cover Image
                </label>
                <div className="mt-2 grid grid-cols-6 gap-2">
                  {SUGGESTED_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setCatForm((f) => ({ ...f, imageUrl: img.url }))}
                      className={`overflow-hidden rounded-lg border-2 transition ${
                        catForm.imageUrl === img.url
                          ? 'border-ink'
                          : 'border-transparent hover:border-line'
                      }`}
                      title={img.label}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        className="h-10 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  value={catForm.imageUrl}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, imageUrl: e.target.value }))
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {isEditingCat ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteCategory(initialCategory._id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Pillar
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink/90 disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : isEditingCat ? 'Save Pillar' : 'Create Pillar'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
