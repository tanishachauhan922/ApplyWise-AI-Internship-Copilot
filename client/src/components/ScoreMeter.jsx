import React from 'react';

export const ScoreMeter = ({ score = 0, breakdown }) => {
  const normalized = Math.min(100, Math.max(0, Math.round(score)));

  const getColor = (val) => {
    if (val >= 80) return 'text-emerald-600 stroke-emerald-600';
    if (val >= 60) return 'text-blue-600 stroke-blue-600';
    if (val >= 40) return 'text-amber-600 stroke-amber-600';
    return 'text-rose-600 stroke-rose-600';
  };

  const getBarColor = (val) => {
    if (val >= 80) return 'bg-emerald-600';
    if (val >= 60) return 'bg-blue-600';
    if (val >= 40) return 'bg-amber-600';
    return 'bg-rose-600';
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (normalized / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center">
        <svg className="w-24 h-24 transform -rotate-90">
          <circle
            cx="48"
            cy="48"
            r={radius}
            className="stroke-slate-100"
            strokeWidth="7"
            fill="transparent"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            className={`transition-all duration-700 ease-out ${getColor(normalized)}`}
            strokeWidth="7"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            {normalized}%
          </span>
          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Match</span>
        </div>
      </div>

      {breakdown && (
        <div className="w-full mt-4 space-y-2 text-xs">
          <div>
            <div className="flex justify-between mb-1 text-slate-600">
              <span>Technical Skills</span>
              <span className="font-medium text-slate-900">{breakdown.technicalSkills || 0}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${getBarColor(
                  breakdown.technicalSkills || 0
                )}`}
                style={{ width: `${breakdown.technicalSkills || 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1 text-slate-600">
              <span>Projects & Experience</span>
              <span className="font-medium text-slate-900">{breakdown.experience || 0}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${getBarColor(
                  breakdown.experience || 0
                )}`}
                style={{ width: `${breakdown.experience || 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1 text-slate-600">
              <span>Communication & Soft Skills</span>
              <span className="font-medium text-slate-900">{breakdown.softSkills || 0}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${getBarColor(
                  breakdown.softSkills || 0
                )}`}
                style={{ width: `${breakdown.softSkills || 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1 text-slate-600">
              <span>Requirements & Education</span>
              <span className="font-medium text-slate-900">{breakdown.education || 0}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${getBarColor(
                  breakdown.education || 0
                )}`}
                style={{ width: `${breakdown.education || 0}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScoreMeter;
