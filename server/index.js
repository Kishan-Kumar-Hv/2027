import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectMongo, getDbStatus } from './db.js';
import {
  User,
  Category,
  Goal,
  Entry,
  Reflection,
  Expense,
  Budget,
  OverallGoal,
} from './models.js';
import { claimOrSeedForUser, seedDefaultData } from './seed.js';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  getAuthUser,
  requireAuth,
} from './auth.js';
import {
  MONTH_NAMES,
  daysInMonth,
  computeEntryPercent,
  getGrade,
  getExpectedYearPace,
  getExpectedMonthPace,
  average,
} from './scoring.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function isHttpsReq(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
}

function requireDb(req, res, next) {
  const status = getDbStatus();
  if (!status.connected) {
    return res.status(503).json({
      error: status.error || 'Database not connected',
      db: status,
    });
  }
  return next();
}

const PALETTE_PRESETS = [
  { color: '#DC6B65', bgTint: '#FDF1F0', textColor: '#C94E47' },
  { color: '#E7BA47', bgTint: '#FEF9E9', textColor: '#B5850B' },
  { color: '#6CB87D', bgTint: '#F0F8F2', textColor: '#367F48' },
  { color: '#EC9A55', bgTint: '#FEF4EA', textColor: '#C9681B' },
  { color: '#6D8EDB', bgTint: '#EEF3FC', textColor: '#385BB5' },
  { color: '#58B0A8', bgTint: '#EDF8F7', textColor: '#2A7A73' },
  { color: '#9A7AD6', bgTint: '#F3EEFC', textColor: '#6745A8' },
  { color: '#DC7BA4', bgTint: '#FCEFF5', textColor: '#B04372' },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Bills & Rent',
  'Shopping',
  'Health',
  'Learning',
  'Subscriptions',
  'Fun',
  'Other',
];

function computeOverallGoalPercent(goal) {
  if (goal.mode === 'milestones') {
    const list = Array.isArray(goal.milestones) ? goal.milestones : [];
    if (!list.length) return 0;
    const doneCount = list.filter((m) => m.done).length;
    return Math.round((doneCount / list.length) * 100);
  }
  const target = Number(goal.targetValue) || 1;
  const current = Number(goal.currentValue) || 0;
  return Math.max(0, Math.round((current / target) * 100));
}

// Health check (public)
app.get('/api/health', (req, res) => {
  const db = getDbStatus();
  const user = getAuthUser(req);
  res.json({
    ok: true,
    db,
    authenticated: Boolean(user),
  });
});

app.post('/api/db/reconnect', async (req, res) => {
  dotenv.config({ override: true });
  const ok = await connectMongo();
  res.json({ ok, db: getDbStatus() });
});

// ========================
// AUTH ROUTES
// ========================
app.get('/api/auth/me', requireDb, async (req, res) => {
  const session = getAuthUser(req);
  if (!session) return res.status(401).json({ error: 'Not signed in' });
  const user = await User.findById(session.sub).select('_id name email createdAt').lean();
  if (!user) {
    clearSessionCookie(res, isHttpsReq(req));
    return res.status(401).json({ error: 'Session expired' });
  }
  return res.json({ user });
});

