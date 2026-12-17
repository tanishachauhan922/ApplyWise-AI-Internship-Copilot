import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  MessageSquare,
  HelpCircle,
  CheckCircle,
  Lightbulb,
  FileQuestion,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Copy,
  Check,
  History,
  Trash2,
  Search,
  Sparkles,
  ArrowRight,
  BookmarkCheck,
} from 'lucide-react';
import {
  generateInterviewGuide,
  getAllInterviewPreps,
  getInterviewPrepById,
  deleteInterviewPrep,
  togglePracticedQuestion,
} from '../api/interview';
import { getApiErrorMessage } from '../api/client';

export const InterviewPrep = () => {
  const location = useLocation();

  // Tab: 'generate' | 'history'
  const [activeTab, setActiveTab] = useState('generate');

  // Generation form state
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analysisId, setAnalysisId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Active loaded prep guide
  const [prepResult, setPrepResult] = useState(null);
  const [expandedTech, setExpandedTech] = useState({});
  const [expandedHR, setExpandedHR] = useState({});
  const [copied, setCopied] = useState(false);

  // History state
  const [prepsList, setPrepsList] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const data = await getAllInterviewPreps({ search: historySearch || undefined });
      setPrepsList(data.preps || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [historySearch]);

  useEffect(() => {
    if (location.state) {
      if (location.state.jobTitle) setJobTitle(location.state.jobTitle);
      if (location.state.company) setCompany(location.state.company);
      if (location.state.jobDescription) setJobDescription(location.state.jobDescription);
      if (location.state.analysisId) setAnalysisId(location.state.analysisId);
      setActiveTab('generate');
    }
  }, [location.state]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const prepId = params.get('id');
    if (prepId) {
      handleLoadFromHistory(prepId, false);
    }
  }, [location.search]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) {
      setError('Please provide both the Job Title and Job Description.');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const data = await generateInterviewGuide({
        jobTitle,
        company,
        jobDescription,
        analysisId,
      });

      setPrepResult(data.prep);
      setSuccess('Interview guide created and saved to history!');
      await loadHistory();
    } catch (err) {
      console.error(err);
      setError(getApiErrorMessage(
        err,
        'Failed to generate interview questions. Please verify your Gemini API key.'
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFromHistory = async (id, shouldScroll = true) => {
    try {
      setError('');
      setLoading(true);
      const data = await getInterviewPrepById(id);
      setPrepResult(data.prep);
      setJobTitle(data.prep.jobTitle);
      setCompany(data.prep.company || '');
      setJobDescription(data.prep.jobDescription || '');
      setActiveTab('generate');
      if (shouldScroll) {
        window.scrollTo({ top: 400, behavior: 'smooth' });
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load interview preparation record.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePrep = async (id, title, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete interview preparation for "${title}"?`)) return;
    try {
      await deleteInterviewPrep(id);
      if (prepResult?._id === id) {
        setPrepResult(null);
      }
      await loadHistory();
      setSuccess('Interview record deleted.');
    } catch (err) {
      console.error(err);
      setError('Failed to delete record.');
    }
  };

  const handleToggleQuestionPracticed = async (questionText) => {
    if (!prepResult) return;
    try {
      const res = await togglePracticedQuestion(prepResult._id, questionText);
      setPrepResult((prev) => ({
        ...prev,
        practicedQuestions: res.practicedQuestions,
      }));
      // update history list in background
      loadHistory();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTech = (idx) => {
    setExpandedTech((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleHR = (idx) => {
    setExpandedHR((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyQuestions = () => {
    if (!prepResult) return;
    let text = `ApplyWise Interview Prep: ${prepResult.jobTitle} at ${prepResult.company || 'Company'}\n\n`;
    text += `=== TECHNICAL QUESTIONS ===\n`;
    prepResult.technicalQuestions?.forEach((q, i) => {
      text += `${i + 1}. [${q.category || 'Tech'} - ${q.difficulty}] ${q.question}\n   Key Concepts: ${q.keyConcepts?.join(', ') || ''}\n   Outline: ${q.sampleAnswerOutline}\n\n`;
    });
    text += `=== BEHAVIORAL QUESTIONS ===\n`;
    prepResult.hrQuestions?.forEach((q, i) => {
      text += `${i + 1}. ${q.question}\n   Purpose: ${q.purpose}\n   STAR Tip: ${q.starTip}\n   Response Guidance: ${q.sampleResponseGuidance}\n\n`;
    });
    text += `=== SITUATIONAL ROLE SCENARIOS ===\n`;
    prepResult.situationalQuestions?.forEach((q, i) => {
      text += `${i + 1}. ${q.scenario}\n   ${q.question}\n   Best Approach: ${q.bestApproach}\n\n`;
    });
    text += `=== ROLE-SPECIFIC SUCCESS TIPS ===\n`;
    prepResult.generalTips?.forEach((tip, i) => {
      text += `${i + 1}. ${tip}\n`;
    });
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Practiced progress calculations
  const totalQuestions = prepResult
    ? (prepResult.technicalQuestions?.length || 0) +
      (prepResult.hrQuestions?.length || 0) +
      (prepResult.situationalQuestions?.length || 0)
    : 0;
  const practicedCount = prepResult?.practicedQuestions?.length || 0;
  const progressPercent = totalQuestions > 0 ? Math.round((practicedCount / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Interview Preparation & Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate customized questions, manage your saved preparation history by role, and track mastery.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto border border-slate-200">
          <button
            onClick={() => setActiveTab('generate')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'generate'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Practice Workspace
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span>Saved History ({prepsList.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* VIEW: History & Management List */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search saved preparations..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <button
              onClick={() => setActiveTab('generate')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition"
            >
              <span>+ Generate New Role</span>
            </button>
          </div>

          {prepsList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {prepsList.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleLoadFromHistory(item._id)}
                  className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900">{item.jobTitle}</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.company || 'Direct Role'} • {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeletePrep(item._id, item.jobTitle, e)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-100 transition"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <div className="flex justify-between text-[11px] mb-1 text-slate-600">
                        <span>Practiced Questions</span>
                        <span className="font-medium text-slate-900">
                          {item.practicedCount} / {item.totalQuestions} ({item.progressPercent}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-blue-600 font-medium">
                    <span>Open & Practice</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-10 text-center border border-slate-200">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-medium text-slate-700">No interview history found</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Generate questions for any role, and your questions, answers, and practice records will be saved here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* VIEW: Generator & Practice Workspace */}
      {activeTab === 'generate' && (
        <div className="space-y-6">
          {/* Generation Box */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Generate or Update Preparation Kit
              </h2>
              {prepsList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-xs text-blue-600 hover:underline font-medium inline-flex items-center gap-1"
                >
                  <History className="w-3 h-3" />
                  <span>View Saved History ({prepsList.length})</span>
                </button>
              )}
            </div>

            <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Role Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frontend Engineer Intern"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Stripe, Spotify"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Job Description / Requirements *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Paste required skills and qualifications..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 leading-relaxed font-sans"
                />
              </div>

              <div className="md:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition shadow-xs flex items-center gap-1.5"
                >
                  {loading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Generating interview questions...</span>
                    </>
                  ) : (
                    <span>Generate & Save Kit</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Results & Practice Mode */}
          {prepResult ? (
            <div className="space-y-5">
              {/* Header Bar with Practice Progress */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-100 border border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                      Saved Preparation
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Created {new Date(prepResult.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-1">
                    {prepResult.jobTitle} {prepResult.company ? `@ ${prepResult.company}` : ''}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-900">
                      {practicedCount} of {totalQuestions} practiced
                    </p>
                    <div className="w-32 bg-slate-200 rounded-full h-1.5 mt-1 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleCopyQuestions}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy All'}</span>
                  </button>
                </div>
              </div>

              {/* General Tips */}
              {prepResult.generalTips?.length > 0 && (
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Role-Specific Success Tips
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    {prepResult.generalTips.map((tip, idx) => (
                      <div key={idx} className="flex items-start gap-1.5 p-2 rounded-lg bg-slate-50">
                        <span className="text-slate-400 font-bold shrink-0">•</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Questions */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <FileQuestion className="w-4 h-4 text-slate-700" />
                    Technical Questions ({prepResult.technicalQuestions?.length || 0})
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Click checkmark to track mastery
                  </span>
                </div>

                <div className="space-y-2">
                  {prepResult.technicalQuestions?.map((q, idx) => {
                    const isOpen = expandedTech[idx] ?? true;
                    const isPracticed = prepResult.practicedQuestions?.includes(q.question);

                    return (
                      <div
                        key={idx}
                        className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                          isPracticed ? 'border-emerald-300 ring-1 ring-emerald-300' : 'border-slate-200'
                        }`}
                      >
                        <div className="p-3.5 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 flex-1">
                            {/* Mastery Checkbox Button */}
                            <button
                              type="button"
                              onClick={() => handleToggleQuestionPracticed(q.question)}
                              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition ${
                                isPracticed
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                              }`}
                              title={isPracticed ? 'Marked as Practiced' : 'Mark as Practiced'}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex-1 cursor-pointer" onClick={() => toggleTech(idx)}>
                              <h4 className={`text-xs font-semibold ${isPracticed ? 'text-emerald-900' : 'text-slate-900'}`}>
                                {q.question}
                              </h4>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                  {q.category || 'Tech'}
                                </span>
                                <span
                                  className={`text-[10px] font-medium px-1.5 py-0.2 rounded ${
                                    q.difficulty === 'Hard'
                                      ? 'bg-rose-50 text-rose-700'
                                      : q.difficulty === 'Medium'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {q.difficulty}
                                </span>
                                {isPracticed && (
                                  <span className="text-[10px] font-medium text-emerald-700 flex items-center gap-0.5">
                                    • Mastered
                                  </span>
                                )}
                              </div>
                            </div>

                          </div>

                          <button onClick={() => toggleTech(idx)} className="text-slate-400 p-1">
                            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {isOpen && (
                          <div className="p-3.5 border-t border-slate-100 bg-slate-50/50 space-y-2">
                            {q.keyConcepts?.length > 0 && (
                              <div>
                                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                                  Key Concepts Tested:
                                </p>
                                <div className="flex flex-wrap gap-1">
                                  {q.keyConcepts.map((c, cIdx) => (
                                    <span
                                      key={cIdx}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200"
                                    >
                                      {c}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {q.sampleAnswerOutline && (
                              <div>
                                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                                  Model Answer Outline:
                                </p>
                                <p className="text-xs text-slate-600 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                                  {q.sampleAnswerOutline}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Behavioral Questions */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Behavioral & STAR Questions ({prepResult.hrQuestions?.length || 0})
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Click checkmark to track practice
                  </span>
                </div>

                <div className="space-y-2">
                  {prepResult.hrQuestions?.map((q, idx) => {
                    const isOpen = expandedHR[idx] ?? true;
                    const isPracticed = prepResult.practicedQuestions?.includes(q.question);

                    return (
                      <div
                        key={idx}
                        className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                          isPracticed ? 'border-emerald-300 ring-1 ring-emerald-300' : 'border-slate-200'
                        }`}
                      >
                        <div className="p-3.5 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 flex-1">
                            <button
                              type="button"
                              onClick={() => handleToggleQuestionPracticed(q.question)}
                              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition ${
                                isPracticed
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                              }`}
                              title={isPracticed ? 'Marked as Practiced' : 'Mark as Practiced'}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex-1 cursor-pointer" onClick={() => toggleHR(idx)}>
                              <h4 className={`text-xs font-semibold ${isPracticed ? 'text-emerald-900' : 'text-slate-900'}`}>
                                {q.question}
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Goal: {q.purpose}
                              </p>
                            </div>
                          </div>

                          <button onClick={() => toggleHR(idx)} className="text-slate-400 p-1">
                            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {isOpen && (
                          <div className="p-3.5 border-t border-slate-100 bg-slate-50/50 space-y-2">
                            {q.starTip && (
                              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                                <strong className="text-slate-900">STAR Tip:</strong> {q.starTip}
                              </div>
                            )}
                            {q.sampleResponseGuidance && (
                              <div>
                                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                                  Response Framework:
                                </p>
                                <p className="text-xs text-slate-600 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                                  {q.sampleResponseGuidance}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Situational Scenarios */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-blue-600" />
                    Situational Role Scenarios ({prepResult.situationalQuestions?.length || 0})
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Click checkmark to track practice
                  </span>
                </div>

                <div className="space-y-2">
                  {prepResult.situationalQuestions?.map((q, idx) => {
                    const isPracticed = prepResult.practicedQuestions?.includes(q.question);

                    return (
                      <div
                        key={idx}
                        className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                          isPracticed ? 'border-emerald-300 ring-1 ring-emerald-300' : 'border-slate-200'
                        }`}
                      >
                        <div className="p-3.5 flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggleQuestionPracticed(q.question)}
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition ${
                              isPracticed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                            }`}
                            title={isPracticed ? 'Marked as Practiced' : 'Mark as Practiced'}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex-1 space-y-2">
                            <p className="text-xs font-semibold text-slate-900">{q.scenario}</p>
                            <p className="text-xs text-slate-700">{q.question}</p>
                            {q.bestApproach && (
                              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                <strong className="text-slate-800">Best approach:</strong> {q.bestApproach}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl p-10 text-center border border-slate-200 shadow-xs">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">No Active Interview Kit</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Generate questions using the form above, or load an existing role from your Saved History tab.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InterviewPrep;
