import React from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  FileQuestion,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import Modal from './Modal';

export const RoleQuestionsModal = ({
  isOpen,
  onClose,
  prep,
  loading,
  error,
  onTogglePracticed,
  togglingQuestion,
}) => {
  const totalQuestions = prep
    ? (prep.technicalQuestions?.length || 0) +
      (prep.hrQuestions?.length || 0) +
      (prep.situationalQuestions?.length || 0)
    : 0;
  const practicedSet = new Set(prep?.practicedQuestions || []);
  const practicedCount = prep?.practicedQuestions?.length || 0;
  const progressPercent =
    totalQuestions > 0 ? Math.round((practicedCount / totalQuestions) * 100) : 0;

  const title = prep
    ? `${prep.jobTitle}${prep.company ? ` @ ${prep.company}` : ''}`
    : 'Prepared Interview Questions';

  const renderQuestionSection = (heading, Icon, iconClass, items, renderBody) => {
    if (!items || items.length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
          <Icon className={`w-3.5 h-3.5 ${iconClass}`} />
          {heading} ({items.length})
        </h4>
        <div className="space-y-2">
          {items.map((item, idx) => {
            const isPracticed = practicedSet.has(item.question);
            const isBusy = togglingQuestion === item.question;

            return (
              <div
                key={`${item.question}-${idx}`}
                className={`p-3 rounded-lg border transition ${
                  isPracticed
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onTogglePracticed(prep._id, item.question)}
                      aria-label={isPracticed ? 'Mark as not practiced' : 'Mark as practiced'}
                      title={isPracticed ? 'Mark as Not Practiced' : 'Mark as Practiced'}
                      className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border transition disabled:opacity-50 ${
                        isPracticed
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-400 border-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      {renderBody(item)}
                    </div>
                  </div>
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
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-3xl">
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <span className="w-4 h-4 border-2 border-slate-800 border-t-transparent rounded-full animate-spin" />
          <span>Loading interview questions...</span>
        </div>
      ) : error ? (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      ) : prep ? (
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Practice Status: {practicedCount} of {totalQuestions} questions practiced ({progressPercent}%)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Prepared on {new Date(prep.createdAt).toLocaleDateString()} • Click the checkmark to update status
              </p>
            </div>
            <div className="w-full sm:w-40 bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {renderQuestionSection(
            'Technical Questions',
            FileQuestion,
            'text-slate-700',
            prep.technicalQuestions,
            (q) => (
              <>
                <p className="text-xs font-semibold text-slate-900">{q.question}</p>
                <div className="flex flex-wrap items-center gap-1.5">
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
                </div>
                {q.sampleAnswerOutline && (
                  <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 p-2 rounded border border-slate-200/80">
                    {q.sampleAnswerOutline}
                  </p>
                )}
              </>
            )
          )}

          {renderQuestionSection(
            'Behavioral & STAR Questions',
            CheckCircle,
            'text-emerald-600',
            prep.hrQuestions,
            (q) => (
              <>
                <p className="text-xs font-semibold text-slate-900">{q.question}</p>
                {q.purpose && (
                  <p className="text-[11px] text-slate-500">Goal: {q.purpose}</p>
                )}
                {q.starTip && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-200/80">
                    <strong className="text-slate-800">STAR Tip:</strong> {q.starTip}
                  </p>
                )}
              </>
            )
          )}

          {renderQuestionSection(
            'Situational Scenarios',
            HelpCircle,
            'text-blue-600',
            prep.situationalQuestions,
            (q) => (
              <>
                {q.scenario && (
                  <p className="text-[11px] font-medium text-slate-700">{q.scenario}</p>
                )}
                <p className="text-xs font-semibold text-slate-900">{q.question}</p>
                {q.bestApproach && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-200/80">
                    <strong className="text-slate-800">Best approach:</strong> {q.bestApproach}
                  </p>
                )}
              </>
            )
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <Link
              to={`/interview?id=${prep._id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <span>Open in Interview Prep</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
};

export default RoleQuestionsModal;
