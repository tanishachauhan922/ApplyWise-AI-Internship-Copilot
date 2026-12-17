const express = require('express');
const router = express.Router();
const Application = require('../models/Application');
const InterviewPrep = require('../models/InterviewPrep');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// @route   GET /api/applications/reminders
// @desc    Get upcoming interview and follow-up reminders
router.get('/reminders', async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const in7Days = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Find applications with follow-up date or interview date
    const applications = await Application.find({
      user: userId,
      $or: [
        { followUpDate: { $exists: true, $ne: null } },
        { interviewDate: { $exists: true, $ne: null } },
      ],
    }).sort({ interviewDate: 1, followUpDate: 1 });

    const reminders = [];

    applications.forEach((app) => {
      // Check Interview Date
      if (app.interviewDate) {
        const iDate = new Date(app.interviewDate);
        let urgency = 'upcoming';
        if (iDate < startOfToday) urgency = 'overdue';
        else if (iDate <= endOfToday) urgency = 'today';

        if (iDate <= in7Days || urgency === 'overdue') {
          reminders.push({
            id: `${app._id}-interview`,
            applicationId: app._id,
            company: app.company,
            role: app.role,
            type: 'interview',
            title: `Interview: ${app.role} @ ${app.company}`,
            date: iDate,
            urgency,
            status: app.status,
          });
        }
      }

      // Check Follow-up Date
      if (app.followUpDate) {
        const fDate = new Date(app.followUpDate);
        let urgency = 'upcoming';
        if (fDate < startOfToday) urgency = 'overdue';
        else if (fDate <= endOfToday) urgency = 'today';

        if (fDate <= in7Days || urgency === 'overdue') {
          reminders.push({
            id: `${app._id}-followup`,
            applicationId: app._id,
            company: app.company,
            role: app.role,
            type: 'followup',
            title: `Follow up: ${app.company} (${app.role})`,
            date: fDate,
            urgency,
            status: app.status,
            note: app.followUpNote || '',
          });
        }
      }
    });

    // Sort by date ascending
    reminders.sort((a, b) => new Date(a.date) - new Date(b.date));

    return res.json({ reminders });
  } catch (error) {
    console.error('Fetch reminders error:', error);
    return res.status(500).json({ message: 'Failed to fetch application reminders' });
  }
});

// @route   POST /api/applications
// @desc    Add a new job application
router.post('/', async (req, res) => {
  try {
    const {
      company,
      role,
      location,
      status,
      appliedDate,
      deadlineDate,
      salary,
      jobUrl,
      jobDescription,
      matchScore,
      notes,
      linkedResume,
      linkedAnalysis,
      interviewDate,
      followUpDate,
      followUpNote,
    } = req.body;

    if (!company || !role) {
      return res.status(400).json({ message: 'Company name and role are required' });
    }

    const application = new Application({
      user: req.user.id,
      company: company.trim(),
      role: role.trim(),
      location: (location || 'Remote').trim(),
      status: status || 'Applied',
      appliedDate: appliedDate ? new Date(appliedDate) : new Date(),
      deadlineDate: deadlineDate ? new Date(deadlineDate) : undefined,
      salary: salary || '',
      jobUrl: jobUrl || '',
      jobDescription: jobDescription || '',
      matchScore:
        matchScore !== undefined &&
        matchScore !== null &&
        matchScore !== '' &&
        !Number.isNaN(Number(matchScore))
          ? Number(matchScore)
          : undefined,
      notes: notes || '',
      linkedResume: linkedResume || undefined,
      linkedAnalysis: linkedAnalysis || undefined,
      interviewDate: interviewDate ? new Date(interviewDate) : undefined,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      followUpNote: followUpNote || '',
    });

    await application.save();

    return res.status(201).json({
      message: 'Application created successfully',
      application,
    });
  } catch (error) {
    console.error('Create application error:', error);
    return res.status(500).json({ message: 'Failed to create application' });
  }
});

