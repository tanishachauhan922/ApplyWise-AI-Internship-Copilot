import api from './client';

export const getApplicationStats = async () => {
  const res = await api.get('/applications/stats');
  return res.data;
};

export const getApplications = async (params = {}) => {
  const res = await api.get('/applications', { params });
  return res.data;
};

export const getApplicationById = async (id) => {
  const res = await api.get(`/applications/${id}`);
  return res.data;
};

export const createApplication = async (data) => {
  const res = await api.post('/applications', data);
  return res.data;
};

export const updateApplication = async (id, data) => {
  const res = await api.put(`/applications/${id}`, data);
  return res.data;
};

export const updateApplicationStatus = async (id, status) => {
  const res = await api.patch(`/applications/${id}/status`, { status });
  return res.data;
};

export const deleteApplication = async (id) => {
  const res = await api.delete(`/applications/${id}`);
  return res.data;
};

export const getUpcomingReminders = async () => {
  const res = await api.get('/applications/reminders');
  return res.data;
};
