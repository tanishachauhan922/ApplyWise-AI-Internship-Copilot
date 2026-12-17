import api from './client';

export const uploadResumePDF = async (file) => {
  const formData = new FormData();
  formData.append('resume', file);

  const res = await api.post('/resumes/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
};

export const getAllResumes = async () => {
  const res = await api.get('/resumes');
  return res.data;
};

export const getActiveResume = async () => {
  const res = await api.get('/resumes/active');
  return res.data;
};

export const setActiveResume = async (id) => {
  const res = await api.put(`/resumes/${id}/activate`);
  return res.data;
};

export const deleteResume = async (id) => {
  const res = await api.delete(`/resumes/${id}`);
  return res.data;
};

export const extractResumeSkills = async (id) => {
  const res = await api.post(`/resumes/${id}/extract-skills`);
  return res.data;
};
