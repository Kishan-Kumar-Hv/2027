export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1611850749061-b3f061800fad?auto=format&fit=crop&w=1600&q=80';

export const GUIDE_IMAGE =
  'https://images.unsplash.com/photo-1535688391459-479d308104f8?auto=format&fit=crop&w=900&q=80';

export const MONTH_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1634803828978-24dabef75a5e?auto=format&fit=crop&w=900&q=80';

export const EXPENSE_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1789551479810-96e50efdeebb?auto=format&fit=crop&w=1400&q=80';

export const EXPENSE_CATEGORIES = [
  { name: 'Food', color: '#DC6B65', bg: '#FDF1F0', text: '#C94E47' },
  { name: 'Transport', color: '#E7BA47', bg: '#FEF9E9', text: '#B5850B' },
  { name: 'Bills & Rent', color: '#6D8EDB', bg: '#EEF3FC', text: '#385BB5' },
  { name: 'Shopping', color: '#EC9A55', bg: '#FEF4EA', text: '#C9681B' },
  { name: 'Health', color: '#6CB87D', bg: '#F0F8F2', text: '#367F48' },
  { name: 'Learning', color: '#58B0A8', bg: '#EDF8F7', text: '#2A7A73' },
  { name: 'Subscriptions', color: '#9A7AD6', bg: '#F3EEFC', text: '#6745A8' },
  { name: 'Fun', color: '#DC7BA4', bg: '#FCEFF5', text: '#B04372' },
  { name: 'Other', color: '#8C918E', bg: '#F3F2EE', text: '#575B58' },
];

export const INCOME_CATEGORIES = [
  { name: 'Salary', color: '#6CB87D', bg: '#F0F8F2', text: '#2F7241' },
  { name: 'Freelance', color: '#58B0A8', bg: '#EDF8F7', text: '#2A7A73' },
  { name: 'Business', color: '#6D8EDB', bg: '#EEF3FC', text: '#385BB5' },
  { name: 'Investment', color: '#9A7AD6', bg: '#F3EEFC', text: '#6745A8' },
  { name: 'Bonus', color: '#E7BA47', bg: '#FEF9E9', text: '#B5850B' },
  { name: 'Gift', color: '#DC7BA4', bg: '#FCEFF5', text: '#B04372' },
  { name: 'Other', color: '#8C918E', bg: '#F3F2EE', text: '#575B58' },
];

export const PAYMENT_METHODS = ['UPI', 'Card', 'Cash', 'Bank'];

export const CURRENCIES = ['₹', '$', '€', '£'];

export function formatMoney(amount, currency = '₹') {
  const num = Number(amount) || 0;
  const locale = currency === '₹' ? 'en-IN' : 'en-US';
  return `${currency}${num.toLocaleString(locale, {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  })}`;
}

export function downloadCsv(filename, rows) {
  const escape = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const GRADE_LEGEND = [
  {
    label: 'SUPERHUMAN',
    range: '150% or more',
    bg: '#FDE68A',
    text: '#7C4D00',
    badgeBg: '#F4C44E',
  },
  {
    label: 'OVERACHIEVER',
    range: '101% to 149%',
    bg: '#DBEAFE',
    text: '#1D4ED8',
    badgeBg: '#DBEAFE',
  },
  {
    label: 'TARGET ACHIEVED',
    range: 'Exactly 100%',
    bg: '#DCFCE7',
    text: '#166534',
    badgeBg: '#DCFCE7',
  },
  {
    label: 'STRONG',
    range: '75% to 99%',
    bg: '#E0F2FE',
    text: '#0369A1',
    badgeBg: '#DCEEFB',
  },
  {
    label: 'ON TRACK',
    range: 'Below 75%, keeping up',
    bg: '#FEF3C7',
    text: '#92400E',
    badgeBg: '#FEF3C7',
  },
  {
    label: 'YOU NEED TO WORK HARD',
    range: 'Below 75%, fallen behind',
    bg: '#FDECEC',
    text: '#B91C1C',
    badgeBg: '#FDECEC',
  },
];

export const PALETTE_OPTIONS = [
  { label: 'Coral', color: '#DC6B65', bgTint: '#FDF1F0', textColor: '#C94E47' },
  { label: 'Amber', color: '#E7BA47', bgTint: '#FEF9E9', textColor: '#B5850B' },
  { label: 'Sage', color: '#6CB87D', bgTint: '#F0F8F2', textColor: '#367F48' },
  { label: 'Apricot', color: '#EC9A55', bgTint: '#FEF4EA', textColor: '#C9681B' },
  { label: 'Periwinkle', color: '#6D8EDB', bgTint: '#EEF3FC', textColor: '#385BB5' },
  { label: 'Teal', color: '#58B0A8', bgTint: '#EDF8F7', textColor: '#2A7A73' },
  { label: 'Lavender', color: '#9A7AD6', bgTint: '#F3EEFC', textColor: '#6745A8' },
  { label: 'Rose', color: '#DC7BA4', bgTint: '#FCEFF5', textColor: '#B04372' },
];

export const SUGGESTED_IMAGES = [
  {
    label: 'Reading & Calm',
    url: 'https://images.unsplash.com/photo-1546426094-f05af8db693a?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Wellness Studio',
    url: 'https://images.unsplash.com/photo-1528319355578-ebbbc586afac?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Fitness Gear',
    url: 'https://images.unsplash.com/photo-1627483298606-cf54c61779a9?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Clean Workspace',
    url: 'https://images.unsplash.com/photo-1504261473209-7ccd7f92b205?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Modern Desk',
    url: 'https://images.unsplash.com/photo-1742199009963-c028d0c5a603?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Minimal White 3D',
    url: 'https://images.unsplash.com/photo-1765046255505-083da4b856c8?auto=format&fit=crop&w=900&q=80',
  },
];

export function getActiveMonthIndex() {
  const now = new Date();
  if (now.getFullYear() === 2027) {
    return now.getMonth() + 1;
  }
  return 1; // Default to January 2027 before the year begins
}