app.post('/api/auth/register', requireDb, async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || !email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter your name and a valid email.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const exists = await User.exists({ email });
    if (exists) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      passwordHash: hashPassword(password),
    });

    // Claim legacy ownerId:null records for the very first user, otherwise seed fresh
    const userCount = await User.countDocuments();
    if (userCount === 1) {
      await Promise.all([
        Expense.updateMany({ ownerId: null }, { $set: { ownerId: user._id } }),
        Budget.updateMany({ ownerId: null }, { $set: { ownerId: user._id } }),
      ]);
      await claimOrSeedForUser(user._id);
    } else {
      await seedDefaultData({ ownerId: user._id, reset: false });
    }

    const token = createSessionToken(user);
    setSessionCookie(res, token, isHttpsReq(req));
    res.status(201).json({
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', requireDb, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).lean();
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await seedDefaultData({ ownerId: user._id, reset: false });

    const token = createSessionToken(user);
    setSessionCookie(res, token, isHttpsReq(req));
    res.json({
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res, isHttpsReq(req));
  res.json({ ok: true });
});

// ========================
// PROTECTED DATA ROUTES
// ========================
app.post('/api/seed', requireDb, requireAuth, async (req, res, next) => {
  try {
    const reset = Boolean(req.body?.reset);
    const result = await seedDefaultData({ ownerId: req.user.sub, reset });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Year Dashboard
app.get('/api/dashboard', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const year = Number(req.query.year) || 2027;
    const [categories, goals, entries, reflections] = await Promise.all([
      Category.find({ ownerId }).sort({ order: 1, createdAt: 1 }).lean(),
      Goal.find({ ownerId, active: true }).sort({ order: 1, createdAt: 1 }).lean(),
      Entry.find({ ownerId, year }).lean(),
      Reflection.find({ ownerId, year }).lean(),
    ]);

    const entryMap = new Map();
    for (const e of entries) {
      entryMap.set(`${e.goalId.toString()}:${e.month}`, e);
    }

    const expectedYearPace = getExpectedYearPace(year);
    const goalsByCat = new Map();
    for (const g of goals) {
      const cid = g.categoryId.toString();
      if (!goalsByCat.has(cid)) goalsByCat.set(cid, []);
      goalsByCat.get(cid).push(g);
    }

    const monthlyCategoryScores = Array.from({ length: 12 }, () => ({}));

    // Track active months (any month where at least one goal has >0%)
    const activeMonthSet = new Set();

    const enrichedCategories = categories.map((cat) => {
      const catGoals = goalsByCat.get(cat._id.toString()) || [];
      const enrichedGoals = catGoals.map((goal) => {
        const monthlyPercents = [];
        for (let m = 1; m <= 12; m += 1) {
          const entry = entryMap.get(`${goal._id.toString()}:${m}`);
          const pct = computeEntryPercent(goal, entry);
          if (pct > 0) activeMonthSet.add(m);
          monthlyPercents.push(pct);
        }
        const yearPercent = average(monthlyPercents);
        return {
          ...goal,
          monthlyPercents,
          yearPercent,
          grade: getGrade(yearPercent, expectedYearPace),
        };
      });

      const monthlyScores = [];
      for (let m = 1; m <= 12; m += 1) {
        const monthPct = average(enrichedGoals.map((g) => g.monthlyPercents[m - 1]));
        monthlyScores.push(monthPct);
        monthlyCategoryScores[m - 1][cat.key] = monthPct;
      }

      const yearScore = average(monthlyScores);
      return {
        ...cat,
        hasGoals: enrichedGoals.length > 0,
        goals: enrichedGoals,
        monthlyScores,
        yearScore,
        grade: getGrade(yearScore, expectedYearPace),
      };
    });

    // Only include categories that actually have goals when computing TOTAL / YEAR averages
    const scoredCategories = enrichedCategories.filter((c) => c.hasGoals);
    const activeMonths = [...activeMonthSet].sort((a, b) => a - b);

    const matrix = MONTH_NAMES.map((name, idx) => {
      const monthNum = idx + 1;
      const byCategory = {};
      for (const cat of enrichedCategories) {
        byCategory[cat.key] = monthlyCategoryScores[idx][cat.key] ?? 0;
      }
      const catValues = scoredCategories.map(
        (cat) => monthlyCategoryScores[idx][cat.key] ?? 0
      );
      const total = average(catValues);
      return {
        month: monthNum,
        name,
        byCategory,
        total,
        grade: getGrade(total, getExpectedMonthPace(year, monthNum)),
      };
    });

    const activeMonthsAvg = activeMonths.length
      ? average(activeMonths.map((m) => matrix[m - 1].total))
      : 0;

    const yearRow = {
      byCategory: Object.fromEntries(enrichedCategories.map((c) => [c.key, c.yearScore])),
      total: average(scoredCategories.map((c) => c.yearScore)),
    };

    res.json({
      year,
      expectedYearPace,
      overallScore: yearRow.total,
      activeMonthsAvg,
      activeMonthsCount: activeMonths.length,
      overallGrade: getGrade(yearRow.total, expectedYearPace),
      categories: enrichedCategories,
      matrix,
      yearRow,
      reflections,
      totalGoals: goals.length,
    });
  } catch (err) {
    next(err);
  }
});

// Single Month View
app.get('/api/months/:month', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const year = Number(req.query.year) || 2027;
    const month = Number(req.params.month);
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ error: 'Month must be between 1 and 12' });
    }

    const totalDays = daysInMonth(year, month);
    const expectedPace = getExpectedMonthPace(year, month);

    const [categories, goals, entries, reflection] = await Promise.all([
      Category.find({ ownerId }).sort({ order: 1, createdAt: 1 }).lean(),
      Goal.find({ ownerId, active: true }).sort({ order: 1, createdAt: 1 }).lean(),
      Entry.find({ ownerId, year, month }).lean(),
      Reflection.findOne({ ownerId, year, month }).lean(),
    ]);

    const entryByGoal = new Map();
    for (const e of entries) {
      entryByGoal.set(e.goalId.toString(), e);
    }

    const goalsByCat = new Map();
    for (const g of goals) {
      const cid = g.categoryId.toString();
      if (!goalsByCat.has(cid)) goalsByCat.set(cid, []);
      goalsByCat.get(cid).push(g);
    }

    const enrichedCategories = categories.map((cat) => {
      const catGoals = goalsByCat.get(cat._id.toString()) || [];
      const enrichedGoals = catGoals.map((goal) => {
        const entry = entryByGoal.get(goal._id.toString()) || {
          completedDays: [],
          value: 0,
          manualPercent: null,
          note: '',
        };
        const percent = computeEntryPercent(goal, entry);
        return {
          ...goal,
          entry: {
            completedDays: entry.completedDays || [],
            value: entry.value || 0,
            manualPercent:
              typeof entry.manualPercent === 'number' ? entry.manualPercent : null,
            note: entry.note || '',
          },
          percent,
          grade: getGrade(percent, expectedPace),
        };
      });

      const monthScore = average(enrichedGoals.map((g) => g.percent));
      return {
        ...cat,
        goals: enrichedGoals,
        monthScore,
        grade: getGrade(monthScore, expectedPace),
      };
    });

    const overallScore = average(
      enrichedCategories.filter((c) => c.goals.length > 0).map((c) => c.monthScore)
    );

    res.json({
      year,
      month,
      name: MONTH_NAMES[month - 1],
      daysInMonth: totalDays,
      expectedPace,
      overallScore,
      overallGrade: getGrade(overallScore, expectedPace),
      categories: enrichedCategories,
      reflection: reflection || {
        year,
        month,
        highlight: '',
        bottleneck: '',
        nextMonthFocus: '',
      },
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/entries/:goalId/:month', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const { goalId } = req.params;
    const month = Number(req.params.month);
    const year = Number(req.body?.year) || 2027;
    const goal = await Goal.findOne({ _id: goalId, ownerId }).lean();
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const maxDays = daysInMonth(year, month);
    const update = { ownerId };

    if (Array.isArray(req.body.completedDays)) {
      update.completedDays = [
        ...new Set(
          req.body.completedDays
            .map((d) => Number(d))
            .filter((d) => Number.isInteger(d) && d >= 1 && d <= maxDays)
        ),
      ].sort((a, b) => a - b);
    }

    if (req.body.value !== undefined) {
      update.value = Math.max(0, Number(req.body.value) || 0);
    }

    if (req.body.manualPercent !== undefined) {
      update.manualPercent =
        req.body.manualPercent === null || req.body.manualPercent === ''
          ? null
          : Math.max(0, Number(req.body.manualPercent) || 0);
    }

    if (typeof req.body.note === 'string') {
      update.note = req.body.note;
    }

    const entry = await Entry.findOneAndUpdate(
      { goalId, year, month },
      { $set: update, $setOnInsert: { goalId, year, month } },
      { new: true, upsert: true }
    ).lean();

    const percent = computeEntryPercent(goal, entry);
    res.json({
      entry,
      percent,
      grade: getGrade(percent, getExpectedMonthPace(year, month)),
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/entries/:goalId/:month/toggle-day', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const { goalId } = req.params;
    const month = Number(req.params.month);
    const year = Number(req.body?.year) || 2027;
    const day = Number(req.body?.day);
    const maxDays = daysInMonth(year, month);

    if (!Number.isInteger(day) || day < 1 || day > maxDays) {
      return res.status(400).json({ error: `Day must be between 1 and ${maxDays}` });
    }

    const goal = await Goal.findOne({ _id: goalId, ownerId }).lean();
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const existing = await Entry.findOne({ goalId, year, month });
    let completedDays = existing ? [...existing.completedDays] : [];
    if (completedDays.includes(day)) {
      completedDays = completedDays.filter((d) => d !== day);
    } else {
      completedDays.push(day);
      completedDays.sort((a, b) => a - b);
    }

    const entry = await Entry.findOneAndUpdate(
      { goalId, year, month },
      {
        $set: { completedDays, manualPercent: null, ownerId },
        $setOnInsert: { goalId, year, month },
      },
      { new: true, upsert: true }
    ).lean();

    const percent = computeEntryPercent(goal, entry);
    res.json({
      entry,
      percent,
      grade: getGrade(percent, getExpectedMonthPace(year, month)),
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/reflections/:month', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const month = Number(req.params.month);
    const year = Number(req.body?.year) || 2027;
    const reflection = await Reflection.findOneAndUpdate(
      { ownerId, year, month },
      {
        $set: {
          highlight: String(req.body?.highlight || ''),
          bottleneck: String(req.body?.bottleneck || ''),
          nextMonthFocus: String(req.body?.nextMonthFocus || ''),
        },
        $setOnInsert: { ownerId, year, month },
      },
      { new: true, upsert: true }
    ).lean();
    res.json(reflection);
  } catch (err) {
    next(err);
  }
});

// Categories CRUD
app.post('/api/categories', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Category name is required' });

    const count = await Category.countDocuments({ ownerId });
    const preset = PALETTE_PRESETS[count % PALETTE_PRESETS.length];
    const baseKey = name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'PILLAR';
    const keyExists = await Category.exists({ ownerId, key: baseKey });

    const category = await Category.create({
      ownerId,
      key: keyExists ? `${baseKey}_${count + 1}` : baseKey,
      name: name.toUpperCase(),
      color: req.body?.color || preset.color,
      bgTint: req.body?.bgTint || preset.bgTint,
      textColor: req.body?.textColor || preset.textColor,
      imageUrl: String(req.body?.imageUrl || '').trim(),
      description: String(req.body?.description || '').trim(),
      order: count,
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/categories/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const allowed = ['name', 'color', 'bgTint', 'textColor', 'imageUrl', 'description', 'order'];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        update[field] = field === 'name' ? String(req.body[field]).trim().toUpperCase() : req.body[field];
      }
    }
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, ownerId },
      { $set: update },
      { new: true }
    );
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/categories/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const goals = await Goal.find({ ownerId, categoryId: req.params.id }).select('_id').lean();
    const goalIds = goals.map((g) => g._id);
    await Promise.all([
      Entry.deleteMany({ ownerId, goalId: { $in: goalIds } }),
      Goal.deleteMany({ ownerId, categoryId: req.params.id }),
      Category.findOneAndDelete({ _id: req.params.id, ownerId }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Goals CRUD
app.post('/api/goals', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const { categoryId, title, description, trackingType, monthlyTarget, unit } = req.body;
    if (!categoryId || !String(title || '').trim()) {
      return res.status(400).json({ error: 'Category and goal title are required' });
    }
    const count = await Goal.countDocuments({ ownerId, categoryId });
    const goal = await Goal.create({
      ownerId,
      categoryId,
      title: String(title).trim(),
      description: String(description || '').trim(),
      trackingType: trackingType === 'numeric' ? 'numeric' : 'habit',
      monthlyTarget: Math.max(1, Number(monthlyTarget) || 25),
      unit: String(unit || (trackingType === 'numeric' ? 'units' : 'days')).trim(),
      order: count,
      active: true,
    });
    res.status(201).json(goal);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/goals/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const allowed = ['categoryId', 'title', 'description', 'trackingType', 'monthlyTarget', 'unit', 'order', 'active'];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        update[field] =
          field === 'monthlyTarget'
            ? Math.max(1, Number(req.body[field]) || 1)
            : req.body[field];
      }
    }
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, ownerId },
      { $set: update },
      { new: true }
    );
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    res.json(goal);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/goals/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    await Promise.all([
      Entry.deleteMany({ ownerId, goalId: req.params.id }),
      Goal.findOneAndDelete({ _id: req.params.id, ownerId }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ========================
// 2027 OVERALL GOALS API
// ========================
app.get('/api/overall-goals', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const year = Number(req.query.year) || 2027;
    const docs = await OverallGoal.find({ ownerId, year }).sort({ createdAt: 1 }).lean();
    const goals = docs.map((g) => ({
      ...g,
      percent: computeOverallGoalPercent(g),
    }));
    const overallPercent = average(goals.map((g) => Math.min(100, g.percent)));
    const completedCount = goals.filter((g) => g.percent >= 100).length;
    res.json({
      year,
      overallPercent,
      completedCount,
      totalCount: goals.length,
      goals,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/overall-goals', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Goal title is required' });

    const count = await OverallGoal.countDocuments({ ownerId });
    const preset = PALETTE_PRESETS[count % PALETTE_PRESETS.length];
    const mode = req.body?.mode === 'milestones' ? 'milestones' : 'numeric';
    const milestones =
      mode === 'milestones' && Array.isArray(req.body?.milestones)
        ? req.body.milestones
            .map((m) => ({
              title: String(typeof m === 'string' ? m : m?.title || '').trim(),
              done: Boolean(typeof m === 'object' ? m?.done : false),
            }))
            .filter((m) => m.title)
        : [];

    const doc = await OverallGoal.create({
      ownerId,
      year: 2027,
      title,
      category: String(req.body?.category || 'CAREER').trim().toUpperCase(),
      color: req.body?.color || preset.color,
      bgTint: req.body?.bgTint || preset.bgTint,
      textColor: req.body?.textColor || preset.textColor,
      mode,
      currentValue: Math.max(0, Number(req.body?.currentValue) || 0),
      targetValue: Math.max(1, Number(req.body?.targetValue) || 100),
      unit: String(req.body?.unit || '%').trim(),
      targetDate: String(req.body?.targetDate || '2027-12-31'),
      milestones,
      note: String(req.body?.note || '').trim(),
    });
    res.status(201).json({ ...doc.toObject(), percent: computeOverallGoalPercent(doc) });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/overall-goals/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const allowed = [
      'title',
      'category',
      'color',
      'bgTint',
      'textColor',
      'mode',
      'currentValue',
      'targetValue',
      'unit',
      'targetDate',
      'milestones',
      'note',
    ];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        if (field === 'currentValue') update.currentValue = Math.max(0, Number(req.body.currentValue) || 0);
        else if (field === 'targetValue') update.targetValue = Math.max(1, Number(req.body.targetValue) || 1);
        else update[field] = req.body[field];
      }
    }
    const doc = await OverallGoal.findOneAndUpdate(
      { _id: req.params.id, ownerId },
      { $set: update },
      { new: true }
    ).lean();
    if (!doc) return res.status(404).json({ error: 'Overall goal not found' });
    res.json({ ...doc, percent: computeOverallGoalPercent(doc) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/overall-goals/:id/toggle-milestone', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const milestoneId = req.body?.milestoneId;
    const doc = await OverallGoal.findOne({ _id: req.params.id, ownerId });
    if (!doc) return res.status(404).json({ error: 'Overall goal not found' });
    const ms = doc.milestones.id(milestoneId);
    if (!ms) return res.status(404).json({ error: 'Milestone not found' });
    ms.done = !ms.done;
    await doc.save();
    res.json({ ...doc.toObject(), percent: computeOverallGoalPercent(doc) });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/overall-goals/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    await OverallGoal.findOneAndDelete({ _id: req.params.id, ownerId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ========================
// EXPENSES & BUDGET API
// ========================
async function getOrCreateBudget(ownerId, year) {
  let doc = await Budget.findOne({ ownerId, year }).lean();
  if (!doc) {
    doc = (
      await Budget.create({
        ownerId,
        year,
        currency: '₹',
        monthlyBudget: 30000,
        categoryLimits: {},
      })
    ).toObject();
  }
  return {
    year: doc.year,
    currency: doc.currency || '₹',
    monthlyBudget: Number(doc.monthlyBudget) || 0,
    categoryLimits:
      doc.categoryLimits instanceof Map
        ? Object.fromEntries(doc.categoryLimits)
        : doc.categoryLimits || {},
  };
}

app.get('/api/expenses', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const year = Number(req.query.year) || 2027;
    const monthParam = req.query.month;
    const filterMonth =
      monthParam && monthParam !== 'all' ? Number(monthParam) : null;

    const [budget, allExpenses] = await Promise.all([
      getOrCreateBudget(ownerId, year),
      Expense.find({ ownerId, year }).sort({ date: -1, createdAt: -1 }).lean(),
    ]);

    const monthlySeries = MONTH_NAMES.map((name, idx) => {
      const m = idx + 1;
      let expense = 0;
      let income = 0;
      for (const item of allExpenses) {
        if (item.month === m) {
          if (item.type === 'income') income += Number(item.amount) || 0;
          else expense += Number(item.amount) || 0;
        }
      }
      const budgetVal = budget.monthlyBudget;
      const budgetUsedPercent =
        budgetVal > 0 ? Math.round((expense / budgetVal) * 100) : 0;
      const savedPercent =
        income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
      return {
        month: m,
        name,
        expense: Math.round(expense * 100) / 100,
        income: Math.round(income * 100) / 100,
        budget: budgetVal,
        budgetUsedPercent,
        savedPercent,
      };
    });

    const filtered = filterMonth
      ? allExpenses.filter((e) => e.month === filterMonth)
      : allExpenses;

    let totalExpense = 0;
    let totalIncome = 0;
    const byCategoryMap = {};
    const paymentMap = { UPI: 0, Card: 0, Cash: 0, Bank: 0 };

    for (const item of filtered) {
      const amt = Number(item.amount) || 0;
      if (item.type === 'income') {
        totalIncome += amt;
      } else {
        totalExpense += amt;
        byCategoryMap[item.category] = (byCategoryMap[item.category] || 0) + amt;
        paymentMap[item.paymentMethod] =
          (paymentMap[item.paymentMethod] || 0) + amt;
      }
    }

    const activeBudget = filterMonth
      ? budget.monthlyBudget
      : budget.monthlyBudget * 12;

    const byCategory = DEFAULT_EXPENSE_CATEGORIES.map((name) => {
      const spent = Math.round((byCategoryMap[name] || 0) * 100) / 100;
      const baseLimit = Number(budget.categoryLimits?.[name]) || 0;
      const limit = filterMonth ? baseLimit : baseLimit * 12;
      const share = totalExpense > 0 ? Math.round((spent / totalExpense) * 100) : 0;
      return { name, spent, share, limit, limitUsedPercent: limit > 0 ? Math.round((spent / limit) * 100) : 0 };
    });

    // Include any custom categories present in expense data
    for (const [catName, amt] of Object.entries(byCategoryMap)) {
      if (!DEFAULT_EXPENSE_CATEGORIES.includes(catName)) {
        const spent = Math.round(amt * 100) / 100;
        byCategory.push({
          name: catName,
          spent,
          share: totalExpense > 0 ? Math.round((spent / totalExpense) * 100) : 0,
          limit: 0,
          limitUsedPercent: 0,
        });
      }
    }

    const budgetUsedPercent =
      activeBudget > 0 ? Math.round((totalExpense / activeBudget) * 100) : 0;
    const netSavings = Math.round((totalIncome - totalExpense) * 100) / 100;
    const savingsRate =
      totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

    res.json({
      year,
      month: filterMonth || 'all',
      budget,
      expenses: filtered,
      summary: {
        totalExpense: Math.round(totalExpense * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        netSavings,
        savingsRate,
        activeBudget,
        budgetRemaining: Math.round((activeBudget - totalExpense) * 100) / 100,
        budgetUsedPercent,
        count: filtered.length,
        byCategory: byCategory.sort((a, b) => b.spent - a.spent),
        paymentBreakdown: paymentMap,
      },
      monthlySeries,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/expenses', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const title = String(req.body?.title || '').trim();
    const amount = Number(req.body?.amount);
    if (!title || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid title and positive amount are required' });
    }
    const year = Number(req.body?.year) || 2027;
    const rawDate = String(req.body?.date || `${year}-01-01`).slice(0, 10);
    const parsedMonth = Number(rawDate.split('-')[1]);
    const month =
      Number(req.body?.month) ||
      (parsedMonth >= 1 && parsedMonth <= 12 ? parsedMonth : 1);

    const expense = await Expense.create({
      ownerId,
      year,
      month,
      date: rawDate,
      type: req.body?.type === 'income' ? 'income' : 'expense',
      title,
      amount: Math.round(amount * 100) / 100,
      category: String(req.body?.category || 'Other').trim(),
      paymentMethod: ['UPI', 'Card', 'Cash', 'Bank'].includes(req.body?.paymentMethod)
        ? req.body.paymentMethod
        : 'UPI',
      note: String(req.body?.note || '').trim(),
    });
    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/expenses/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const allowed = ['title', 'amount', 'category', 'type', 'paymentMethod', 'date', 'note', 'month'];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        update[field] = field === 'amount' ? Math.max(0, Number(req.body.amount) || 0) : req.body[field];
      }
    }
    if (update.date && !update.month) {
      const m = Number(String(update.date).split('-')[1]);
      if (m >= 1 && m <= 12) update.month = m;
    }
    const doc = await Expense.findOneAndUpdate(
      { _id: req.params.id, ownerId },
      { $set: update },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'Expense not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/expenses/:id', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, ownerId });
    if (!deleted) return res.status(404).json({ error: 'Expense not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.put('/api/budgets', requireDb, requireAuth, async (req, res, next) => {
  try {
    const ownerId = req.user.sub;
    const year = Number(req.body?.year) || 2027;
    const update = {};
    if (typeof req.body?.currency === 'string' && req.body.currency.trim()) {
      update.currency = req.body.currency.trim().slice(0, 3);
    }
    if (req.body?.monthlyBudget !== undefined) {
      update.monthlyBudget = Math.max(0, Number(req.body.monthlyBudget) || 0);
    }
    if (req.body?.categoryLimits && typeof req.body.categoryLimits === 'object') {
      update.categoryLimits = req.body.categoryLimits;
    }
    const budget = await Budget.findOneAndUpdate(
      { ownerId, year },
      { $set: update, $setOnInsert: { ownerId, year } },
      { new: true, upsert: true }
    ).lean();
    res.json(budget);
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, _next) => {
  console.error('[api error]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const distDir = path.join(__dirname, '..', 'dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function start() {
  await connectMongo();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[api] 2027 Tracker server listening on http://localhost:${PORT}`);
  });
}

start();