// @route   GET /api/applications/stats
// @desc    Get dashboard metrics & status counts
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;
    const [all, preps] = await Promise.all([
      Application.find({ user: userId }).populate('linkedAnalysis', 'matchScore'),
      InterviewPrep.find({ user: userId }).select(
        'analysis jobTitle company technicalQuestions hrQuestions situationalQuestions practicedQuestions'
      ),
    ]);

    const total = all.length;
    let applied = 0;
    let interview = 0;
    let shortlisted = 0;
    let rejected = 0;
    let totalScore = 0;
    let scoredCount = 0;

    let appliedPracticedCount = 0;
    let appliedTotalQuestions = 0;
    let practicedRolesCount = 0;
    const countedPrepIds = new Set();

    const findMatchingPrep = (app) => {
      const linkedId = app.linkedAnalysis?._id || app.linkedAnalysis;
      if (linkedId) {
        const byAnalysis = preps.find(
          (p) => p.analysis && String(p.analysis) === String(linkedId)
        );
        if (byAnalysis) return byAnalysis;
      }

      const appRole = (app.role || '').trim().toLowerCase();
      const appCompany = (app.company || '').trim().toLowerCase();
      if (!appRole) return null;

      if (appCompany) {
        const exactMatch = preps.find(
          (p) =>
            (p.jobTitle || '').trim().toLowerCase() === appRole &&
            (p.company || '').trim().toLowerCase() === appCompany
        );
        if (exactMatch) return exactMatch;
      }

      return preps.find((p) => (p.jobTitle || '').trim().toLowerCase() === appRole) || null;
    };

    all.forEach((app) => {
      if (app.status === 'Applied') applied++;
      else if (app.status === 'Interview') interview++;
      else if (app.status === 'Shortlisted') shortlisted++;
      else if (app.status === 'Rejected') rejected++;

      const score =
        typeof app.matchScore === 'number' && !Number.isNaN(app.matchScore)
          ? app.matchScore
          : typeof app.linkedAnalysis?.matchScore === 'number' &&
            !Number.isNaN(app.linkedAnalysis.matchScore)
          ? app.linkedAnalysis.matchScore
          : null;

      if (score !== null) {
        totalScore += score;
        scoredCount++;
      }

      const matchedPrep = findMatchingPrep(app);
      if (matchedPrep && !countedPrepIds.has(String(matchedPrep._id))) {
        const qCount =
          (matchedPrep.technicalQuestions?.length || 0) +
          (matchedPrep.hrQuestions?.length || 0) +
          (matchedPrep.situationalQuestions?.length || 0);
        if (qCount > 0) {
          countedPrepIds.add(String(matchedPrep._id));
          appliedTotalQuestions += qCount;
          appliedPracticedCount += matchedPrep.practicedQuestions?.length || 0;
          practicedRolesCount += 1;
        }
      }
    });

    let averageMatchScore = null;
    let scoreSource = null;

    if (appliedTotalQuestions > 0) {
      averageMatchScore = Math.min(
        100,
        Math.round((appliedPracticedCount / appliedTotalQuestions) * 100)
      );
      scoreSource = 'practice';
    } else if (scoredCount > 0) {
      averageMatchScore = Math.round(totalScore / scoredCount);
      scoreSource = 'match';
    }

    return res.json({
      stats: {
        total,
        applied,
        interview,
        shortlisted,
        rejected,
        scoredCount,
        practicedRolesCount,
        appliedPracticedCount,
        appliedTotalQuestions,
        scoreSource,
        averageMatchScore,
      },
    });
  } catch (error) {
    console.error('Fetch stats error:', error);
    return res.status(500).json({ message: 'Failed to fetch application statistics' });
  }
});

// @route   GET /api/applications
// @desc    Get applications with search, filter, and sorting
router.get('/', async (req, res) => {
  try {
    const { status, search, sort } = req.query;
    const filter = { user: req.user.id };

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ company: regex }, { role: regex }, { location: regex }, { notes: regex }];
    }

    let sortOption = { appliedDate: -1, createdAt: -1 };
    if (sort === 'score_desc') {
      sortOption = { matchScore: -1, createdAt: -1 };
    } else if (sort === 'company_asc') {
      sortOption = { company: 1, createdAt: -1 };
    } else if (sort === 'oldest') {
      sortOption = { appliedDate: 1, createdAt: 1 };
    } else if (sort === 'interview_soon') {
      sortOption = { interviewDate: 1, createdAt: -1 };
    } else if (sort === 'followup_soon') {
      sortOption = { followUpDate: 1, createdAt: -1 };
    }

    const applications = await Application.find(filter)
      .populate('linkedAnalysis', 'matchScore')
      .sort(sortOption);

    return res.json({ applications });
  } catch (error) {
    console.error('Fetch applications error:', error);
    return res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

// @route   GET /api/applications/:id
// @desc    Get single application
router.get('/:id', async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).populate('linkedResume', 'fileName').populate('linkedAnalysis');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    return res.json({ application });
  } catch (error) {
    console.error('Fetch application error:', error);
    return res.status(500).json({ message: 'Failed to fetch application' });
  }
});

// @route   PUT /api/applications/:id
// @desc    Update full application details
router.put('/:id', async (req, res) => {
  try {
    const updated = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Application not found' });
    }

    return res.json({ message: 'Application updated', application: updated });
  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ message: 'Failed to update application' });
  }
});

// @route   PATCH /api/applications/:id/status
// @desc    Quick update application status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Applied', 'Interview', 'Shortlisted', 'Rejected'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid application status' });
    }

    const updated = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: { status } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Application not found' });
    }

    return res.json({ message: 'Status updated', application: updated });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ message: 'Failed to update status' });
  }
});

// @route   DELETE /api/applications/:id
// @desc    Delete an application
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Application not found' });
    }

    return res.json({ message: 'Application deleted successfully' });
  } catch (error) {
    console.error('Delete application error:', error);
    return res.status(500).json({ message: 'Failed to delete application' });
  }
});

module.exports = router;
