import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { api } from '../api.js';
import { HERO_IMAGE } from '../scoring.js';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="animate-view grid w-full max-w-[920px] grid-cols-1 overflow-hidden rounded-3xl border border-line bg-white shadow-lift md:grid-cols-12">
        {/* Left Calm Light Editorial Image Panel */}
        <div className="relative flex flex-col justify-between p-8 md:col-span-5">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.6) 55%, rgba(250,249,246,0.92) 100%), url(${HERO_IMAGE})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="relative">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink font-display text-sm font-extrabold text-white">
                27
              </div>
              <span className="font-display text-base font-extrabold tracking-tight text-ink">
                2027 TRACKER
              </span>
            </div>
            <h1 className="mt-8 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
              Plan 2027 clearly. Track every percent.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Your monthly habits, big yearly goals, and personal expenses — synced safely to MongoDB Atlas.
            </p>
          </div>
          <div className="relative mt-8 flex gap-2">
            <span className="rounded-full bg-[#FDF1F0] px-2.5 py-1 text-[11px] font-bold text-[#C94E47]">
              MIND
            </span>
            <span className="rounded-full bg-[#FEF9E9] px-2.5 py-1 text-[11px] font-bold text-[#B5850B]">
              BODY
            </span>
            <span className="rounded-full bg-[#F0F8F2] px-2.5 py-1 text-[11px] font-bold text-[#367F48]">
              CAREER
            </span>
            <span className="rounded-full bg-[#FEF4EA] px-2.5 py-1 text-[11px] font-bold text-[#C9681B]">
              AI
            </span>
          </div>
        </div>

        {/* Right Clean Auth Form */}
        <div className="flex flex-col justify-center border-t border-line p-8 md:col-span-7 md:border-l md:border-t-0 md:p-10">
          <div className="inline-flex w-fit rounded-xl border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                mode === 'register' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="mt-5 font-display text-2xl font-extrabold text-ink">
            {mode === 'login' ? 'Welcome back' : 'Create your 2027 space'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login'
              ? 'Sign in to access your goals, progress, and expenses.'
              : 'Takes 10 seconds. Your existing 2027 data stays right inside.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Your Name
                </label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Kishan Kumar"
                    className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink transition focus:border-ink focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink transition focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                  className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink transition focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-ink/90 disabled:opacity-60"
            >
              {loading
                ? 'Please wait…'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
