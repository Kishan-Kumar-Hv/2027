async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.db = data.db;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  reconnectDb: () => request('/api/db/reconnect', { method: 'POST' }),

  // Auth
  me: () => request('/api/auth/me'),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Dashboard & Months
  seed: (reset = false) =>
    request('/api/seed', { method: 'POST', body: JSON.stringify({ reset }) }),
  getDashboard: (year = 2027) => request(`/api/dashboard?year=${year}`),
  getMonth: (month, year = 2027) => request(`/api/months/${month}?year=${year}`),
  saveEntry: (goalId, month, payload) =>
    request(`/api/entries/${goalId}/${month}`, {
      method: 'PUT',
      body: JSON.stringify({ year: 2027, ...payload }),
    }),
  toggleDay: (goalId, month, day, year = 2027) =>
    request(`/api/entries/${goalId}/${month}/toggle-day`, {
      method: 'POST',
      body: JSON.stringify({ year, day }),
    }),
  saveReflection: (month, payload) =>
    request(`/api/reflections/${month}`, {
      method: 'PUT',
      body: JSON.stringify({ year: 2027, ...payload }),
    }),

  // Pillars & Monthly Goals
  createCategory: (payload) =>
    request('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) =>
    request(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),
  createGoal: (payload) =>
    request('/api/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id, payload) =>
    request(`/api/goals/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteGoal: (id) => request(`/api/goals/${id}`, { method: 'DELETE' }),

  // 2027 Overall Goals
  getOverallGoals: (year = 2027) => request(`/api/overall-goals?year=${year}`),
  createOverallGoal: (payload) =>
    request('/api/overall-goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateOverallGoal: (id, payload) =>
    request(`/api/overall-goals/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  toggleMilestone: (id, milestoneId) =>
    request(`/api/overall-goals/${id}/toggle-milestone`, {
      method: 'POST',
      body: JSON.stringify({ milestoneId }),
    }),
  deleteOverallGoal: (id) => request(`/api/overall-goals/${id}`, { method: 'DELETE' }),

  // Expenses & Budget
  getExpenses: (month = 'all', year = 2027) =>
    request(`/api/expenses?year=${year}&month=${month}`),
  createExpense: (payload) =>
    request('/api/expenses', { method: 'POST', body: JSON.stringify({ year: 2027, ...payload }) }),
  updateExpense: (id, payload) =>
    request(`/api/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteExpense: (id) => request(`/api/expenses/${id}`, { method: 'DELETE' }),
  updateBudget: (payload) =>
    request('/api/budgets', { method: 'PUT', body: JSON.stringify({ year: 2027, ...payload }) }),
};
