import { Category, Goal, Entry, Reflection, OverallGoal } from './models.js';

export const DEFAULT_CATEGORIES = [
  {
    key: 'MIND',
    name: 'MIND',
    color: '#DC6B65',
    bgTint: '#FDF1F0',
    textColor: '#C94E47',
    imageUrl: 'https://images.unsplash.com/photo-1546426094-f05af8db693a?auto=format&fit=crop&w=900&q=80',
    description: 'Clarity, focus, reading, and calm daily routines.',
    order: 0,
    goals: [
      { title: '20-min Walk', description: 'Daily unplugged walk outdoors.', trackingType: 'habit', monthlyTarget: 25, unit: 'days' },
      { title: 'Attention', description: 'Deep focus sessions without distractions.', trackingType: 'habit', monthlyTarget: 24, unit: 'days' },
      { title: 'Reading', description: 'Read 20+ pages daily.', trackingType: 'habit', monthlyTarget: 25, unit: 'days' },
    ],
  },
  {
    key: 'BODY',
    name: 'BODY',
    color: '#E7BA47',
    bgTint: '#FEF9E9',
    textColor: '#B5850B',
    imageUrl: 'https://images.unsplash.com/photo-1528319355578-ebbbc586afac?auto=format&fit=crop&w=900&q=80',
    description: 'Training, restorative sleep, and clean nutrition.',
    order: 1,
    goals: [
      { title: 'Fitness', description: 'Strength, cardio, or yoga sessions.', trackingType: 'habit', monthlyTarget: 20, unit: 'days' },
      { title: 'Wake up 4:30 AM', description: 'Daily wake-up at 4:30 AM sharp.', trackingType: 'habit', monthlyTarget: 26, unit: 'days' },
      { title: 'Sleep by 12:00 AM', description: 'Asleep by 12:00 AM midnight.', trackingType: 'habit', monthlyTarget: 26, unit: 'days' },
      { title: 'Food', description: 'Clean home-cooked meals.', trackingType: 'habit', monthlyTarget: 25, unit: 'days' },
    ],
  },
  {
    key: 'CAREER',
    name: 'CAREER',
    color: '#6CB87D',
    bgTint: '#F0F8F2',
    textColor: '#367F48',
    imageUrl: 'https://images.unsplash.com/photo-1504261473209-7ccd7f92b205?auto=format&fit=crop&w=900&q=80',
    description: 'Build rare depth and expand strategic breadth.',
    order: 2,
    goals: [
      { title: 'Depth', description: 'Focused craft hours building high-leverage skills.', trackingType: 'numeric', monthlyTarget: 40, unit: 'hrs' },
      { title: 'Breadth', description: 'Explore adjacent domains & experiments.', trackingType: 'numeric', monthlyTarget: 10, unit: 'hrs' },
    ],
  },
  {
    key: 'AI',
    name: 'AI',
    color: '#EC9A55',
    bgTint: '#FEF4EA',
    textColor: '#C9681B',
    imageUrl: 'https://images.unsplash.com/photo-1765046255505-083da4b856c8?auto=format&fit=crop&w=900&q=80',
    description: 'Stay ahead by testing modern AI workflows.',
    order: 3,
    goals: [
      { title: 'New AI tool', description: 'Deeply test and integrate new AI tools each month.', trackingType: 'numeric', monthlyTarget: 2, unit: 'tools' },
    ],
  },
];

export const DEFAULT_OVERALL_GOALS = [
  {
    title: 'Read 12 impactful books in 2027',
    category: 'MIND',
    color: '#DC6B65',
    bgTint: '#FDF1F0',
    textColor: '#C94E47',
    mode: 'numeric',
    currentValue: 0,
    targetValue: 12,
    unit: 'books',
    targetDate: '2027-12-31',
    note: '1 book every month.',
  },
  {
    title: 'Stay consistent with fitness & run 300 km',
    category: 'BODY',
    color: '#E7BA47',
    bgTint: '#FEF9E9',
    textColor: '#B5850B',
    mode: 'numeric',
    currentValue: 0,
    targetValue: 300,
    unit: 'km',
    targetDate: '2027-12-31',
    note: '25 km per month average.',
  },
  {
    title: 'Ship 4 meaningful career projects',
    category: 'CAREER',
    color: '#6CB87D',
    bgTint: '#F0F8F2',
    textColor: '#367F48',
    mode: 'milestones',
    targetDate: '2027-12-31',
    milestones: [
      { title: 'Q1 Project shipped', done: false },
      { title: 'Q2 Project shipped', done: false },
      { title: 'Q3 Project shipped', done: false },
      { title: 'Q4 Flagship launch', done: false },
    ],
    note: 'One real shipped outcome every quarter.',
  },
  {
    title: 'Master 12 new AI tools & workflows',
    category: 'AI',
    color: '#EC9A55',
    bgTint: '#FEF4EA',
    textColor: '#C9681B',
    mode: 'numeric',
    currentValue: 0,
    targetValue: 12,
    unit: 'tools',
    targetDate: '2027-12-31',
    note: 'Build a real workflow with each tool.',
  },
];

export async function claimOrSeedForUser(ownerId) {
  // If legacy records exist with ownerId: null, assign them to the first registering user
  const legacyCount = await Category.countDocuments({ ownerId: null });
  if (legacyCount > 0) {
    await Promise.all([
      Category.updateMany({ ownerId: null }, { $set: { ownerId } }),
      Goal.updateMany({ ownerId: null }, { $set: { ownerId } }),
      Entry.updateMany({ ownerId: null }, { $set: { ownerId } }),
      Reflection.updateMany({ ownerId: null }, { $set: { ownerId } }),
    ]);
  }
  await seedDefaultData({ ownerId, reset: false });
}

export async function seedDefaultData({ ownerId = null, reset = false } = {}) {
  if (!ownerId) return { seeded: false, message: 'No owner specified.' };

  if (reset) {
    await Promise.all([
      Entry.deleteMany({ ownerId }),
      Reflection.deleteMany({ ownerId }),
      Goal.deleteMany({ ownerId }),
      Category.deleteMany({ ownerId }),
    ]);
  }

  const existingCount = await Category.countDocuments({ ownerId });
  if (existingCount === 0) {
    for (const catDef of DEFAULT_CATEGORIES) {
      const { goals, ...catFields } = catDef;
      const category = await Category.create({ ...catFields, ownerId });
      for (let i = 0; i < goals.length; i += 1) {
        await Goal.create({
          ...goals[i],
          ownerId,
          categoryId: category._id,
          order: i,
          active: true,
        });
      }
    }
  }

  const existingOverall = await OverallGoal.countDocuments({ ownerId });
  if (existingOverall === 0) {
    for (const og of DEFAULT_OVERALL_GOALS) {
      await OverallGoal.create({ ...og, ownerId, year: 2027 });
    }
  }

  return { seeded: true, message: 'Seeded default 2027 tracker data.' };
}
