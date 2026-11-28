import api from './client';

export const runJobAnalysis = async ({ resumeId, jobTitle, company, jobDescription, directResumeText }) => {
  const res = await api.post('/analysis', {
    resumeId,
    jobTitle,
    company,
    jobDescription,
    directResumeText,
  });
  return res.data;
};

export const getAllAnalyses = async () => {
  const res = await api.get('/analysis');
  return res.data;
};

export const getAnalysisById = async (id) => {
  const res = await api.get(`/analysis/${id}`);
  return res.data;
};

export const deleteAnalysis = async (id) => {
  const res = await api.delete(`/analysis/${id}`);
  return res.data;
};
