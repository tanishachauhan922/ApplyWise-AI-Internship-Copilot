import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  FileCheck,
  Briefcase,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { getAllResumes } from '../api/resume';
import { runJobAnalysis, getAnalysisById, getAllAnalyses } from '../api/analyzer';
import { createApplication } from '../api/tracker';
import { getApiErrorMessage } from '../api/client';
import ScoreMeter from '../components/ScoreMeter';

export const JobAnalyzer = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState('');
  const [savedTrackerNotice, setSavedTrackerNotice] = useState(false);
  const [recentAnalyses, setRecentAnalyses] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const existingId = params.get('id');

    const init = async () => {
      try {
        const resumeData = await getAllResumes();
        setResumes(resumeData.resumes || []);
        const active = resumeData.resumes?.find((r) => r.isActive);
        if (active) setSelectedResumeId(active._id);
        else if (resumeData.resumes?.length > 0) setSelectedResumeId(resumeData.resumes[0]._id);

        const allAn = await getAllAnalyses();
        setRecentAnalyses(allAn.analyses || []);

        if (existingId) {
          const res = await getAnalysisById(existingId);
          if (res.analysis) {
            setAnalysisResult(res.analysis);
            setJobTitle(res.analysis.jobTitle);
            setCompany(res.analysis.company || '');
            setJobDescription(res.analysis.jobDescription);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    init();
  }, [location.search]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) {
      setError('Please provide both the Job Title and Job Description.');
      return;
    }

    if (!selectedResumeId && resumes.length === 0) {
      setError('Please upload a resume in the Resumes section first.');
      return;
    }

    setError('');
    setAnalyzing(true);
    setSavedTrackerNotice(false);

    try {
      const data = await runJobAnalysis({
        resumeId: selectedResumeId,
        jobTitle,
        company,
        jobDescription,
      });

      setAnalysisResult(data.analysis);
      setRecentAnalyses((prev) => [data.analysis, ...prev]);
    } catch (err) {
      console.error(err);
      setError(getApiErrorMessage(
        err,
        'Failed to run analysis. Check your Gemini API Key in the top right.'
      ));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToTracker = async () => {
    if (!analysisResult) return;
    try {
      await createApplication({
        company: analysisResult.company || 'Company',
        role: analysisResult.jobTitle,
        status: 'Applied',
        matchScore: analysisResult.matchScore,
        jobDescription: analysisResult.jobDescription,
        linkedAnalysis: analysisResult._id,
        linkedResume: analysisResult.resume?._id || selectedResumeId,
      });
      setSavedTrackerNotice(true);
      setTimeout(() => setSavedTrackerNotice(false), 2500);
    } catch (err) {
      console.error(err);
      setError('Could not save to Application Tracker.');
    }
  };

  const handleOpenInterviewPrep = () => {
    if (!analysisResult) return;
    navigate('/interview', {
      state: {
        analysisId: analysisResult._id,
        jobTitle: analysisResult.jobTitle,
        company: analysisResult.company,
        jobDescription: analysisResult.jobDescription,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Job Description Matcher
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Paste any job posting to evaluate match score, identify skill gaps, and get resume improvement ideas.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Two Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-700" />
              Role Details
            </h2>

            <form onSubmit={handleAnalyze} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resume
                </label>
                {resumes.length > 0 ? (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  >
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.fileName} {r.isActive ? '(Active)' : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500">
                    No resume found.{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/resumes')}
                      className="text-blue-600 underline font-medium"
                    >
                      Upload one first
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Software Engineer Intern"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Stripe"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Job Description / Requirements *
                </label>
                <textarea
                  required
                  rows={7}
                  placeholder="Paste the job description, required qualifications, and duties here..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 leading-relaxed font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={analyzing}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition shadow-xs flex items-center justify-center gap-1.5"
              >
                {analyzing ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Analyzing alignment...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>Compare with Resume</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Previous Scans */}
          {recentAnalyses.length > 0 && (
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Past Scans
              </h3>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {recentAnalyses.slice(0, 5).map((item) => (
                  <button
                    key={item._id}
                    onClick={() => {
                      setAnalysisResult(item);
                      setJobTitle(item.jobTitle);
                      setCompany(item.company || '');
                      setJobDescription(item.jobDescription);
                    }}
                    className={`w-full text-left p-2 rounded-lg border text-xs transition flex items-center justify-between ${
                      analysisResult?._id === item._id
                        ? 'bg-slate-100 border-slate-300 font-semibold text-slate-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <p className="truncate font-medium">{item.jobTitle}</p>
                      <p className="text-[10px] text-slate-400 truncate">{item.company || 'Direct'}</p>
                    </div>
                    <span className="font-bold text-slate-900 shrink-0">{item.matchScore}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Column (7 cols) */}
        <div className="lg:col-span-7">
          {analysisResult ? (
            <div className="space-y-4">
              {/* Score & Verdict Card */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                <div className="flex flex-col sm:flex-row items-center gap-5 justify-between pb-5 border-b border-slate-100">
                  <div className="text-center sm:text-left">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Match Assessment
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 mt-1.5">{analysisResult.jobTitle}</h3>
                    <p className="text-xs text-slate-500">{analysisResult.company || 'Role'}</p>
                  </div>

                  <ScoreMeter
                    score={analysisResult.matchScore}
                    breakdown={analysisResult.scoreBreakdown}
                  />
                </div>

                {analysisResult.summaryVerdict && (
                  <div className="mt-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <p className="text-[11px] font-semibold text-slate-900 uppercase tracking-wider mb-1">
                      Summary Verdict
                    </p>
                    {analysisResult.summaryVerdict}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={handleSaveToTracker}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition shadow-xs"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>{savedTrackerNotice ? 'Added to Tracker' : 'Add to Application Tracker'}</span>
                  </button>

                  <button
                    onClick={handleOpenInterviewPrep}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs transition"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
                    <span>Prepare Interview Questions</span>
                  </button>
                </div>
              </div>

              {/* Matched Strengths */}
              {analysisResult.matchedSkills?.length > 0 && (
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-2.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Matching Skills ({analysisResult.matchedSkills.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {analysisResult.matchedSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-xs font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                      >
                        ✓ {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Skill Gaps */}
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Identified Skill Gaps ({analysisResult.missingSkills?.length || 0})
                </h3>

                {analysisResult.missingSkills?.length > 0 ? (
                  <div className="space-y-2.5">
                    {analysisResult.missingSkills.map((gap, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{gap.name}</span>
                          <span
                            className={`text-[10px] font-medium px-1.5 py-0.2 rounded ${
                              gap.priority === 'Critical'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : gap.priority === 'Important'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {gap.priority}
                          </span>
                        </div>
                        {gap.recommendation && (
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            <span className="font-medium text-slate-700">How to bridge:</span> {gap.recommendation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No major skill gaps identified! Your resume closely matches this job description.
                  </p>
                )}
              </div>

              {/* Improvement Suggestions */}
              {analysisResult.improvementSuggestions?.length > 0 && (
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-slate-500" />
                    Recommendations
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {analysisResult.improvementSuggestions.map((sug, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-slate-400 font-bold">•</span>
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Resume Bullet Suggestions */}
              {analysisResult.resumeBulletSuggestions?.length > 0 && (
                <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-blue-600" />
                    Suggested Resume Bullet Points
                  </h3>
                  <div className="space-y-2">
                    {analysisResult.resumeBulletSuggestions.map((bullet, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 leading-relaxed"
                      >
                        {bullet}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-10 text-center border border-slate-200 shadow-xs">
              <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">No Job Scanned Yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Paste a job title and description on the left to see your match score and skill gap breakdown.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobAnalyzer;
