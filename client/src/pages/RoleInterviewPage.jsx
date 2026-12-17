import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  FileQuestion,
  HelpCircle,
  History,
  Lightbulb,
  AlertCircle,
} from 'lucide-react';
import { getInterviewPrepById, togglePracticedQuestion } from '../api/interview';
import { getApiErrorMessage } from '../api/client';

export const RoleInterviewPage = () => {
  const { id } = useParams();
  const [prep, setPrep] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingQuestion, setTogglingQuestion] = useState(null);
  const [expandedTech, setExpandedTech] = useState({});
  const [expandedHR, setExpandedHR] = useState({});
  const [copied, setCopied] = useState(false);

  const loadPrep = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getInterviewPrepById(id);
      setPrep(data.prep || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load interview questions for this role.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPrep();
  }, [loadPrep]);

  const handleToggleQuestion = async (questionText) => {
    if (!prep) return;
    setTogglingQuestion(questionText);
    setError('');
    try {
      const res = await togglePracticedQuestion(prep._id, questionText);
      setPrep((prev) =>
        prev ? { ...prev, practicedQuestions: res.practicedQuestions } : prev
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update practice status.'));
    } finally {
      setTogglingQuestion(null);
    }
  };

  const handleCopyAll = () => {
    if (!prep) return;
    let text = `ApplyWise Interview Prep: ${prep.jobTitle}${prep.company ? ` @ ${prep.company}` : ''}\n\n`;
    text += `=== TECHNICAL QUESTIONS ===\n`;
    prep.technicalQuestions?.forEach((q, i) => {
      text += `${i + 1}. [${q.category || 'Tech'} - ${q.difficulty}] ${q.question}\n   Key Concepts: ${q.keyConcepts?.join(', ') || ''}\n   Outline: ${q.sampleAnswerOutline}\n\n`;
    });
    text += `=== BEHAVIORAL QUESTIONS ===\n`;
    prep.hrQuestions?.forEach((q, i) => {
      text += `${i + 1}. ${q.question}\n   Purpose: ${q.purpose}\n   STAR Tip: ${q.starTip}\n   Response Guidance: ${q.sampleResponseGuidance}\n\n`;
    });
    text += `=== SITUATIONAL SCENARIOS ===\n`;
    prep.situationalQuestions?.forEach((q, i) => {
      text += `${i + 1}. ${q.scenario}\n   ${q.question}\n   Best Approach: ${q.bestApproach}\n\n`;
    });
    text += `=== ROLE-SPECIFIC SUCCESS TIPS ===\n`;
    prep.generalTips?.forEach((tip, i) => {
      text += `${i + 1}. ${tip}\n`;
    });
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const practicedSet = new Set(prep?.practicedQuestions || []);
  const totalQuestions = prep
    ? (prep.technicalQuestions?.length || 0) +
      (prep.hrQuestions?.length || 0) +
      (prep.situationalQuestions?.length || 0)
    : 0;
  const practicedCount = prep?.practicedQuestions?.length || 0;
  const progressPercent =
    totalQuestions > 0 ? Math.round((practicedCount / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Overview</span>
          </Link>
          <Link
            to="/interview"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span>Interview Prep</span>
          </Link>
        </div>

        {prep && (
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition self-start sm:self-auto"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy All'}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl p-12 border border-slate-200 shadow-xs flex items-center justify-center gap-2 text-xs text-slate-500">
          <span className="w-4 h-4 border-2 border-slate-800 border-t-transparent rounded-full animate-spin" />
          <span>Loading interview questions...</span>
        </div>
      ) : prep ? (
        <div className="space-y-6">
          {/* Role Header & Practice Progress */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                  Prepared Role
                </span>
                <span className="text-[11px] text-slate-500">
                  Created {new Date(prep.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-1.5">
                {prep.jobTitle}
                {prep.company ? ` @ ${prep.company}` : ''}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Review every question generated for this role and toggle your practice status.
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs font-semibold text-slate-900">
                {practicedCount} of {totalQuestions} practiced ({progressPercent}%)
              </p>
              <div className="w-full sm:w-48 bg-slate-200 rounded-full h-2 mt-1.5 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Role-Specific Success Tips */}
          {prep.generalTips?.length > 0 && (
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Role-Specific Success Tips
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                {prep.generalTips.map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-400 font-bold shrink-0">•</span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technical Questions */}
          {prep.technicalQuestions?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FileQuestion className="w-4 h-4 text-slate-700" />
                  Technical Questions ({prep.technicalQuestions.length})
                </h2>
                <span className="text-[11px] text-slate-500">Click checkmark to update status</span>
              </div>

              <div className="space-y-2.5">
                {prep.technicalQuestions.map((q, idx) => {
                  const isOpen = expandedTech[idx] ?? true;
                  const isPracticed = practicedSet.has(q.question);
                  const isBusy = togglingQuestion === q.question;

                  return (
                    <div
                      key={`${q.question}-${idx}`}
                      className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                        isPracticed
                          ? 'border-emerald-300 ring-1 ring-emerald-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleQuestion(q.question)}
                            aria-label={isPracticed ? 'Mark as not practiced' : 'Mark as practiced'}
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition disabled:opacity-50 ${
                              isPracticed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>

                          <div
                            className="flex-1 cursor-pointer min-w-0"
                            onClick={() =>
                              setExpandedTech((prev) => ({ ...prev, [idx]: !isOpen }))
                            }
                          >
                            <h3
                              className={`text-xs sm:text-sm font-semibold ${
                                isPracticed ? 'text-emerald-900' : 'text-slate-900'
                              }`}
                            >
                              {q.question}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {q.category || 'Tech'}
                              </span>
                              <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                  q.difficulty === 'Hard'
                                    ? 'bg-rose-50 text-rose-700'
                                    : q.difficulty === 'Medium'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {q.difficulty}
                              </span>
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                                  isPracticed
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {isPracticed ? 'Practiced' : 'Not Practiced'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTech((prev) => ({ ...prev, [idx]: !isOpen }))
                          }
                          className="text-slate-400 hover:text-slate-600 p-1"
                        >
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-2.5">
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
                              <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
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
          )}

          {/* Behavioral & STAR Questions */}
          {prep.hrQuestions?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  Behavioral & STAR Questions ({prep.hrQuestions.length})
                </h2>
                <span className="text-[11px] text-slate-500">Click checkmark to update status</span>
              </div>

              <div className="space-y-2.5">
                {prep.hrQuestions.map((q, idx) => {
                  const isOpen = expandedHR[idx] ?? true;
                  const isPracticed = practicedSet.has(q.question);
                  const isBusy = togglingQuestion === q.question;

                  return (
                    <div
                      key={`${q.question}-${idx}`}
                      className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                        isPracticed
                          ? 'border-emerald-300 ring-1 ring-emerald-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleQuestion(q.question)}
                            aria-label={isPracticed ? 'Mark as not practiced' : 'Mark as practiced'}
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition disabled:opacity-50 ${
                              isPracticed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>

                          <div
                            className="flex-1 cursor-pointer min-w-0"
                            onClick={() =>
                              setExpandedHR((prev) => ({ ...prev, [idx]: !isOpen }))
                            }
                          >
                            <h3
                              className={`text-xs sm:text-sm font-semibold ${
                                isPracticed ? 'text-emerald-900' : 'text-slate-900'
                              }`}
                            >
                              {q.question}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {q.purpose && (
                                <span className="text-[11px] text-slate-500">Goal: {q.purpose}</span>
                              )}
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                                  isPracticed
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {isPracticed ? 'Practiced' : 'Not Practiced'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHR((prev) => ({ ...prev, [idx]: !isOpen }))
                          }
                          className="text-slate-400 hover:text-slate-600 p-1"
                        >
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-2.5">
                          {q.starTip && (
                            <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                              <strong className="text-slate-900">STAR Tip:</strong> {q.starTip}
                            </div>
                          )}
                          {q.sampleResponseGuidance && (
                            <div>
                              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                                Response Framework:
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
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
          )}

          {/* Situational Scenarios */}
          {prep.situationalQuestions?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  Situational Role Scenarios ({prep.situationalQuestions.length})
                </h2>
                <span className="text-[11px] text-slate-500">Click checkmark to update status</span>
              </div>

              <div className="space-y-2.5">
                {prep.situationalQuestions.map((q, idx) => {
                  const isPracticed = practicedSet.has(q.question);
                  const isBusy = togglingQuestion === q.question;

                  return (
                    <div
                      key={`${q.question}-${idx}`}
                      className={`bg-white rounded-xl border shadow-xs overflow-hidden transition ${
                        isPracticed
                          ? 'border-emerald-300 ring-1 ring-emerald-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleQuestion(q.question)}
                            aria-label={isPracticed ? 'Mark as not practiced' : 'Mark as practiced'}
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition disabled:opacity-50 ${
                              isPracticed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex-1 space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900">{q.scenario}</p>
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                                  isPracticed
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {isPracticed ? 'Practiced' : 'Not Practiced'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-800 font-medium">{q.question}</p>
                            {q.bestApproach && (
                              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <strong className="text-slate-800">Best approach:</strong> {q.bestApproach}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-10 text-center border border-slate-200 shadow-xs">
          <p className="text-sm font-semibold text-slate-800">Interview preparation not found</p>
          <Link to="/" className="mt-2 inline-block text-xs text-blue-600 hover:underline font-medium">
            Return to Overview
          </Link>
        </div>
      )}
    </div>
  );
};

export default RoleInterviewPage;
