import api from './client';

export const loginUser = async (email, password) => {
  const res = await api.post('/auth/login', { email, password });
  return res.data;
};

export const registerUser = async (name, email, password) => {
  const res = await api.post('/auth/register', { name, email, password });
  return res.data;
};

export const getCurrentUser = async () => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const updateOverviewSkill = async ({ type, action, skill }) => {
  const res = await api.patch('/auth/skills', { type, action, skill });
  return res.data;
};
