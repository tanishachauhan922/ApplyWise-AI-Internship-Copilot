import React from 'react';
import Modal from './Modal';

const UsageRow = ({ label, value, limit, color }) => (
  <div>
    <div className="flex items-center justify-between text-xs mb-1.5">
      <span className="text-slate-600">{label}</span>
      <span className="font-medium text-slate-800">{value} / {limit}</span>
    </div>
    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${limit ? Math.min((value / limit) * 100, 100) : 0}%` }}
      />
    </div>
  </div>
);

export const UsageModal = ({ isOpen, onClose, usage }) => {
  const limit = usage?.limit ?? 50;
  const used = usage?.used ?? 0;
  const breakdown = usage?.breakdown ?? {
    resumeUploads: 0,
    jobAnalyses: 0,
    interviewGuides: 0,
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Monthly Usage Limits">
      <div className="space-y-5">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">AI actions this month</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{used} <span className="text-sm font-medium text-slate-400">/ {limit}</span></p>
            </div>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md">
              Free plan
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500"
              style={{ width: `${limit ? Math.min((used / limit) * 100, 100) : 0}%` }}
            />
          </div>
        </div>

        <div className="space-y-4">
          <UsageRow label="Resume uploads" value={breakdown.resumeUploads} limit={limit} color="bg-violet-500" />
          <UsageRow label="Job analyses" value={breakdown.jobAnalyses} limit={limit} color="bg-blue-500" />
          <UsageRow label="Interview guides" value={breakdown.interviewGuides} limit={limit} color="bg-emerald-500" />
        </div>

        <p className="text-xs text-slate-500">
          Usage resets on the first day of each month. Gemini API access is managed by the application administrator.
        </p>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default UsageModal;
