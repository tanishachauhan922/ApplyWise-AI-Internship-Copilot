import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle,
  FileText,
  Search,
  MessageSquare,
  ArrowRight,
  Plus,
  Building,
  Bell,
  Award,
} from 'lucide-react';
import { getApplicationStats, getApplications, getUpcomingReminders } from '../api/tracker';
import { getActiveResume } from '../api/resume';
import { getAllAnalyses } from '../api/analyzer';
import { getInterviewReadiness } from '../api/interview';
import { updateOverviewSkill } from '../api/auth';
import StatusBadge from '../components/StatusBadge';
import ReadinessSkillPanel from '../components/ReadinessSkillPanel';
import { useAuth } from '../context/AuthContext';

export const Dashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    total: 0,
    applied: 0,
    interview: 0,
    shortlisted: 0,
    rejected: 0,
  });
  const [readiness, setReadiness] = useState({
    totalInterviewsPrepared: 0,
    totalQuestions: 0,
    practicedCount: 0,
    readinessScore: 0,
    masteredSkills: [],
    improvementSkills: [],
    recentRoles: [],
  });
  const [reminders, setReminders] = useState([]);
  const [activeResume, setActiveResume] = useState(null);
  const [recentApplications, setRecentApplications] = useState([]);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [skillPendingKey, setSkillPendingKey] = useState(null);

  const refreshReadiness = useCallback(async () => {
    const readinessRes = await getInterviewReadiness();
    setReadiness(readinessRes.readiness || {});
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [statsData, appData, resumeData, analysisData, readinessData, remindersData] =
        await Promise.allSettled([
          getApplicationStats(),
          getApplications({ sort: 'newest' }),
          getActiveResume(),
          getAllAnalyses(),
          getInterviewReadiness(),
          getUpcomingReminders(),
        ]);

      if (statsData.status === 'fulfilled') {
        setStats(statsData.value.stats || {});
      }
      if (appData.status === 'fulfilled') {
        setRecentApplications(appData.value.applications?.slice(0, 5) || []);
      }
      if (resumeData.status === 'fulfilled') {
        setActiveResume(resumeData.value.resume || null);
      }
      if (analysisData.status === 'fulfilled') {
        setRecentAnalyses(analysisData.value.analyses?.slice(0, 4) || []);
      }
      if (readinessData.status === 'fulfilled') {
        setReadiness(readinessData.value.readiness || {});
      }
      if (remindersData.status === 'fulfilled') {
        setReminders(remindersData.value.reminders || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAddReadinessSkill = async (type, skill) => {
    setSkillPendingKey(`${type}:add`);
    try {
      await updateOverviewSkill({ type, action: 'add', skill });
      await refreshReadiness();
    } finally {
      setSkillPendingKey(null);
    }
  };

  const handleRemoveReadinessSkill = async (type, skill) => {
    setSkillPendingKey(`${type}:remove:${skill.toLowerCase()}`);
    try {
      await updateOverviewSkill({ type, action: 'remove', skill });
      await refreshReadiness();
    } finally {
      setSkillPendingKey(null);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const handleWindowFocus = () => {
      fetchDashboardData();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchDashboardData();
      }
    };
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchDashboardData]);

  return (
    <div className="space-y-6">
      {/* Header & Quick Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Your personal internship application and interview preparation hub.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-xs transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Match Job</span>
          </Link>
          <Link
            to="/interview"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs transition"
          >
            <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
            <span>Practice Q&A</span>
          </Link>
          <Link
            to="/tracker"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Application</span>
          </Link>
        </div>
      </div>

      {/* PRIORITY 3: Upcoming Reminders Alert Bar */}
      {reminders.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-amber-700" />
              Action Items & Reminders ({reminders.length})
            </h2>
            <Link to="/tracker" className="text-xs text-amber-800 hover:underline font-medium">
              View Tracker →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-2">
            {reminders.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="bg-white p-2.5 rounded-lg border border-amber-200/80 flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <span
                    className={`inline-block text-[10px] font-medium px-1.5 py-0.2 rounded mb-1 ${
                      item.urgency === 'overdue'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : item.urgency === 'today'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.urgency === 'overdue'
                      ? 'Overdue'
                      : item.urgency === 'today'
                      ? 'Today'
                      : `Due ${new Date(item.date).toLocaleDateString()}`}
                  </span>
                  <p className="font-semibold text-slate-900 truncate max-w-[180px]">{item.title}</p>
                  {item.note && <p className="text-[11px] text-slate-500 truncate italic">"{item.note}"</p>}
                </div>
                <Link
                  to="/tracker"
                  className="text-slate-400 hover:text-slate-700 shrink-0 p-1"
                  title="Open application"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Applied</span>
            <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            <span className="text-slate-600 font-medium">{stats.applied}</span> pending review
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Interviews</span>
            <div className="w-7 h-7 rounded-md bg-amber-50 text-amber-700 flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">{stats.interview}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Active interview rounds</p>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Shortlisted</span>
            <div className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.shortlisted}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Passed initial screening</p>
        </div>

      </div>

      {/* PRIORITY 2: Interview Readiness Dashboard */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-600" />
              Interview Readiness Dashboard
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Track mastery of technical questions and skills across prepared roles.
            </p>
          </div>

          <Link
            to="/interview"
            className="text-xs text-blue-600 hover:underline font-medium flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Practice saved questions</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* Readiness Score Progress */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center sm:text-left flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Readiness Score
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-slate-900">
                  {readiness.readinessScore}%
                </span>
                <span className="text-xs text-slate-500">
                  ({readiness.practicedCount} of {readiness.totalQuestions} questions practiced)
                </span>
              </div>

              <div className="w-full bg-slate-200 rounded-full h-2 mt-3 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${readiness.readinessScore}%` }}
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-3">
              {readiness.totalInterviewsPrepared} job role{readiness.totalInterviewsPrepared === 1 ? '' : 's'} prepared in total.
            </p>
          </div>

          {/* Mastered Skills List */}
          <ReadinessSkillPanel
            title="Mastered Skills"
            type="mastered"
            variant="emerald"
            skills={readiness.masteredSkills || []}
            emptyText="Mark questions practiced in Interview Prep or click Add Skill to record mastered skills."
            onAddSkill={handleAddReadinessSkill}
            onRemoveSkill={handleRemoveReadinessSkill}
            pendingKey={skillPendingKey}
          />

          {/* Skills Needing Improvement */}
          <ReadinessSkillPanel
            title="Target Focus Areas"
            type="improvement"
            variant="amber"
            skills={readiness.improvementSkills || []}
            emptyText="Scan job postings in Job Matcher or click Add Skill to track target focus areas."
            onAddSkill={handleAddReadinessSkill}
            onRemoveSkill={handleRemoveReadinessSkill}
            pendingKey={skillPendingKey}
          />
        </div>

        {/* Recent Roles Prepared */}
        {readiness.recentRoles?.length > 0 && (
          <div className="pt-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Recently Prepared Roles
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {readiness.recentRoles.map((role) => (
                <Link
                  key={role.id}
                  to={`/interview/${role.id}`}
                  className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition flex items-center justify-between text-xs cursor-pointer"
                >
                  <div className="truncate pr-2">
                    <p className="font-semibold text-slate-900 truncate">{role.jobTitle}</p>
                    <p className="text-[11px] text-slate-500 truncate">{role.company || 'Role'}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                      {role.practicedCount}/{role.totalQuestions}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Two Column Layout: Resume Status & Recent Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Resume Card */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-700" />
                Active Resume
              </h2>
              <Link to="/resumes" className="text-xs text-blue-600 hover:underline font-medium">
                Manage
              </Link>
            </div>

            {activeResume ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 truncate max-w-[190px]">
                        {activeResume.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {(activeResume.fileSize / 1024).toFixed(0)} KB • {new Date(activeResume.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active
                    </span>
                  </div>

                  {activeResume.detectedSkills?.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Extracted Skills ({activeResume.detectedSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                        {activeResume.detectedSkills.slice(0, 10).map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/analyzer"
                  className="w-full py-2 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition"
                >
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span>Scan against a Job Posting</span>
                </Link>
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
                  <FileText className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-700">No active resume uploaded</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
                  Upload your PDF resume to start comparing with job descriptions.
                </p>
                <Link
                  to="/resumes"
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Upload Resume</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Job Matches */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-slate-700" />
              Recent Job Matches
            </h2>
            <Link to="/analyzer" className="text-xs text-blue-600 hover:underline font-medium flex items-center gap-1">
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentAnalyses.length > 0 ? (
            <div className="space-y-2.5">
              {recentAnalyses.map((item) => (
                <div
                  key={item._id}
                  className="p-3.5 rounded-lg bg-slate-50/60 border border-slate-200 hover:bg-slate-50 transition flex items-center justify-between"
                >
                  <div className="min-w-0 pr-4">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.jobTitle}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {item.company || 'Direct Role'} • {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                    {item.missingSkills?.length > 0 && (
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        {item.missingSkills.length} skill gap{item.missingSkills.length > 1 ? 's' : ''} identified
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span
                        className={`text-base font-bold ${
                          item.matchScore >= 75
                            ? 'text-emerald-700'
                            : item.matchScore >= 55
                            ? 'text-blue-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {item.matchScore}%
                      </span>
                      <p className="text-[10px] text-slate-400 font-medium">Match</p>
                    </div>
                    <Link
                      to={`/analyzer?id=${item._id}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
                      title="View Details"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500">No jobs scanned yet.</p>
              <Link
                to="/analyzer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium"
              >
                Scan your first job description <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-slate-700" />
            Recent Applications
          </h2>
          <Link to="/tracker" className="text-xs text-blue-600 hover:underline font-medium flex items-center gap-1">
            <span>Open Tracker</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recentApplications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-slate-50/60">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Position & Company</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">Location</th>
                  <th className="py-2.5 px-3 font-semibold">Match Score</th>
                  <th className="py-2.5 px-3 font-semibold">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentApplications.map((app) => {
                  const displayScore =
                    typeof app.matchScore === 'number'
                      ? app.matchScore
                      : app.linkedAnalysis?.matchScore;
                  const displayDate = app.appliedDate || app.createdAt;

                  return (
                    <tr key={app._id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-3">
                        <Link to="/tracker" className="block">
                          <div className="font-medium text-slate-900 hover:text-blue-700">{app.role}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Building className="w-3 h-3 text-slate-400" />
                            <span>{app.company}</span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{app.location || 'Remote'}</td>
                      <td className="py-2.5 px-3">
                        {typeof displayScore === 'number' ? (
                          <span className="font-semibold text-slate-900">{displayScore}%</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {displayDate ? new Date(displayDate).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-6 border border-dashed border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">No applications recorded yet.</p>
            <Link
              to="/tracker"
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Application</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
