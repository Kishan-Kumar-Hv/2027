import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Search,
  Settings2,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  EXPENSE_BANNER_IMAGE,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  CURRENCIES,
  formatMoney,
  downloadCsv,
} from '../scoring.js';

function getCategoryStyle(name, type = 'expense') {
  const pool = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return (
    pool.find((c) => c.name === name) ||
    EXPENSE_CATEGORIES.find((c) => c.name === name) ||
    INCOME_CATEGORIES.find((c) => c.name === name) || {
      name,
      color: '#8C918E',
      bg: '#F3F2EE',
      text: '#575B58',
    }
  );
}

export default function ExpenseView({
  selectedMonth,
  onSelectMonth,
  data,
  loading,
  onRefresh,
}) {
  const emptyForm = (monthVal = selectedMonth, type = 'expense') => ({
    type,
    title: '',
    amount: '',
    category: type === 'income' ? 'Salary' : 'Food',
    paymentMethod: 'UPI',
    date: `2027-${String(monthVal === 'all' ? 1 : monthVal).padStart(2, '0')}-01`,
    note: '',
  });

  const [form, setForm] = useState(emptyForm('all', 'expense'));
  const [editingId, setEditingId] = useState(null);
  const [showMore, setShowMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState('All');
  const [search, setSearch] = useState('');
  const [showBudgetEdit, setShowBudgetEdit] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState({
    monthlyBudget: 30000,
    currency: '₹',
  });
  const [toast, setToast] = useState('');

  const currency = data?.budget?.currency || '₹';
  const monthlyBudget = Number(data?.budget?.monthlyBudget) || 0;
  const activeCategories =
    form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const flash = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__expToast);
    window.__expToast = window.setTimeout(() => setToast(''), 1800);
  };

  const switchType = (nextType) => {
    setForm((f) => ({
      ...f,
      type: nextType,
      category: nextType === 'income' ? 'Salary' : 'Food',
    }));
  };

  const openBudgetEditor = () => {
    setBudgetDraft({
      monthlyBudget: monthlyBudget || 30000,
      currency: data?.budget?.currency || '₹',
    });
    setShowBudgetEdit((v) => !v);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    await api.updateBudget({
      monthlyBudget: Math.max(0, Number(budgetDraft.monthlyBudget) || 0),
      currency: budgetDraft.currency,
    });
    setShowBudgetEdit(false);
    await onRefresh();
    flash('Budget saved');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!form.title.trim() || !Number.isFinite(amt) || amt <= 0) return;

    setSaving(true);
    try {
      const mFromDate = Number(String(form.date).split('-')[1]);
      const monthToUse =
        mFromDate >= 1 && mFromDate <= 12
          ? mFromDate
          : selectedMonth === 'all'
          ? 1
          : Number(selectedMonth);

      if (editingId) {
        await api.updateExpense(editingId, {
          ...form,
          amount: amt,
          month: monthToUse,
        });
        setEditingId(null);
        flash('Entry updated');
      } else {
        await api.createExpense({
          ...form,
          amount: amt,
          month: monthToUse,
        });
        flash(form.type === 'income' ? 'Earned entry added' : 'Expense added');
      }
      setForm(emptyForm(selectedMonth, form.type));
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setShowMore(true);
    setForm({
      type: item.type || 'expense',
      title: item.title || '',
      amount: String(item.amount ?? ''),
      category: item.category || (item.type === 'income' ? 'Salary' : 'Food'),
      paymentMethod: item.paymentMethod || 'UPI',
      date: item.date || '2027-01-01',
      note: item.note || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm(selectedMonth, 'expense'));
  };

  const handleDelete = async (id) => {
    if (editingId === id) cancelEdit();
    await api.deleteExpense(id);
    await onRefresh();
    flash('Deleted');
  };

  const handleMonthChange = (val) => {
    onSelectMonth(val);
    if (!editingId) {
      const m = val === 'all' ? 1 : Number(val);
      setForm((f) => ({
        ...f,
        date: `2027-${String(m).padStart(2, '0')}-01`,
      }));
    }
  };

  const filteredList = useMemo(() => {
    const items = data?.expenses || [];
    return items.filter((item) => {
      if (filterCat !== 'All' && item.category !== filterCat) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.title} ${item.category} ${item.note || ''} ${item.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, filterCat, search]);

  const handleExportCsv = () => {
    const rows = [
      ['Date', 'Type', 'Title', 'Category', 'Amount', 'Currency', 'Payment Method', 'Note'],
      ...filteredList.map((item) => [
        item.date,
        item.type === 'income' ? 'Earned' : 'Spent',
        item.title,
        item.category,
        item.amount,
        currency,
        item.paymentMethod,
        item.note || '',
      ]),
    ];
    const tag = selectedMonth === 'all' ? '2027-all' : `2027-m${selectedMonth}`;
    downloadCsv(`expenses-${tag}.csv`, rows);
    flash('CSV exported');
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-line bg-white shadow-card">
        <p className="text-sm text-muted">Loading expenses…</p>
      </div>
    );
  }

  const summary = data?.summary || {
    totalExpense: 0,
    totalIncome: 0,
    netSavings: 0,
    savingsRate: 0,
    activeBudget: 0,
    budgetRemaining: 0,
    budgetUsedPercent: 0,
    byCategory: [],
  };
  const monthlySeries = data?.monthlySeries || [];

  const activeLabel =
    selectedMonth === 'all'
      ? 'All 2027'
      : `${MONTH_NAMES[Number(selectedMonth) - 1]} 2027`;

  const allFilterNames = [
    ...new Set([
      ...EXPENSE_CATEGORIES.map((c) => c.name),
      ...INCOME_CATEGORIES.map((c) => c.name),
    ]),
  ];

  return (
    <div className="space-y-5">
      {/* Compact Header Banner + Equal-Size Month Switcher */}
      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className="relative px-6 py-5">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage: `linear-gradient(95deg, #FFFFFF 48%, rgba(255,255,255,0.6) 80%, rgba(255,255,255,0.2) 100%), url(${EXPENSE_BANNER_IMAGE})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  Money &amp; Expenses · {activeLabel}
                </h2>
                {toast && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <Check className="h-3 w-3" />
                    {toast}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-muted">
                Track everything you earn and spend across 2027.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-ink shadow-sm transition hover:bg-canvas"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={openBudgetEditor}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-sm transition ${
                  monthlyBudget === 0
                    ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    : 'border-line bg-white text-ink hover:bg-canvas'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                {monthlyBudget > 0
                  ? `Budget: ${formatMoney(monthlyBudget, currency)}/mo`
                  : 'Set Monthly Budget'}
              </button>
            </div>
          </div>
        </div>

        {/* Clean Equal-Size Month Filter Grid */}
        <div className="border-t border-line bg-canvas/60 px-4 py-3">
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
            <button
              type="button"
              onClick={() => handleMonthChange('all')}
              className={`rounded-lg py-2 text-center text-xs font-bold transition ${
                selectedMonth === 'all'
                  ? 'bg-ink text-white shadow-sm'
                  : 'border border-line bg-white text-muted hover:text-ink'
              }`}
            >
              All
            </button>
            {MONTH_SHORT.map((label, idx) => {
              const m = String(idx + 1);
              const active = String(selectedMonth) === m;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleMonthChange(m)}
                  className={`rounded-lg py-2 text-center text-xs font-bold transition ${
                    active
                      ? 'bg-ink text-white shadow-sm'
                      : 'border border-line bg-white text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {showBudgetEdit && (
          <form
            onSubmit={handleSaveBudget}
            className="animate-view flex flex-wrap items-end gap-3 border-t border-line bg-white px-6 py-4"
          >
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Currency
              </label>
              <div className="mt-1 flex gap-1">
                {CURRENCIES.map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setBudgetDraft((b) => ({ ...b, currency: cur }))}
                    className={`h-9 w-9 rounded-lg border text-sm font-bold transition ${
                      budgetDraft.currency === cur
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-canvas text-ink'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Monthly Budget ({budgetDraft.currency})
              </label>
              <input
                type="number"
                min="0"
                value={budgetDraft.monthlyBudget}
                onChange={(e) =>
                  setBudgetDraft((b) => ({ ...b, monthlyBudget: e.target.value }))
                }
                className="tabular-nums mt-1 h-9 w-40 rounded-lg border border-line bg-canvas px-3 text-sm font-bold text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-9 rounded-lg bg-ink px-4 text-xs font-bold text-white hover:bg-ink/90"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowBudgetEdit(false)}
              className="h-9 rounded-lg border border-line px-3 text-xs font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
          </form>
        )}
      </section>

      {/* 3 BIG, EQUAL-SIZE SUMMARY CARDS: TOTAL EARNED | TOTAL SPENT | BALANCE */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#C6E6CE] bg-[#F2FAF4] p-6 shadow-card">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#2F7241]">
            Total Earned
          </span>
          <div className="tabular-nums mt-2 font-display text-4xl font-extrabold text-[#1F542D]">
            {formatMoney(summary.totalIncome, currency)}
          </div>
          <span className="mt-2 text-xs font-medium text-[#367F48]">
            All income logged ({activeLabel})
          </span>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#F5CECB] bg-[#FDF3F2] p-6 shadow-card">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#B6403A]">
            Total Spent
          </span>
          <div className="tabular-nums mt-2 font-display text-4xl font-extrabold text-[#9A2E28]">
            {formatMoney(summary.totalExpense, currency)}
          </div>
          <span className="mt-2 text-xs font-medium text-[#B6403A]">
            {summary.activeBudget > 0 ? (
              <>
                {summary.budgetUsedPercent}% of {formatMoney(summary.activeBudget, currency)} budget
              </>
            ) : (
              <button
                type="button"
                onClick={openBudgetEditor}
                className="underline decoration-dotted underline-offset-2 hover:opacity-80"
              >
                No budget set — click to set monthly limit
              </button>
            )}
          </span>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#C3DFEC] bg-[#EEF7FB] p-6 shadow-card">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#1F5E7A]">
            Balance Left
          </span>
          <div
            className="tabular-nums mt-2 font-display text-4xl font-extrabold"
            style={{ color: summary.netSavings >= 0 ? '#184A63' : '#9A2E28' }}
          >
            {summary.netSavings < 0 ? '-' : ''}
            {formatMoney(Math.abs(summary.netSavings), currency)}
          </div>
          <span className="mt-2 text-xs font-medium text-[#1F5E7A]">
            Earned − Spent · Saved rate: <strong>{summary.savingsRate}%</strong>
          </span>
        </div>
      </div>

      {/* Super-Simple Single-Row Quick Add / Edit */}
      <form
        onSubmit={handleSubmit}
        className={`rounded-2xl border p-5 shadow-card transition ${
          editingId ? 'border-ink bg-[#FFFDF8]' : 'border-line bg-white'
        }`}
      >
        {editingId && (
          <div className="mb-3 flex items-center justify-between text-xs font-bold text-ink">
            <span>Editing entry</span>
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-ink"
            >
              <X className="h-3 w-3" />
              Cancel
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          <div className="inline-flex w-fit rounded-xl border border-line bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => switchType('expense')}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                form.type === 'expense'
                  ? 'bg-[#DC6B65] text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              - Spent
            </button>
            <button
              type="button"
              onClick={() => switchType('income')}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                form.type === 'income'
                  ? 'bg-[#6CB87D] text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              + Earned
            </button>
          </div>

          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder={
              form.type === 'income'
                ? 'Where from? (Salary, Freelance)'
                : 'What for? (Lunch, Metro, Rent)'
            }
            className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none sm:min-w-[180px] sm:flex-1"
          />

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <input
              type="number"
              required
              min="0.01"
              step="any"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder={`Amount (${currency})`}
              className="tabular-nums w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm font-bold text-ink focus:border-ink focus:bg-white focus:outline-none sm:w-32"
            />

            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-medium text-ink focus:border-ink focus:bg-white focus:outline-none sm:w-auto"
            >
              {activeCategories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
              title="Date, payment mode, note"
            >
              More
              {showMore ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white transition hover:bg-ink/90 disabled:opacity-60"
            >
              {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editingId ? 'Save' : 'Add'}
            </button>
          </div>
        </div>

        {showMore && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Note
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Optional note"
                className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </form>

      {/* Main Split: History (left) | Monthly Summary & Categories (right) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-ink">
              History ({filteredList.length})
            </h3>
            <div className="flex items-center gap-2">
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-ink focus:outline-none"
              >
                <option value="All">All categories</option>
                {allFilterNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  className="w-32 rounded-lg border border-line bg-canvas py-1.5 pl-8 pr-2.5 text-xs text-ink focus:border-ink focus:bg-white focus:outline-none sm:w-40"
                />
              </div>
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-muted">
              No entries yet for {activeLabel}. Use the quick box above to add one!
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filteredList.map((item) => {
                const st = getCategoryStyle(item.category, item.type);
                const isInc = item.type === 'income';
                return (
                  <div
                    key={item._id}
                    className={`flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-canvas/70 ${
                      editingId === item._id ? 'bg-[#FFFDF2]' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold"
                        style={{
                          backgroundColor: isInc ? '#F0F8F2' : st.bg,
                          color: isInc ? '#2F7241' : st.text,
                        }}
                      >
                        {isInc ? 'IN' : item.category.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-muted">
                          {item.date} · {item.category} · {item.paymentMethod}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`tabular-nums mr-1 text-sm font-extrabold ${
                          isInc ? 'text-[#2F7241]' : 'text-[#B6403A]'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {formatMoney(item.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-line/60 hover:text-ink"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Clean Month-by-Month Earned vs Spent + Category Breakdown */}
        <div className="space-y-5 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[300px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-[#DCEEF2] text-[11px] font-extrabold uppercase tracking-wider text-ink">
                  <th className="px-3.5 py-2.5">Month</th>
                  <th className="px-2.5 py-2.5 text-right">Earned</th>
                  <th className="px-2.5 py-2.5 text-right">Spent</th>
                  <th className="px-3.5 py-2.5 text-right">Left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80 text-xs">
                {monthlySeries.map((row) => {
                  const left = row.income - row.expense;
                  const active = Number(selectedMonth) === row.month;
                  return (
                    <tr
                      key={row.month}
                      onClick={() =>
                        handleMonthChange(active ? 'all' : String(row.month))
                      }
                      className={`cursor-pointer transition hover:bg-canvas ${
                        active ? 'bg-[#EEF7FB]' : ''
                      }`}
                    >
                      <td className="px-3.5 py-2 font-semibold text-ink">
                        {row.name}
                      </td>
                      <td className="tabular-nums px-2.5 py-2 text-right font-semibold text-[#2F7241]">
                        {formatMoney(row.income, currency)}
                      </td>
                      <td className="tabular-nums px-2.5 py-2 text-right font-semibold text-[#B6403A]">
                        {formatMoney(row.expense, currency)}
                      </td>
                      <td
                        className={`tabular-nums px-3.5 py-2 text-right font-bold ${
                          left < 0 ? 'text-[#B6403A]' : 'text-ink'
                        }`}
                      >
                        {left < 0 ? '-' : ''}
                        {formatMoney(Math.abs(left), currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-ink">
              Spent by Category
            </h3>
            <div className="mt-3 space-y-2.5">
              {summary.byCategory
                .filter((c) => c.spent > 0)
                .map((cat) => {
                  const st = getCategoryStyle(cat.name);
                  return (
                    <div key={cat.name}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink">{cat.name}</span>
                        <span className="tabular-nums text-muted">
                          <strong className="text-ink">
                            {formatMoney(cat.spent, currency)}
                          </strong>{' '}
                          ({cat.share}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(5, cat.share))}%`,
                            backgroundColor: st.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              {summary.byCategory.every((c) => c.spent === 0) && (
                <p className="py-2 text-center text-xs text-muted">
                  No spending yet in {activeLabel}.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
