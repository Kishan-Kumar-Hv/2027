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

export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

export function computeEntryPercent(goal, entry) {
  if (!entry) return 0;
  if (typeof entry.manualPercent === 'number' && Number.isFinite(entry.manualPercent)) {
    return Math.max(0, Math.round(entry.manualPercent));
  }
  const target = Number(goal.monthlyTarget) || 1;
  if (goal.trackingType === 'habit') {
    const daysDone = Array.isArray(entry.completedDays) ? entry.completedDays.length : 0;
    return Math.round((daysDone / target) * 100);
  }
  const val = Number(entry.value) || 0;
  return Math.round((val / target) * 100);
}

/**
 * Exact grade rules matching the 2027 Tracker legend:
 * - SUPERHUMAN: 150% or more
 * - OVERACHIEVER: 101% to 149%
 * - TARGET ACHIEVED: Exactly 100%
 * - STRONG: 75% to 99%
 * - ON TRACK: Below 75%, keeping up (percent >= expectedPace)
 * - YOU NEED TO WORK HARD: Below 75%, fallen behind
 */
export function getGrade(percent, expectedPace = 0) {
  const p = Math.round(percent);
  if (p >= 150) {
    return {
      key: 'SUPERHUMAN',
      label: 'SUPERHUMAN',
      cardLabel: 'SUPERHUMAN',
      range: '150% or more',
      bg: '#FDE68A',
      border: '#F5C451',
      text: '#7C4D00',
    };
  }
  if (p >= 101) {
    return {
      key: 'OVERACHIEVER',
      label: 'OVERACHIEVER',
      cardLabel: 'OVERACHIEVER',
      range: '101% to 149%',
      bg: '#DBEAFE',
      border: '#93C5FD',
      text: '#1D4ED8',
    };
  }
  if (p === 100) {
    return {
      key: 'TARGET_ACHIEVED',
      label: 'TARGET ACHIEVED',
      cardLabel: 'TARGET ACHIEVED',
      range: 'Exactly 100%',
      bg: '#DCFCE7',
      border: '#86EFAC',
      text: '#166534',
    };
  }
  if (p >= 75) {
    return {
      key: 'STRONG',
      label: 'STRONG',
      cardLabel: 'STRONG',
      range: '75% to 99%',
      bg: '#E0F2FE',
      border: '#7DD3FC',
      text: '#0369A1',
    };
  }
  if (p > 0 && p >= expectedPace) {
    return {
      key: 'ON_TRACK',
      label: 'ON TRACK',
      cardLabel: 'ON TRACK',
      range: 'Below 75%, keeping up',
      bg: '#FEF3C7',
      border: '#FCD34D',
      text: '#92400E',
    };
  }
  return {
    key: 'WORK_HARD',
    label: 'YOU NEED TO WORK HARD',
    cardLabel: 'YOU NEED TO WORK ON THIS',
    range: 'Below 75%, fallen behind',
    bg: '#FDECEC',
    border: '#F5B7B4',
    text: '#B91C1C',
  };
}

export function getExpectedYearPace(year, now = new Date()) {
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const t = now.getTime();
  if (t <= start) return 0;
  if (t >= end) return 75;
  const elapsedFraction = (t - start) / (end - start);
  return Math.round(elapsedFraction * 100);
}

export function getExpectedMonthPace(year, month, now = new Date()) {
  const totalDays = daysInMonth(year, month);
  const start = new Date(year, month - 1, 1).getTime();
  const end = new Date(year, month, 1).getTime();
  const t = now.getTime();
  if (t <= start) return 0;
  if (t >= end) return 75;
  const dayProgress = Math.min(totalDays, now.getDate()) / totalDays;
  return Math.round(dayProgress * 100);
}

export function average(nums) {
  if (!nums.length) return 0;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return Math.round(sum / nums.length);
}
