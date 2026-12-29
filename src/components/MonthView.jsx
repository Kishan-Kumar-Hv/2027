import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Check,
  SlidersHorizontal,
  Save,
  Sparkles,
} from 'lucide-react';
import { api } from '../api.js';
import { MONTH_BANNER_IMAGE } from '../scoring.js';

export default function MonthView({
  month,
  data,
  loading,
  onSelectMonth,
  onRefresh,
  onAddGoal,
  onEditGoal,
}) {
  const [reflection, setReflection] = useState({
    highlight: '',
    bottleneck: '',
    nextMonthFocus: '',
  });
  const [savingReflection, setSavingReflection] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [openOverride, setOpenOverride] = useState({});
  const [pendingIds, setPendingIds] = useState({});

  useEffect(() => {
    if (data?.reflection) {
      setReflection({
        highlight: data.reflection.highlight || '',
        bottleneck: data.reflection.bottleneck || '',
        nextMonthFocus: data.reflection.nextMonthFocus || '',
      });
    }
  }, [data]);

  const flashSaved = (msg = 'Saved') => {
    setSavedToast(msg);
    window.clearTimeout(window.__trackerToast);
    window.__trackerToast = window.setTimeout(() => setSavedToast(''), 1800);
  };

  const handleToggleDay = async (goalId, day) => {
    setPendingIds((p) => ({ ...p, [`${goalId}:${day}`]: true }));
    try {
      await api.toggleDay(goalId, month, day, 2027);
      await onRefresh();
    } finally {
      setPendingIds((p) => {
        const next = { ...p };
        delete next[`${goalId}:${day}`];
        return next;
      });
    }
  };

  const handleUpdateNumeric = async (goalId, nextVal) => {
    const val = Math.max(0, Number(nextVal) || 0);
    await api.saveEntry(goalId, month, { value: val, manualPercent: null });
    await onRefresh();
    flashSaved('Updated');
  };

  const handleSaveManual = async (goalId, raw) => {
    const val = raw === '' ? null : Math.max(0, Number(raw) || 0);
    await api.saveEntry(goalId, month, { manualPercent: val });
    await onRefresh();
    flashSaved('Override saved');
  };

  const handleSaveNote = async (goalId, note) => {
    await api.saveEntry(goalId, month, { note });
    await onRefresh();
    flashSaved('Note saved');
  };

  const handleSaveReflection = async (e) => {
    e.preventDefault();
    setSavingReflection(true);
    try {
      await api.saveReflection(month, reflection);
      flashSaved('Reflection saved to Atlas');
    } finally {
      setSavingReflection(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-line bg-white shadow-card">
        <p className="text-sm text-muted">Loading month tracker…</p>
      </div>
    );
  }

  if (!data) return null;

  const days = Array.from({ length: data.daysInMonth }, (_, i) => i + 1);
  const overallGrade = data.overallGrade || {
    label: 'ON TRACK',
    bg: '#FEF3C7',
    text: '#92400E',
  };

  return (
    <div className="space-y-6">
      {/* Month Header Card with online photography */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div
          className="absolute inset-y-0 right-0 hidden w-1/3 opacity-35 sm:block"
          style={{
            backgroundImage: `linear-gradient(to left, transparent 10%, #ffffff 95%), url(${MONTH_BANNER_IMAGE})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectMonth(month === 1 ? 12 : month - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:bg-line/50"
                title="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="rounded-full bg-[#E8F4FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1F5E7A]">
                Month {month} of 12 · 2027
              </span>
              <button
                type="button"
                onClick={() => onSelectMonth(month === 12 ? 1 : month + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:bg-line/50"
                title="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {savedToast && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <Check className="h-3 w-3" />
                  {savedToast}
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
              {data.name} 2027
            </h2>
            <p className="mt-1 text-sm text-muted">
              {data.daysInMonth} days · Log daily check-ins or numeric targets below. Scores update your Year View automatically.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-line bg-white/90 px-5 py-3.5 backdrop-blur-sm">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Month Score
              </div>
              <div className="tabular-nums font-display text-4xl font-extrabold text-ink">
                {data.overallScore}%
              </div>
            </div>
            <div className="h-10 w-px bg-line" />
            <div>
              <span
                className="inline-block rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide"
                style={{ backgroundColor: overallGrade.bg, color: overallGrade.text }}
              >
                {overallGrade.label}
              </span>
              <div className="mt-1 text-[11px] text-muted">
                Target pace: {data.expectedPace}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tracking Sections */}
      <div className="space-y-5">
        {data.categories.map((cat) => (
          <section
            key={cat._id}
            className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"
          >
            {/* Category Bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              style={{ backgroundColor: cat.color }}
            >
              <div className="flex items-center gap-3">
                {cat.imageUrl && (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-8 w-8 rounded-lg object-cover ring-2 ring-white/70"
                  />
                )}
                <div>
                  <h3 className="font-display text-sm font-extrabold tracking-wide text-white">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="text-[11px] text-white/90">{cat.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-white/95 px-3 py-1 tabular-nums text-sm font-extrabold text-ink shadow-sm">
                  {cat.monthScore}%
                </span>
                <button
                  type="button"
                  onClick={() => onAddGoal(cat)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/25 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/35"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add goal
                </button>
              </div>
            </div>

            {/* Goals in this category */}
            <div className="divide-y divide-line">
              {cat.goals.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted">
                  No goals in {cat.name} yet. Click “Add goal” above to start tracking.
                </div>
              ) : (
                cat.goals.map((goal) => {
                  const isHabit = goal.trackingType === 'habit';
                  const doneDays = goal.entry?.completedDays || [];
                  const numericVal = goal.entry?.value || 0;
                  const hasManual =
                    typeof goal.entry?.manualPercent === 'number';
                  const showOverride = Boolean(openOverride[goal._id]);

                  return (
                    <div key={goal._id} className="p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEditGoal(goal, cat)}
                              className="font-display text-base font-bold text-ink underline-offset-4 hover:underline"
                            >
                              {goal.title}
                            </button>
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: cat.bgTint,
                                color: cat.textColor,
                              }}
                            >
                              Target: {goal.monthlyTarget} {goal.unit}
                            </span>
                            {hasManual && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Manual %
                              </span>
                            )}
                          </div>
                          {goal.description && (
                            <p className="mt-0.5 text-xs text-muted">{goal.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div
                              className="tabular-nums font-display text-2xl font-extrabold"
                              style={{ color: cat.textColor }}
                            >
                              {goal.percent}%
                            </div>
                            <div className="text-[11px] text-muted">
                              {isHabit
                                ? `${doneDays.length} / ${goal.monthlyTarget} ${goal.unit}`
                                : `${numericVal} / ${goal.monthlyTarget} ${goal.unit}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenOverride((p) => ({
                                ...p,
                                [goal._id]: !p[goal._id],
                              }))
                            }
                            title="Quick note or manual % override"
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                              showOverride
                                ? 'border-ink bg-ink text-white'
                                : 'border-line bg-canvas text-muted hover:text-ink'
                            }`}
                          >
                            <SlidersHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(0, goal.percent))}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>

                      {/* Interactive Tracker Control */}
                      {isHabit ? (
                        <div className="mt-4">
                          <div className="flex flex-wrap gap-1.5">
                            {days.map((day) => {
                              const checked = doneDays.includes(day);
                              const busy = Boolean(pendingIds[`${goal._id}:${day}`]);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleDay(goal._id, day)}
                                  className={`tabular-nums flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold transition sm:h-8 sm:w-8 ${
                                    checked
                                      ? 'border-transparent text-white shadow-sm'
                                      : 'border-line bg-canvas text-ink/70 hover:border-ink/30 hover:bg-white'
                                  } ${busy ? 'opacity-60' : ''}`}
                                  style={
                                    checked ? { backgroundColor: cat.color } : undefined
                                  }
                                  title={`${data.name} ${day}: ${
                                    checked ? 'Done (click to uncheck)' : 'Click to mark done'
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <div className="inline-flex items-center overflow-hidden rounded-xl border border-line bg-canvas">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateNumeric(goal._id, numericVal - 1)
                              }
                              className="flex h-10 w-10 items-center justify-center text-ink transition hover:bg-line/50"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              defaultValue={numericVal}
                              key={`${goal._id}-${month}-${numericVal}`}
                              onBlur={(e) => {
                                if (Number(e.target.value) !== numericVal) {
                                  handleUpdateNumeric(goal._id, e.target.value);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.target.blur();
                                }
                              }}
                              className="tabular-nums h-10 w-20 border-x border-line bg-white text-center text-sm font-bold text-ink focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateNumeric(goal._id, numericVal + 1)
                              }
                              className="flex h-10 w-10 items-center justify-center text-ink transition hover:bg-line/50"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <span className="text-xs font-medium text-muted">
                            {goal.unit} logged this month (go over {goal.monthlyTarget} for 101%+ Overachiever!)
                          </span>
                          <div className="ml-auto flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateNumeric(
                                  goal._id,
                                  Math.round(goal.monthlyTarget * 0.5)
                                )
                              }
                              className="rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-canvas"
                            >
                              50%
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateNumeric(goal._id, goal.monthlyTarget)
                              }
                              className="rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-canvas"
                            >
                              100%
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateNumeric(
                                  goal._id,
                                  Math.ceil(goal.monthlyTarget * 1.5)
                                )
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              150%
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Optional Manual Override + Note Drawer */}
                      {showOverride && (
                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-line bg-canvas p-3.5 sm:grid-cols-12">
                          <div className="sm:col-span-4">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                              Manual % Override (optional)
                            </label>
                            <div className="mt-1 flex gap-1.5">
                              <input
                                type="number"
                                min="0"
                                placeholder="e.g. 110"
                                defaultValue={
                                  hasManual ? goal.entry.manualPercent : ''
                                }
                                key={`man-${goal._id}-${month}-${goal.entry?.manualPercent}`}
                                onBlur={(e) =>
                                  handleSaveManual(goal._id, e.target.value)
                                }
                                className="tabular-nums w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink focus:border-ink focus:outline-none"
                              />
                              {hasManual && (
                                <button
                                  type="button"
                                  onClick={() => handleSaveManual(goal._id, '')}
                                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="sm:col-span-8">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                              Monthly note for {goal.title}
                            </label>
                            <input
                              type="text"
                              placeholder="What helped or blocked progress this month?"
                              defaultValue={goal.entry?.note || ''}
                              key={`note-${goal._id}-${month}-${goal.entry?.note}`}
                              onBlur={(e) =>
                                handleSaveNote(goal._id, e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink focus:border-ink focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Monthly Reflection Card */}
      <form
        onSubmit={handleSaveReflection}
        className="rounded-2xl border border-line bg-white p-6 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F4FA] text-[#1F5E7A]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                {data.name} Reflection
              </h3>
              <p className="text-xs text-muted">
                Capture what worked so next month starts stronger.
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingReflection}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink/90 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingReflection ? 'Saving…' : 'Save Reflection'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              Biggest win
            </label>
            <textarea
              rows={3}
              value={reflection.highlight}
              onChange={(e) =>
                setReflection((r) => ({ ...r, highlight: e.target.value }))
              }
              placeholder="What are you proud of finishing?"
              className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              What got in the way
            </label>
            <textarea
              rows={3}
              value={reflection.bottleneck}
              onChange={(e) =>
                setReflection((r) => ({ ...r, bottleneck: e.target.value }))
              }
              placeholder="Any distraction, travel, or friction?"
              className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              Focus for next month
            </label>
            <textarea
              rows={3}
              value={reflection.nextMonthFocus}
              onChange={(e) =>
                setReflection((r) => ({ ...r, nextMonthFocus: e.target.value }))
              }
              placeholder="One adjustment to boost your %"
              className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
