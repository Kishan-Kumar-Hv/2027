import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Plus,
  LayoutGrid,
  Flag,
  Wallet,
  LogOut,
  Download,
} from 'lucide-react';
import { api } from './api.js';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  HERO_IMAGE,
  getActiveMonthIndex,
  formatMoney,
  downloadCsv,
} from './scoring.js';
import AuthView from './components/AuthView.jsx';
import AtlasBanner from './components/AtlasBanner.jsx';
import PillarCard from './components/PillarCard.jsx';
import MatrixTable from './components/MatrixTable.jsx';
import GradeLegend from './components/GradeLegend.jsx';
import MonthView from './components/MonthView.jsx';
import ExpenseView from './components/ExpenseView.jsx';
import OverallGoalsView from './components/OverallGoalsView.jsx';
import GoalManagerModal from './components/GoalManagerModal.jsx';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState(null);

  const [activeTab, setActiveTab] = useState('year'); // 'year' | 'overall' | 'expenses' | 1..12
  const [dbStatus, setDbStatus] = useState({ connected: false, checking: true });
  const [retrying, setRetrying] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [monthData, setMonthData] = useState(null);
  const [overallData, setOverallData] = useState(null);
  const [expenseMonth, setExpenseMonth] = useState('all');
  const [expenseData, setExpenseData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [monthLoading, setMonthLoading] = useState(false);
  const [overallLoading, setOverallLoading] = useState(false);
  const [expenseLoading, setExpenseLoading] = useState(false);

  const [modal, setModal] = useState({
    open: false,
    mode: 'goal',
    goal: null,
    category: null,
  });

  const activeMonthNum = getActiveMonthIndex();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDashboard(2027);
      setDashboard(data);
    } catch (err) {
      if (err.status === 401) setUser(null);
      if (err.db) setDbStatus({ ...err.db, checking: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMonth = useCallback(async (m) => {
    setMonthLoading(true);
    try {
      const data = await api.getMonth(m, 2027);
      setMonthData(data);
    } catch (err) {
      if (err.status === 401) setUser(null);
    } finally {
      setMonthLoading(false);
    }
  }, []);

  const loadOverall = useCallback(async () => {
    setOverallLoading(true);
    try {
      const data = await api.getOverallGoals(2027);
      setOverallData(data);
    } catch (err) {
      if (err.status === 401) setUser(null);
    } finally {
      setOverallLoading(false);
    }
  }, []);

  const loadExpenses = useCallback(
    async (m = expenseMonth) => {
      setExpenseLoading(true);
      try {
        const data = await api.getExpenses(m, 2027);
        setExpenseData(data);
      } catch (err) {
        if (err.status === 401) setUser(null);
      } finally {
        setExpenseLoading(false);
      }
    },
    [expenseMonth]
  );

  const bootstrap = useCallback(async () => {
    try {
      const health = await api.health();
      setDbStatus({ ...health.db, checking: false });
      if (!health.db.connected) {
        setAuthChecking(false);
        setLoading(false);
        return;
      }
      try {
        const me = await api.me();
        setUser(me.user);
      } catch {
        setUser(null);
      }
    } catch {
      setDbStatus({
        connected: false,
        checking: false,
        error: 'API server is offline. Start it with npm run dev.',
      });
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (user && dbStatus.connected) {
      loadDashboard();
      loadOverall();
      loadExpenses(expenseMonth);
    }
  }, [user, dbStatus.connected]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user || !dbStatus.connected) return;
    if (typeof activeTab === 'number') loadMonth(activeTab);
    if (activeTab === 'overall') loadOverall();
  }, [activeTab, user, dbStatus.connected, loadMonth, loadOverall]);

  useEffect(() => {
    if (user && dbStatus.connected && activeTab === 'expenses') {
      loadExpenses(expenseMonth);
    }
  }, [expenseMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExportYearCsv = () => {
    if (!dashboard) return;
    const header = ['Month', ...dashboard.categories.map((c) => c.name), 'TOTAL'];
    const rows = [
      header,
      ...dashboard.matrix.map((r) => [
        r.name,
        ...dashboard.categories.map((c) => `${r.byCategory[c.key] ?? 0}%`),
        `${r.total}%`,
      ]),
      [
        'YEAR',
        ...dashboard.categories.map((c) => `${dashboard.yearRow.byCategory[c.key] ?? 0}%`),
        `${dashboard.yearRow.total}%`,
      ],
    ];
    downloadCsv('2027-year-progress.csv', rows);
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setDashboard(null);
    setMonthData(null);
    setOverallData(null);
    setExpenseData(null);
    setActiveTab('year');
  };

  const handleRetryDb = async () => {
    setRetrying(true);
    try {
      const res = await api.reconnectDb();
      setDbStatus({ ...res.db, checking: false });
      if (res.db.connected) await bootstrap();
    } finally {
      setRetrying(false);
    }
  };

  const refreshAll = async () => {
    await loadDashboard();
    if (typeof activeTab === 'number') await loadMonth(activeTab);
  };

  const handleSaveGoal = async (payload, goalId) => {
    if (goalId) await api.updateGoal(goalId, payload);
    else await api.createGoal(payload);
    await refreshAll();
  };

  const handleDeleteGoal = async (goalId) => {
    await api.deleteGoal(goalId);
    await refreshAll();
  };

  const handleSaveCategory = async (payload, categoryId) => {
    if (categoryId) await api.updateCategory(categoryId, payload);
    else await api.createCategory(payload);
    await refreshAll();
  };

  const handleDeleteCategory = async (categoryId) => {
    await api.deleteCategory(categoryId);
    await refreshAll();
  };

  const openGoalModal = (category = null, goal = null) => {
    setModal({ open: true, mode: 'goal', category, goal });
  };

  const openCategoryModal = (category = null) => {
    setModal({ open: true, mode: 'category', category, goal: null });
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink font-display text-lg font-extrabold text-white">
            27
          </div>
          <p className="text-xs font-semibold text-muted">Loading 2027 Tracker…</p>
        </div>
      </div>
    );
  }

  if (!dbStatus.connected && !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <AtlasBanner dbStatus={dbStatus} onRetry={handleRetryDb} retrying={retrying} />
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={(u) => setUser(u)} />;
  }

  const overallGrade = dashboard?.overallGrade || {
    label: 'READY FOR 2027',
    bg: '#E8F4FA',
    text: '#1F5E7A',
  };
  const currency = expenseData?.budget?.currency || '₹';
  const initials = (user.name || user.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-canvas pb-12 text-ink">
      {/* Clean Top Navigation Header + Visible Equal-Size Month Chooser */}
      <header className="border-b border-line bg-white/95 backdrop-blur-md sm:sticky sm:top-0 sm:z-30">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <button
            type="button"
            onClick={() => setActiveTab('year')}
            className="flex items-center gap-2 text-left sm:gap-2.5"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink font-display text-xs font-extrabold text-white sm:h-9 sm:w-9 sm:text-sm">
              27
            </div>
            <div className="leading-tight">
              <div className="font-display text-xs font-extrabold tracking-tight text-ink sm:text-sm">
                2027 TRACKER
              </div>
              <div className="text-[10px] text-muted sm:text-[11px]">{user.name}</div>
            </div>
          </button>

          {/* Clean Centered Primary Switcher (full-width row 2 on mobile) */}
          <nav
            aria-label="Main sections"
            className="order-3 grid w-full grid-cols-3 items-center gap-1 rounded-xl border border-line bg-canvas p-1 sm:order-none sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              onClick={() => setActiveTab('year')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition duration-200 sm:px-3.5 ${
                activeTab === 'year'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Year View</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('overall')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition duration-200 sm:px-3.5 ${
                activeTab === 'overall'
                  ? 'bg-white text-[#1F5E7A] shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>2027 Goals</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition duration-200 sm:px-3.5 ${
                activeTab === 'expenses'
                  ? 'bg-white text-[#286336] shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Expenses</span>
            </button>
          </nav>

          {/* Actions + User Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => openCategoryModal(null)}
              className="hidden items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-ink transition hover:bg-canvas sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Pillar
            </button>
            <button
              type="button"
              onClick={() => openGoalModal(null, null)}
              className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-1.5 text-xs font-bold text-white transition hover:bg-ink/90 sm:px-3.5 sm:py-2"
            >
              <Plus className="h-3.5 w-3.5" />
              Goal
            </button>
            <div className="ml-0.5 flex items-center gap-1.5 border-l border-line pl-2 sm:ml-1 sm:pl-2.5">
              <span
                title={user.email}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DCEEF2] text-[11px] font-extrabold text-[#184A63]"
              >
                {initials}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ALWAYS VISIBLE, EQUAL-SIZE 12-MONTH CHOOSER AT THE TOP */}
        <div className="border-t border-line bg-canvas/80">
          <div className="mx-auto max-w-[1280px] px-3 py-2 sm:px-6">
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-12 sm:gap-1.5">
              {MONTH_SHORT.map((label, idx) => {
                const m = idx + 1;
                const isSelected = activeTab === m;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveTab(m)}
                    title={`Open ${MONTH_NAMES[idx]} 2027`}
                    className={`rounded-lg py-1.5 text-center text-[11px] font-bold transition duration-200 sm:text-xs ${
                      isSelected
                        ? 'bg-ink text-white shadow-sm'
                        : 'border border-line bg-white text-ink/75 hover:border-ink/30 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with Smooth View Transitions */}
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        <AtlasBanner
          dbStatus={dbStatus}
          onRetry={handleRetryDb}
          retrying={retrying}
        />

        <div key={String(activeTab)} className="animate-view">
          {activeTab === 'overall' && (
            <OverallGoalsView
              data={overallData}
              loading={overallLoading}
              onRefresh={loadOverall}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpenseView
              selectedMonth={expenseMonth}
              onSelectMonth={setExpenseMonth}
              data={expenseData}
              loading={expenseLoading}
              onRefresh={() => loadExpenses(expenseMonth)}
            />
          )}

          {activeTab === 'year' && (
            <div className="space-y-6">
              {/* Compact Hero Strip */}
              <section className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: `linear-gradient(95deg, #FFFFFF 45%, rgba(255,255,255,0.68) 76%, rgba(255,255,255,0.2) 100%), url(${HERO_IMAGE})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
                <div className="relative flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                      2027 Tracker
                    </h1>
                    <p className="mt-0.5 text-sm text-muted">
                      Welcome back, {user.name.split(' ')[0]}. Pick any month above to track your progress.
                    </p>
                  </div>

                  {dashboard && (
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-4 rounded-2xl border border-line bg-white/95 px-5 py-3 shadow-sm">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                            Year Score
                          </div>
                          <div className="tabular-nums font-display text-3xl font-extrabold text-ink">
                            {dashboard.overallScore}%
                          </div>
                        </div>
                        <div className="h-9 w-px bg-line" />
                        <div>
                          <span
                            className="inline-block rounded-lg px-2.5 py-1 text-[10px] font-extrabold tracking-wide"
                            style={{
                              backgroundColor: overallGrade.bg,
                              color: overallGrade.text,
                            }}
                          >
                            {overallGrade.label}
                          </span>
                          <div className="mt-1 text-[11px] text-muted">
                            {dashboard.activeMonthsCount > 0 ? (
                              <>
                                So far avg: <strong className="text-ink">{dashboard.activeMonthsAvg}%</strong> ({dashboard.activeMonthsCount} active mo)
                              </>
                            ) : (
                              <>
                                {dashboard.totalGoals} goals · {dashboard.categories.length} pillars
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleExportYearCsv}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white/95 px-3 py-2 text-xs font-bold text-ink shadow-sm transition hover:bg-canvas"
                        title="Download 2027 Year View CSV"
                      >
                        <Download className="h-3.5 w-3.5" />
                        CSV
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {loading && !dashboard ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-[248px] animate-pulse rounded-2xl border border-line bg-white"
                      />
                    ))}
                  </div>
                  <div className="h-[460px] animate-pulse rounded-2xl border border-line bg-white lg:col-span-5" />
                </div>
              ) : dashboard ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:col-span-7">
                      {dashboard.categories.map((cat) => (
                        <PillarCard
                          key={cat._id}
                          category={cat}
                          onAddGoal={(c) => openGoalModal(c, null)}
                          onEditGoal={(g, c) => openGoalModal(c, g)}
                          onEditCategory={(c) => openCategoryModal(c)}
                          onOpenMonth={(m) => setActiveTab(m)}
                        />
                      ))}
                    </div>

                    <div className="space-y-5 lg:col-span-5">
                      <button
                        type="button"
                        onClick={() => setActiveTab(activeMonthNum)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#BBDCE7] bg-[#DCEEF2] px-5 py-3.5 font-display text-sm font-extrabold tracking-wider text-ink shadow-card transition hover:bg-[#CDE6EC]"
                      >
                        <span>
                          OPEN {MONTH_NAMES[activeMonthNum - 1].toUpperCase()} 2027
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <MatrixTable
                        categories={dashboard.categories}
                        matrix={dashboard.matrix}
                        yearRow={dashboard.yearRow}
                        onOpenMonth={(m) => setActiveTab(m)}
                      />

                      <GradeLegend />
                    </div>
                  </div>

                  {/* Balanced Bottom Snapshots: 2027 Overall Goals % + Money Snapshot */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <button
                      type="button"
                      onClick={() => setActiveTab('overall')}
                      className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 text-left shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift lg:col-span-4"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8F4FA] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1F5E7A]">
                          <Flag className="h-3.5 w-3.5" />
                          2027 Overall Goals
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted" />
                      </div>
                      <div className="mt-4">
                        <div className="flex items-end justify-between">
                          <span className="tabular-nums font-display text-4xl font-extrabold text-ink">
                            {overallData?.overallPercent || 0}%
                          </span>
                          <span className="text-xs font-semibold text-muted">
                            {overallData?.completedCount || 0} / {overallData?.totalCount || 0} completed
                          </span>
                        </div>
                        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                          <div
                            className="h-full rounded-full bg-[#6CB87D]"
                            style={{
                              width: `${Math.min(100, overallData?.overallPercent || 0)}%`,
                              transition: 'width 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                          />
                        </div>
                      </div>
                    </button>

                    <section className="rounded-2xl border border-line bg-white p-5 shadow-card lg:col-span-8">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0F8F2] text-[#2F7241]">
                            <Wallet className="h-4 w-4" />
                          </span>
                          <div>
                            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-ink">
                              2027 Money Snapshot
                            </h2>
                            <p className="text-xs text-muted">
                              Total earned vs spent across the year
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('expenses')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-bold text-ink transition hover:bg-line/40"
                        >
                          Open Expenses
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-[#C6E6CE] bg-[#F2FAF4] px-4 py-3">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#2F7241]">
                            Total Earned
                          </div>
                          <div className="tabular-nums mt-1 font-display text-xl font-extrabold text-[#1F542D]">
                            {formatMoney(expenseData?.summary?.totalIncome || 0, currency)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#F5CECB] bg-[#FDF3F2] px-4 py-3">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#B6403A]">
                            Total Spent
                          </div>
                          <div className="tabular-nums mt-1 font-display text-xl font-extrabold text-[#9A2E28]">
                            {formatMoney(expenseData?.summary?.totalExpense || 0, currency)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#C3DFEC] bg-[#EEF7FB] px-4 py-3">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1F5E7A]">
                            Balance Left
                          </div>
                          <div className="tabular-nums mt-1 font-display text-xl font-extrabold text-[#184A63]">
                            {formatMoney(expenseData?.summary?.netSavings || 0, currency)}
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {typeof activeTab === 'number' && (
            <MonthView
              month={activeTab}
              data={monthData}
              loading={monthLoading}
              onSelectMonth={(m) => setActiveTab(m)}
              onRefresh={refreshAll}
              onAddGoal={(cat) => openGoalModal(cat, null)}
              onEditGoal={(goal, cat) => openGoalModal(cat, goal)}
            />
          )}
        </div>
      </main>

      <GoalManagerModal
        open={modal.open}
        mode={modal.mode}
        categories={dashboard?.categories || []}
        initialGoal={modal.goal}
        initialCategory={modal.category}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onSaveGoal={handleSaveGoal}
        onDeleteGoal={handleDeleteGoal}
        onSaveCategory={handleSaveCategory}
        onDeleteCategory={handleDeleteCategory}
      />
    </div>
  );
}
