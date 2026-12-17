import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Check,
} from 'lucide-react';
import {
  getAllResumes,
  uploadResumePDF,
  setActiveResume,
  deleteResume,
  extractResumeSkills,
} from '../api/resume';
import { getApiErrorMessage } from '../api/client';
import Modal from '../components/Modal';

export const ResumeManager = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedResumeForPreview, setSelectedResumeForPreview] = useState(null);
  const [extractingId, setExtractingId] = useState(null);
  const fileInputRef = useRef(null);

  const loadResumes = async () => {
    try {
      setLoading(true);
      const data = await getAllResumes();
      setResumes(data.resumes || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF documents are supported.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10MB.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const res = await uploadResumePDF(file);
      setSuccess(`"${file.name}" uploaded and parsed successfully (${res.numPages} pages).`);
      await loadResumes();
    } catch (err) {
      console.error(err);
      setError(getApiErrorMessage(err, 'Failed to process PDF resume.'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleActivate = async (id) => {
    try {
      await setActiveResume(id);
      setSuccess('Active resume updated.');
      await loadResumes();
    } catch (err) {
      console.error(err);
      setError('Failed to set active resume.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await deleteResume(id);
      setSuccess('Resume removed.');
      await loadResumes();
    } catch (err) {
      console.error(err);
      setError('Failed to delete resume.');
    }
  };

  const handleExtractSkills = async (id) => {
    setError('');
    setSuccess('');
    setExtractingId(id);
    try {
      const res = await extractResumeSkills(id);
      setSuccess(`Extracted ${res.resume?.detectedSkills?.length || 0} skills via Gemini.`);
      await loadResumes();
    } catch (err) {
      console.error(err);
      setError(getApiErrorMessage(err, 'Failed to extract skills from resume.'));
    } finally {
      setExtractingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Resumes
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Upload and manage your PDF resumes. Text and skills are extracted for job matching.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition ${
          uploading
            ? 'border-slate-300 bg-slate-50 pointer-events-none'
            : 'border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50/50'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,application/pdf"
          className="hidden"
        />

        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-2.5">
          <UploadCloud className="w-5 h-5" />
        </div>

        <h3 className="text-sm font-semibold text-slate-800">
          {uploading ? 'Extracting text from PDF...' : 'Upload PDF Resume'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Drag and drop or click to browse (up to 10MB)
        </p>

        {uploading && (
          <div className="mt-3 flex items-center justify-center gap-2 text-slate-600 text-xs">
            <span className="w-3.5 h-3.5 border-2 border-slate-700 border-t-transparent rounded-full animate-spin" />
            <span>Parsing document...</span>
          </div>
        )}
      </div>

      {/* Resumes List */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Your Resumes ({resumes.length})
        </h2>

        {resumes.length === 0 && !loading && (
          <div className="p-6 text-center bg-white border border-slate-200 rounded-xl text-xs text-slate-500">
            No resumes uploaded yet. Upload your first PDF above.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resumes.map((item) => (
            <div
              key={item._id}
              className={`p-4 rounded-xl border bg-white shadow-xs flex flex-col justify-between transition ${
                item.isActive ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 truncate max-w-[200px]">
                        {item.fileName}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {(item.fileSize / 1024).toFixed(0)} KB • {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {item.isActive ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  ) : (
                    <button
                      onClick={() => handleActivate(item._id)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                    >
                      Set Active
                    </button>
                  )}
                </div>

                {item.detectedSkills?.length > 0 ? (
                  <div className="mt-3">
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mb-1">
                      Detected Skills
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                      {item.detectedSkills.slice(0, 8).map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                      {item.detectedSkills.length > 8 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 text-slate-400">
                          +{item.detectedSkills.length - 8}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={extractingId === item._id}
                      onClick={() => handleExtractSkills(item._id)}
                      className="text-[11px] font-medium text-blue-600 hover:underline disabled:opacity-50"
                    >
                      {extractingId === item._id ? 'Extracting skills with Gemini...' : 'Extract Skills with Gemini'}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => setSelectedResumeForPreview(item)}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:underline font-medium"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect Text</span>
                </button>

                <button
                  onClick={() => handleDelete(item._id, item.fileName)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-50 transition"
                  title="Delete Resume"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Extracted Text Inspector Modal */}
      <Modal
        isOpen={!!selectedResumeForPreview}
        onClose={() => setSelectedResumeForPreview(null)}
        title={`Extracted Text: ${selectedResumeForPreview?.fileName || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
            <span>Length: {selectedResumeForPreview?.extractedText?.length || 0} characters</span>
            <span>Skills: {selectedResumeForPreview?.detectedSkills?.length || 0}</span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-h-80 overflow-y-auto text-xs text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
            {selectedResumeForPreview?.extractedText}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setSelectedResumeForPreview(null)}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ResumeManager;
