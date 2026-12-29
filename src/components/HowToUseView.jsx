import React from 'react';
import { Target, CalendarCheck2, TrendingUp, Database, ArrowRight } from 'lucide-react';
import { GUIDE_IMAGE } from '../scoring.js';
import GradeLegend from './GradeLegend.jsx';

export default function HowToUseView({ onOpenYear, onOpenMonth, onOpenManager, onResetSeed, seeding }) {
  const steps = [
    {
      icon: Target,
      title: '1. Set your 2027 goals',
      body: 'Customize the 4 core pillars (MIND, BODY, CAREER, AI) or add new ones. Pick daily habit check-ins (e.g., 25 days/month) or numeric targets (e.g., 40 hrs/month).',
      color: '#FDF1F0',
      iconColor: '#C94E47',
    },
    {
      icon: CalendarCheck2,
      title: '2. Track progress each month',
      body: 'Open any month tab below. Tap day numbers for habits, bump counters for numeric goals, or enter a quick percentage override anytime.',
      color: '#FEF9E9',
      iconColor: '#B5850B',
    },
    {
      icon: TrendingUp,
      title: '3. Watch your 2027 percentage roll up',
      body: 'Every check-in automatically updates your goal %, pillar score, monthly total, and Year View grade — even past 100% if you hit Overachiever or Superhuman.',
      color: '#F0F8F2',
      iconColor: '#367F48',
    },
    {
      icon: Database,
      title: '4. Saved in MongoDB Atlas',
      body: 'Your goals, daily check-ins, and monthly reflections are persisted directly to your MongoDB Atlas database via the built-in Express + Mongoose API.',
      color: '#FEF4EA',
      iconColor: '#C9681B',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:col-span-7">
              <div>
                <span className="inline-block rounded-full bg-[#E8F4FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1F5E7A]">
                  How to use
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-ink">
                  Your simple, honest 2027 scoreboard
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Inspired by the minimalist 2027 Tracker spreadsheet — built as a clean,
                  light web app where every single goal turns into a clear percentage by
                  the end of the year.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  onClick={onOpenYear}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/90"
                >
                  Open Year View
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onOpenMonth(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-sm font-semibold text-ink transition hover:bg-line/40"
                >
                  Start January
                </button>
                <button
                  onClick={onOpenManager}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-canvas"
                >
                  Manage Goals
                </button>
              </div>
            </div>
            <div className="relative min-h-[200px] sm:col-span-5">
              <img
                src={GUIDE_IMAGE}
                alt="Calm morning reading and planning"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <GradeLegend />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, body, color, iconColor }) => (
          <div
            key={title}
            className="rounded-2xl border border-line bg-white p-5 shadow-card"
          >
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: color, color: iconColor }}
            >
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-sm font-bold text-ink">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 shadow-card sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-bold text-ink">Starter 2027 template</h3>
          <p className="text-xs text-muted">
            Want a fresh start with the default MIND, BODY, CAREER, and AI goals? This resets all logged entries.
          </p>
        </div>
        <button
          onClick={onResetSeed}
          disabled={seeding}
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
        >
          {seeding ? 'Resetting…' : 'Reset to Default Template'}
        </button>
      </div>
    </div>
  );
}
