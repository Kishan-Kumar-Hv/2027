import React, { useState } from 'react';
import {
  Target,
  Plus,
  Minus,
  Trash2,
  Pencil,
  Check,
  X,
  Calendar,
  Flag,
  Download,
} from 'lucide-react';
import { api } from '../api.js';
import { PALETTE_OPTIONS, GUIDE_IMAGE, downloadCsv } from '../scoring.js';

const EMPTY_FORM = {
  title: '',
  category: 'CAREER',
  mode: 'numeric',
  targetValue: 10,
  currentValue: 0,
  unit: 'units',
  targetDate: '2027-12-31',
  milestonesText: '',
  note: '',
  color: PALETTE_OPTIONS[2].color,
  bgTint: PALETTE_OPTIONS[2].bgTint,
  textColor: PALETTE_OPTIONS[2].textColor,
};

export default function OverallGoalsView({ data, loading, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const openCreate = () => {
    if (showForm && !editingGoalId) {
      setShowForm(false);
      return;
    }
    setEditingGoalId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (goal) => {
    setEditingGoalId(goal._id);
    setForm({
      title: goal.title || '',
      category: goal.category || 'CAREER',
      mode: goal.mode || 'numeric',
      targetValue: goal.targetValue || 1,
      currentValue: goal.currentValue || 0,
      unit: goal.unit || 'units',
      targetDate: goal.targetDate || '2027-12-31',
      milestonesText: (goal.milestones || []).map((m) => m.title).join('\n'),
      note: goal.note || '',
      color: goal.color || PALETTE_OPTIONS[2].color,
      bgTint: goal.bgTint || PALETTE_OPTIONS[2].bgTint,
      textColor: goal.textColor || PALETTE_OPTIONS[2].textColor,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const existingGoal = editingGoalId
        ? (data?.goals || []).find((g) => g._id === editingGoalId)
        : null;
      const doneByTitle = new Map(
        (existingGoal?.milestones || []).map((m) => [m.title, m.done])
      );

      const milestones =
        form.mode === 'milestones'
          ? form.milestonesText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((title) => ({ title, done: Boolean(doneByTitle.get(title)) }))
          : [];

      const payload = {
        title: form.title,
        category: form.category,
        mode: form.mode,
        targetValue: Number(form.targetValue) || 1,
        currentValue: Number(form.currentValue) || 0,
        unit: form.unit,
        targetDate: form.targetDate,
        milestones,
        note: form.note,
        color: form.color,
        bgTint: form.bgTint,
        textColor: form.textColor,
      };

      if (editingGoalId) {
        await api.updateOverallGoal(editingGoalId, payload);
      } else {
        await api.createOverallGoal(payload);
      }
      setEditingGoalId(null);
      setForm(EMPTY_FORM);
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleStep = async (goal, nextVal) => {
    const val = Math.max(0, Number(nextVal) || 0);
    await api.updateOverallGoal(goal._id, { currentValue: val });
    await onRefresh();
  };

  const handleToggleMilestone = async (goalId, milestoneId) => {
    await api.toggleMilestone(goalId, milestoneId);
    await onRefresh();
  };

  const handleDelete = async (goalId) => {
    if (editingGoalId === goalId) {
      setEditingGoalId(null);
      setShowForm(false);
    }
    await api.deleteOverallGoal(goalId);
    await onRefresh();
  };

  const handleExportCsv = () => {
    const rows = [
      ['Title', 'Category', 'Mode', 'Progress %', 'Current', 'Target', 'Unit', 'Target Date', 'Note'],
      ...(data?.goals || []).map((g) => [
        g.title,
        g.category,
        g.mode,
        g.percent,
        g.mode === 'milestones'
          ? (g.milestones || []).filter((m) => m.done).length
          : g.currentValue,
        g.mode === 'milestones' ? (g.milestones || []).length : g.targetValue,
        g.mode === 'milestones' ? 'steps' : g.unit,
        g.targetDate,
        g.note || '',
      ]),
    ];
    downloadCsv('2027-overall-goals.csv', rows);
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-line bg-white shadow-card">
        <p className="text-sm text-muted">Loading 2027 overall goals…</p>
      </div>
    );
  }

  const goals = data?.goals || [];
  const overallPercent = data?.overallPercent || 0;
  const completedCount = data?.completedCount || 0;
  const totalCount = data?.totalCount || 0;

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, overallPercent) / 100) * circumference;

  return (
    <div className="animate-view space-y-6">
      {/* Hero Banner with Smooth Animated Progress Ring */}
      <section className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: `linear-gradient(95deg, #FFFFFF 46%, rgba(255,255,255,0.68) 78%, rgba(255,255,255,0.2) 100%), url(${GUIDE_IMAGE})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1F5E7A]">
              <Flag className="h-3 w-3" />
              Big Picture · 2027
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
              2027 Overall Goals
            </h2>
            <p className="mt-1 text-sm text-muted">
              Set major yearly targets and watch smooth progress transitions as you finish them.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-white/95 px-4 py-2.5 shadow-sm">
              <div className="relative h-[88px] w-[88px]">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="#ECEAE4"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="#6CB87D"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{
                      transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </svg>
                <div className="tabular-nums absolute inset-0 flex items-center justify-center font-display text-xl font-extrabold text-ink">
                  {overallPercent}%
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Completed
                </div>
                <div className="tabular-nums font-display text-2xl font-extrabold text-ink">
                  {completedCount} / {totalCount}
                </div>
                <div className="text-[11px] text-muted">2027 milestones</div>
              </div>
            </div>

            <div className="flex w-full gap-2 sm:w-auto sm:flex-col">
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-white shadow-sm transition hover:bg-ink/90 sm:flex-none"
              >
                {showForm && !editingGoalId ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {showForm && !editingGoalId ? 'Close' : 'New Goal'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-bold text-ink transition hover:bg-canvas sm:h-9 sm:flex-none"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Smooth Slide-Down Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="animate-view rounded-2xl border border-line bg-white p-6 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-ink">
              {editingGoalId ? 'Edit 2027 Goal' : 'Add a Big 2027 Goal'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingGoalId(null);
              }}
              className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Goal Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Save ₹3,00,000 or Ship 4 apps"
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Pillar / Tag
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="CAREER"
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm uppercase text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Target Date
              </label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Progress Mode
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, mode: 'numeric' }))}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    form.mode === 'numeric'
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-canvas text-ink'
                  }`}
                >
                  Number Target
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, mode: 'milestones' }))}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    form.mode === 'milestones'
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-canvas text-ink'
                  }`}
                >
                  Checklist Steps
                </button>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Color
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {PALETTE_OPTIONS.slice(0, 6).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        color: p.color,
                        bgTint: p.bgTint,
                        textColor: p.textColor,
                      }))
                    }
                    className={`h-7 w-7 rounded-full border-2 transition hover:scale-110 ${
                      form.color === p.color ? 'border-ink ring-2 ring-ink/15' : 'border-white'
                    }`}
                    style={{ backgroundColor: p.color }}
                  />
                ))}
              </div>
            </div>

            {form.mode === 'numeric' ? (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                    Target
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.targetValue}
                    onChange={(e) => setForm((f) => ({ ...f, targetValue: e.target.value }))}
                    className="tabular-nums mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-bold text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="books, km"
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-12">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                  Checklist Steps (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.milestonesText}
                  onChange={(e) => setForm((f) => ({ ...f, milestonesText: e.target.value }))}
                  placeholder={'Q1: Research & Prototype\nQ2: Launch v1\nQ3: Hit 100 users'}
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div className="sm:col-span-12">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Note (optional)
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Why this goal matters in 2027"
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingGoalId(null);
              }}
              className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingGoalId ? 'Update Goal' : 'Save 2027 Goal'}
            </button>
          </div>
        </form>
      )}

      {/* Equal-Height Overall Goals Grid */}
      {goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <Target className="mx-auto h-8 w-8 text-muted" />
          <h3 className="mt-3 font-display text-base font-bold text-ink">
            No overall goals yet
          </h3>
          <p className="mt-1 text-xs text-muted">
            Click “New Goal” above to define your big 2027 milestones.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.max(0, goal.percent || 0));
            const done = goal.percent >= 100;
            return (
              <article
                key={goal._id}
                className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ backgroundColor: goal.bgTint, color: goal.textColor }}
                      >
                        {goal.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                        <Calendar className="h-3 w-3" />
                        {goal.targetDate}
                      </span>
                      {done && (
                        <span className="animate-pop inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          <Check className="h-3 w-3" />
                          Done
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
                        title="Edit goal"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(goal._id)}
                        className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-red-600"
                        title="Delete goal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-extrabold leading-snug text-ink">
                    {goal.title}
                  </h3>
                  {goal.note && (
                    <p className="mt-1 text-xs text-muted">{goal.note}</p>
                  )}

                  <div className="mt-4 flex items-center justify-between text-xs font-bold">
                    <span className="text-muted">
                      {goal.mode === 'milestones'
                        ? `${(goal.milestones || []).filter((m) => m.done).length} of ${(goal.milestones || []).length} steps done`
                        : `${goal.currentValue} / ${goal.targetValue} ${goal.unit}`}
                    </span>
                    <span
                      className="tabular-nums font-display text-xl font-extrabold transition-colors duration-300"
                      style={{ color: done ? '#2F7241' : goal.textColor }}
                    >
                      {goal.percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done ? '#6CB87D' : goal.color,
                        transition: 'width 0.65s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.35s ease',
                      }}
                    />
                  </div>
                </div>

                <div className="mt-5 border-t border-line/80 pt-4">
                  {goal.mode === 'milestones' ? (
                    <div className="space-y-2">
                      {(goal.milestones || []).map((ms) => (
                        <button
                          key={ms._id}
                          type="button"
                          onClick={() => handleToggleMilestone(goal._id, ms._id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition duration-200 ${
                            ms.done
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                              : 'border-line bg-canvas text-ink hover:bg-white'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              ms.done
                                ? 'animate-pop border-transparent bg-[#6CB87D] text-white'
                                : 'border-line bg-white'
                            }`}
                          >
                            {ms.done && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <span className={ms.done ? 'line-through opacity-75' : ''}>
                            {ms.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center overflow-hidden rounded-xl border border-line bg-canvas">
                        <button
                          type="button"
                          onClick={() => handleStep(goal, goal.currentValue - 1)}
                          className="flex h-9 w-9 items-center justify-center text-ink transition hover:bg-line/50"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          key={`${goal._id}-${goal.currentValue}`}
                          defaultValue={goal.currentValue}
                          onBlur={(e) => {
                            if (Number(e.target.value) !== goal.currentValue) {
                              handleStep(goal, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.target.blur();
                          }}
                          className="tabular-nums h-9 w-20 border-x border-line bg-white text-center text-sm font-bold text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleStep(goal, goal.currentValue + 1)}
                          className="flex h-9 w-9 items-center justify-center text-ink transition hover:bg-line/50"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleStep(goal, Math.round(goal.targetValue * 0.25))
                          }
                          className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-white"
                        >
                          25%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleStep(goal, Math.round(goal.targetValue * 0.5))
                          }
                          className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-white"
                        >
                          50%
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStep(goal, goal.targetValue)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          100%
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
