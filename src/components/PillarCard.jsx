import React, { useState } from 'react';
import { ArrowRight, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { MONTH_SHORT } from '../scoring.js';

export default function PillarCard({
  category,
  onAddGoal,
  onEditGoal,
  onEditCategory,
  onOpenMonth,
}) {
  const [expanded, setExpanded] = useState(false);
  const grade = category.grade || {
    cardLabel: 'YOU NEED TO WORK ON THIS',
    bg: '#FDECEC',
    text: '#B91C1C',
  };

  return (
    <article className="flex h-full min-h-[248px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:shadow-lift">
      {/* Colored Header Bar */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ backgroundColor: category.color }}
      >
        <div className="flex items-center gap-2.5">
          {category.imageUrl && (
            <button
              type="button"
              onClick={() => onEditCategory(category)}
              title="Edit pillar"
              className="h-7 w-7 overflow-hidden rounded-lg ring-2 ring-white/75 transition hover:scale-105"
            >
              <img
                src={category.imageUrl}
                alt={category.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditCategory(category)}
            className="font-display text-sm font-extrabold tracking-wide text-white transition hover:opacity-90"
            title="Edit pillar"
          >
            {category.name}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onAddGoal(category)}
          className="inline-flex items-center gap-1 rounded-lg bg-white/25 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/35"
        >
          <Plus className="h-3.5 w-3.5" />
          Goal
        </button>
      </div>

      {/* Equal-Height Split Body: Goals List + Clean Giant Score */}
      <div className="grid flex-1 grid-cols-12 items-stretch">
        <div className="col-span-7 flex flex-col divide-y divide-line/70 border-r border-line">
          {category.goals.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
              <p className="text-xs text-muted">No goals yet.</p>
              <button
                type="button"
                onClick={() => onAddGoal(category)}
                className="mt-1.5 text-xs font-semibold underline decoration-dotted underline-offset-4 hover:opacity-80"
                style={{ color: category.textColor }}
              >
                + Add goal
              </button>
            </div>
          ) : (
            category.goals.map((goal) => (
              <button
                key={goal._id}
                type="button"
                onClick={() => onEditGoal(goal, category)}
                className="flex items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-canvas"
                title={`Edit "${goal.title}"`}
              >
                <span className="truncate text-[13px] font-medium text-ink">
                  {goal.title}
                </span>
                <span className="tabular-nums text-[13px] font-bold text-ink">
                  {goal.yearPercent}%
                </span>
              </button>
            ))
          )}
        </div>

        {/* Clean Giant Percentage Score */}
        <div className="col-span-5 flex flex-col items-center justify-center px-3 py-4">
          <div
            className="tabular-nums font-display text-5xl font-extrabold tracking-tight"
            style={{ color: category.textColor }}
          >
            {category.yearScore}%
          </div>
          <span className="mt-1 text-[11px] font-semibold text-muted">
            {category.goals.length} {category.goals.length === 1 ? 'goal' : 'goals'}
          </span>
        </div>
      </div>

      {/* YEAR SCORE + Grade Status Strip */}
      <div className="grid grid-cols-12 border-t border-line">
        <div
          className="col-span-7 flex items-center justify-between px-4 py-2.5"
          style={{ backgroundColor: category.bgTint }}
        >
          <span className="text-[11px] font-bold tracking-wider text-ink/80">
            YEAR SCORE
          </span>
          <span className="tabular-nums text-sm font-extrabold text-ink">
            {category.yearScore}%
          </span>
        </div>
        <div
          className="col-span-5 flex items-center justify-center px-2 py-2.5 text-center"
          style={{ backgroundColor: grade.bg, color: grade.text }}
        >
          <span className="text-[10px] font-extrabold leading-tight tracking-wide">
            {grade.cardLabel}
          </span>
        </div>
      </div>

      {/* Progress Strip Footer */}
      <div className="flex items-center justify-between border-t border-line bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-ink/80 transition hover:text-ink"
        >
          <span>PROGRESS</span>
          <ArrowRight className="h-3 w-3" />
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-muted" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-muted" />
          )}
        </button>

        <div className="flex items-center gap-1">
          {category.monthlyScores?.map((score, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onOpenMonth(i + 1)}
              title={`${MONTH_SHORT[i]}: ${score}%`}
              className="h-2.5 w-2.5 rounded-sm transition hover:scale-125"
              style={{
                backgroundColor: score > 0 ? category.color : '#ECEAE4',
                opacity: score > 0 ? Math.min(1, 0.4 + score / 120) : 1,
              }}
            />
          ))}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-line bg-canvas/80 px-4 py-3">
          <div className="grid grid-cols-12 gap-1">
            {category.monthlyScores?.map((score, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpenMonth(i + 1)}
                className="group flex flex-col items-center gap-1"
                title={`Open ${MONTH_SHORT[i]} (${score}%)`}
              >
                <span className="tabular-nums text-[9px] font-semibold text-muted group-hover:text-ink">
                  {score}%
                </span>
                <div className="flex h-10 w-full items-end overflow-hidden rounded bg-[#EAE8E2]">
                  <div
                    className="w-full rounded transition-all"
                    style={{
                      height: `${Math.min(100, Math.max(score > 0 ? 10 : 0, score))}%`,
                      backgroundColor: category.color,
                    }}
                  />
                </div>
                <span className="text-[9px] font-semibold text-muted group-hover:text-ink">
                  {MONTH_SHORT[i].slice(0, 1)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
