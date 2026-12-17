import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Building,
  MapPin,
  ExternalLink,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Bell,
  Clock,
  AlertTriangle,
  Lightbulb,
  FileCheck,
} from 'lucide-react';
import {
  getApplications,
  createApplication,
  updateApplication,
  updateApplicationStatus,
  deleteApplication,
  getApplicationStats,
  getApplicationById,
} from '../api/tracker';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ScoreMeter from '../components/ScoreMeter';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Shortlisted', 'Rejected'];

export const ApplicationTracker = () => {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsApplication, setDetailsApplication] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
  const [formCompany, setFormCompany] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formLocation, setFormLocation] = useState('Remote');
  const [formStatus, setFormStatus] = useState('Applied');
  const [formSalary, setFormSalary] = useState('');
  const [formJobUrl, setFormJobUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formMatchScore, setFormMatchScore] = useState('');
  const [formInterviewDate, setFormInterviewDate] = useState('');
  const [formFollowUpDate, setFormFollowUpDate] = useState('');
  const [formFollowUpNote, setFormFollowUpNote] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const isRemindersOnly = filterStatus === 'Reminders';
      const [appsData, statsData] = await Promise.all([
        getApplications({
          status: isRemindersOnly || filterStatus === 'All' ? undefined : filterStatus,
          search: searchQuery || undefined,
          sort: sortBy,
        }),
        getApplicationStats(),
      ]);

      let list = appsData.applications || [];
      if (isRemindersOnly) {
        list = list.filter((a) => a.followUpDate || a.interviewDate);
      }

      setApplications(list);
      setStats(statsData.stats || {});
    } catch (err) {
      console.error(err);
      setError('Failed to fetch applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterStatus, searchQuery, sortBy]);

  const handleOpenAdd = () => {
    setEditingApp(null);
    setFormCompany('');
    setFormRole('');
    setFormLocation('Remote');
    setFormStatus('Applied');
    setFormSalary('');
    setFormJobUrl('');
    setFormNotes('');
    setFormMatchScore('');
    setFormInterviewDate('');
    setFormFollowUpDate('');
    setFormFollowUpNote('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (app) => {
    setEditingApp(app);
    setFormCompany(app.company);
    setFormRole(app.role);
    setFormLocation(app.location || 'Remote');
    setFormStatus(app.status || 'Applied');
    setFormSalary(app.salary || '');
    setFormJobUrl(app.jobUrl || '');
    setFormNotes(app.notes || '');
    setFormMatchScore(app.matchScore !== undefined ? app.matchScore : '');
    setFormInterviewDate(
      app.interviewDate ? new Date(app.interviewDate).toISOString().split('T')[0] : ''
    );
    setFormFollowUpDate(
      app.followUpDate ? new Date(app.followUpDate).toISOString().split('T')[0] : ''
    );
    setFormFollowUpNote(app.followUpNote || '');
    setIsModalOpen(true);
  };

  const handleOpenDetails = async (appId) => {
    setDetailsApplication(null);
    setDetailsError('');
    setLoadingDetails(true);
    setIsDetailsModalOpen(true);
    try {
      const data = await getApplicationById(appId);
      setDetailsApplication(data.application);
    } catch (err) {
      console.error(err);
      setDetailsError(err.response?.data?.message || 'Failed to load application details.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCloseDetails = () => {
    setIsDetailsModalOpen(false);
    setDetailsApplication(null);
    setDetailsError('');
  };

  const handleSaveApplication = async (e) => {
    e.preventDefault();
    if (!formCompany.trim() || !formRole.trim()) {
      setError('Company name and role are required.');
      return;
    }

    try {
      const payload = {
        company: formCompany.trim(),
        role: formRole.trim(),
        location: formLocation.trim(),
        status: formStatus,
        salary: formSalary.trim(),
        jobUrl: formJobUrl.trim(),
        notes: formNotes.trim(),
        matchScore: formMatchScore !== '' ? Number(formMatchScore) : undefined,
        interviewDate: formInterviewDate ? new Date(formInterviewDate) : null,
        followUpDate: formFollowUpDate ? new Date(formFollowUpDate) : null,
        followUpNote: formFollowUpNote.trim(),
      };

      if (editingApp) {
        await updateApplication(editingApp._id, payload);
        setSuccess('Application updated.');
      } else {
        await createApplication(payload);
        setSuccess('Application created.');
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save application.');
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await updateApplicationStatus(appId, newStatus);
      await loadData();
    } catch (err) {
      console.error(err);
      setError('Failed to update status.');
    }
  };

  const handleDelete = async (appId, companyName) => {
    if (!window.confirm(`Delete application for ${companyName}?`)) return;
    try {
      await deleteApplication(appId);
      setSuccess('Application removed.');
      await loadData();
    } catch (err) {
      console.error(err);
      setError('Failed to delete application.');
    }
  };

  const getUrgency = (dateStr) => {
    if (!dateStr) return null;
    const now = new Date();
    const d = new Date(dateStr);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (d < startOfToday) return 'overdue';
    if (d <= endOfToday) return 'today';
    return 'upcoming';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Application Tracker & Reminders
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your applications, schedule interview dates, and set follow-up reminders.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-xs transition self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Application</span>
        </button>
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

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {['All', ...STATUS_OPTIONS, 'Reminders'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition flex items-center gap-1 ${
                  filterStatus === status
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {status === 'Reminders' && <Bell className="w-3 h-3" />}
                <span>{status}</span>
                {status === 'All' && stats.total ? ` (${stats.total})` : ''}
                {status === 'Applied' && stats.applied ? ` (${stats.applied})` : ''}
                {status === 'Interview' && stats.interview ? ` (${stats.interview})` : ''}
                {status === 'Shortlisted' && stats.shortlisted ? ` (${stats.shortlisted})` : ''}
                {status === 'Rejected' && stats.rejected ? ` (${stats.rejected})` : ''}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
            >
              <option value="newest">Newest</option>
              <option value="interview_soon">Interview Date</option>
              <option value="followup_soon">Follow-up Date</option>
              <option value="score_desc">Match Score</option>
              <option value="company_asc">Company (A-Z)</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {applications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-slate-50/70">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Position & Company</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Scheduled Dates & Reminders</th>
                  <th className="py-2.5 px-4 font-semibold">Match Score</th>
                  <th className="py-2.5 px-4 font-semibold">Compensation</th>
                  <th className="py-2.5 px-4 font-semibold">Applied</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => {
                  const interviewUrgency = getUrgency(app.interviewDate);
                  const followUpUrgency = getUrgency(app.followUpDate);

                  return (
                    <tr key={app._id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(app._id)}
                          aria-label={`View application details for ${app.role} at ${app.company}`}
                          className="block text-left rounded cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                        >
                          <div className="font-semibold text-slate-900 hover:text-blue-700">{app.role}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <Building className="w-3 h-3 text-slate-400" />
                            <span>{app.company}</span>
                          </div>
                          {app.notes && (
                            <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs truncate italic">
                              "{app.notes}"
                            </p>
                          )}
                        </button>
                        {app.jobUrl && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block text-blue-600 hover:underline"
                            title="Open job link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={app.status} />
                          <select
                            value={app.status}
                            onChange={(e) => handleStatusChange(app._id, e.target.value)}
                            className="text-[10px] bg-slate-50 border border-slate-200 rounded px-1 py-0.5 text-slate-600 hover:text-slate-900 cursor-pointer focus:outline-none"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* Dates & Reminders Column */}
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          {app.interviewDate ? (
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-medium text-slate-800">
                                Interview: {new Date(app.interviewDate).toLocaleDateString()}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                  interviewUrgency === 'overdue'
                                    ? 'bg-rose-50 text-rose-700'
                                    : interviewUrgency === 'today'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {interviewUrgency}
                              </span>
                            </div>
                          ) : null}

                          {app.followUpDate ? (
                            <div className="flex items-center gap-1.5">
                              <Bell className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="text-slate-700">
                                Follow-up: {new Date(app.followUpDate).toLocaleDateString()}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                  followUpUrgency === 'overdue'
                                    ? 'bg-rose-50 text-rose-700'
                                    : followUpUrgency === 'today'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {followUpUrgency}
                              </span>
                            </div>
                          ) : null}

                          {!app.interviewDate && !app.followUpDate && (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {typeof (app.matchScore ?? app.linkedAnalysis?.matchScore) === 'number' ? (
                          <span className="font-semibold text-slate-900">
                            {app.matchScore ?? app.linkedAnalysis?.matchScore}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-600">{app.salary || '—'}</td>

                      <td className="py-3 px-4 text-slate-500">
                        {new Date(app.appliedDate).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(app)}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(app._id, app.company)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-xs text-slate-500">No applications found.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingApp ? 'Edit Application & Reminders' : 'Add Application'}
      >
        <form onSubmit={handleSaveApplication} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Company *
              </label>
              <input
                type="text"
                required
                placeholder="Google"
                value={formCompany}
                onChange={(e) => setFormCompany(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role *
              </label>
              <input
                type="text"
                required
                placeholder="Software Engineer Intern"
                value={formRole}
                onChange={(e) => setFormRole(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Location
              </label>
              <input
                type="text"
                placeholder="Remote / San Francisco"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* PRIORITY 3: Reminders Section */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1">
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              Dates & Reminders
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Interview Date
                </label>
                <input
                  type="date"
                  value={formInterviewDate}
                  onChange={(e) => setFormInterviewDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Follow-up Reminder Date
                </label>
                <input
                  type="date"
                  value={formFollowUpDate}
                  onChange={(e) => setFormFollowUpDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Follow-up Note (e.g. Email recruiter, ask for decision)
              </label>
              <input
                type="text"
                placeholder="Follow up on technical round result"
                value={formFollowUpNote}
                onChange={(e) => setFormFollowUpNote(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Compensation / Stipend
              </label>
              <input
                type="text"
                placeholder="$45/hr"
                value={formSalary}
                onChange={(e) => setFormSalary(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Match Score (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                placeholder="85"
                value={formMatchScore}
                onChange={(e) => setFormMatchScore(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Job URL
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={formJobUrl}
              onChange={(e) => setFormJobUrl(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              General Notes
            </label>
            <textarea
              rows={2}
              placeholder="Referral name, recruiter email, interview topics discussed..."
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetails}
        title="Application Details"
        maxWidth="max-w-2xl"
      >
        {loadingDetails ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading application details...</div>
        ) : detailsError ? (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {detailsError}
          </div>
        ) : detailsApplication ? (
          <div className="space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{detailsApplication.role}</h3>
                <p className="mt-1 text-slate-600 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  {detailsApplication.company}
                  {detailsApplication.location && (
                    <span className="ml-1 inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3 h-3" /> {detailsApplication.location}
                    </span>
                  )}
                </p>
              </div>
              <StatusBadge status={detailsApplication.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Application date</p>
                <p className="mt-1 text-slate-900">
                  {detailsApplication.appliedDate
                    ? new Date(detailsApplication.appliedDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Compensation / stipend</p>
                <p className="mt-1 text-slate-900">{detailsApplication.salary || '—'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Match score</p>
                <p className="mt-1 text-slate-900">
                  {typeof detailsApplication.matchScore === 'number'
                    ? `${detailsApplication.matchScore}%`
                    : '—'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Deadline</p>
                <p className="mt-1 text-slate-900">
                  {detailsApplication.deadlineDate
                    ? new Date(detailsApplication.deadlineDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Interview date</p>
                <p className="mt-1 text-slate-900">
                  {detailsApplication.interviewDate
                    ? new Date(detailsApplication.interviewDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Follow-up date</p>
                <p className="mt-1 text-slate-900">
                  {detailsApplication.followUpDate
                    ? new Date(detailsApplication.followUpDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
            </div>

            {detailsApplication.jobUrl && (
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Job posting</p>
                <a
                  href={detailsApplication.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline break-all"
                >
                  {detailsApplication.jobUrl}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}

            {detailsApplication.linkedAnalysis && (
              <div className="space-y-3.5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Original Job Match Analysis
                </h3>

                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center gap-5 justify-between pb-4 border-b border-slate-100">
                    <div className="text-center sm:text-left">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        Match Assessment
                      </span>
                      <h4 className="text-base font-bold text-slate-900 mt-1.5">
                        {detailsApplication.linkedAnalysis.jobTitle || detailsApplication.role}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {detailsApplication.linkedAnalysis.company || detailsApplication.company || 'Role'}
                      </p>
                    </div>
                    <ScoreMeter
                      score={detailsApplication.linkedAnalysis.matchScore}
                      breakdown={detailsApplication.linkedAnalysis.scoreBreakdown}
                    />
                  </div>

                  {detailsApplication.linkedAnalysis.summaryVerdict && (
                    <div className="mt-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                      <p className="text-[11px] font-semibold text-slate-900 uppercase tracking-wider mb-1">
                        Summary Verdict
                      </p>
                      {detailsApplication.linkedAnalysis.summaryVerdict}
                    </div>
                  )}
                </div>

                {detailsApplication.linkedAnalysis.matchedSkills?.length > 0 && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-2.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Matching Skills ({detailsApplication.linkedAnalysis.matchedSkills.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {detailsApplication.linkedAnalysis.matchedSkills.map((skill, idx) => (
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

                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Identified Skill Gaps ({detailsApplication.linkedAnalysis.missingSkills?.length || 0})
                  </h4>
                  {detailsApplication.linkedAnalysis.missingSkills?.length > 0 ? (
                    <div className="space-y-2.5">
                      {detailsApplication.linkedAnalysis.missingSkills.map((gap, idx) => (
                        <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{gap.name}</span>
                            <span
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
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

                {detailsApplication.linkedAnalysis.improvementSuggestions?.length > 0 && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-slate-500" />
                      Recommendations
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {detailsApplication.linkedAnalysis.improvementSuggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-slate-400 font-bold">•</span>
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detailsApplication.linkedAnalysis.resumeBulletSuggestions?.length > 0 && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-blue-600" />
                      Suggested Resume Bullet Points
                    </h4>
                    <div className="space-y-2">
                      {detailsApplication.linkedAnalysis.resumeBulletSuggestions.map((bullet, idx) => (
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

                {detailsApplication.linkedAnalysis.jobDescription && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
                    <h4 className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                      Analyzed Job Description
                    </h4>
                    <p className="whitespace-pre-wrap leading-relaxed text-slate-700">
                      {detailsApplication.linkedAnalysis.jobDescription}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Job description</p>
              <p className="whitespace-pre-wrap leading-relaxed text-slate-700">
                {detailsApplication.jobDescription || 'No job description saved.'}
              </p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Notes</p>
              <p className="whitespace-pre-wrap leading-relaxed text-slate-700">
                {detailsApplication.notes || 'No notes saved.'}
              </p>
            </div>

            {detailsApplication.followUpNote && (
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Follow-up note</p>
                <p className="whitespace-pre-wrap leading-relaxed text-slate-700">{detailsApplication.followUpNote}</p>
              </div>
            )}

            {(detailsApplication.linkedResume || detailsApplication.linkedAnalysis) && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Linked records</p>
                {detailsApplication.linkedResume && (
                  <p className="text-slate-700">
                    Resume: {detailsApplication.linkedResume.fileName || 'Linked resume'}
                  </p>
                )}
                {detailsApplication.linkedAnalysis && (
                  <p className="text-slate-700">
                    Job analysis
                    {typeof detailsApplication.linkedAnalysis.matchScore === 'number'
                      ? `: ${detailsApplication.linkedAnalysis.matchScore}% match`
                      : ''}
                  </p>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400">
              {detailsApplication.createdAt && (
                <span>Created {new Date(detailsApplication.createdAt).toLocaleString()}</span>
              )}
              {detailsApplication.updatedAt && (
                <span className="ml-3">Updated {new Date(detailsApplication.updatedAt).toLocaleString()}</span>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default ApplicationTracker;
