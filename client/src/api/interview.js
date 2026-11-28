import api from './client';

export const generateInterviewGuide = async ({ jobTitle, company, jobDescription, analysisId }) => {
  const res = await api.post('/interview/generate', {
    jobTitle,
    company,
    jobDescription,
    analysisId,
  });
  return res.data;
};

export const getAllInterviewPreps = async (params = {}) => {
  const res = await api.get('/interview', { params });
  return res.data;
};

export const getInterviewPrepById = async (id) => {
  const res = await api.get(`/interview/${id}`);
  return res.data;
};

export const deleteInterviewPrep = async (id) => {
  const res = await api.delete(`/interview/${id}`);
  return res.data;
};

export const togglePracticedQuestion = async (id, question) => {
  const res = await api.patch(`/interview/${id}/toggle-question`, { question });
  return res.data;
};

export const getInterviewReadiness = async () => {
  const res = await api.get('/interview/readiness');
  return res.data;
};
