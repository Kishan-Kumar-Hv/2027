import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);
userSchema.index({ email: 1 }, { unique: true });

const categorySchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    key: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    color: { type: String, default: '#6CB87D' },
    bgTint: { type: String, default: '#F0F8F2' },
    textColor: { type: String, default: '#3C8D50' },
    imageUrl: { type: String, default: '' },
    description: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
categorySchema.index({ ownerId: 1, key: 1 }, { unique: true });

const goalSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    trackingType: {
      type: String,
      enum: ['habit', 'numeric'],
      default: 'habit',
    },
    monthlyTarget: { type: Number, required: true, min: 1, default: 25 },
    unit: { type: String, default: 'days', trim: true },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const entrySchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    goalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Goal',
      required: true,
      index: true,
    },
    year: { type: Number, required: true, default: 2027 },
    month: { type: Number, required: true, min: 1, max: 12 },
    completedDays: { type: [Number], default: [] },
    value: { type: Number, default: 0, min: 0 },
    manualPercent: { type: Number, default: null, min: 0 },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);
entrySchema.index({ goalId: 1, year: 1, month: 1 }, { unique: true });

const reflectionSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    year: { type: Number, required: true, default: 2027 },
    month: { type: Number, required: true, min: 1, max: 12 },
    highlight: { type: String, default: '' },
    bottleneck: { type: String, default: '' },
    nextMonthFocus: { type: String, default: '' },
  },
  { timestamps: true }
);
reflectionSchema.index({ ownerId: 1, year: 1, month: 1 }, { unique: true });

const expenseSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    year: { type: Number, required: true, default: 2027, index: true },
    month: { type: Number, required: true, min: 1, max: 12, index: true },
    date: { type: String, required: true },
    type: { type: String, enum: ['expense', 'income'], default: 'expense' },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, default: 'Food' },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Card', 'Cash', 'Bank'],
      default: 'UPI',
    },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);
expenseSchema.index({ ownerId: 1, year: 1, month: 1, date: -1 });

const budgetSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    year: { type: Number, required: true, default: 2027 },
    currency: { type: String, default: '₹' },
    monthlyBudget: { type: Number, default: 30000, min: 0 },
    categoryLimits: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);
budgetSchema.index({ ownerId: 1, year: 1 }, { unique: true });

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const overallGoalSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    year: { type: Number, default: 2027, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: 'CAREER', trim: true },
    color: { type: String, default: '#6CB87D' },
    bgTint: { type: String, default: '#F0F8F2' },
    textColor: { type: String, default: '#367F48' },
    mode: { type: String, enum: ['numeric', 'milestones'], default: 'numeric' },
    currentValue: { type: Number, default: 0, min: 0 },
    targetValue: { type: Number, default: 100, min: 1 },
    unit: { type: String, default: '%', trim: true },
    targetDate: { type: String, default: '2027-12-31' },
    milestones: { type: [milestoneSchema], default: [] },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const Goal = mongoose.models.Goal || mongoose.model('Goal', goalSchema);
export const Entry = mongoose.models.Entry || mongoose.model('Entry', entrySchema);
export const Reflection = mongoose.models.Reflection || mongoose.model('Reflection', reflectionSchema);
export const Expense = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
export const Budget = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);
export const OverallGoal = mongoose.models.OverallGoal || mongoose.model('OverallGoal', overallGoalSchema);
