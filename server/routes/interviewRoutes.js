const express = require('express');
const router = express.Router();
const InterviewPrep = require('../models/InterviewPrep');
const Analysis = require('../models/Analysis');
const Resume = require('../models/Resume');
const authMiddleware = require('../middleware/auth');
const { generateInterviewQuestions } = require('../services/geminiService');

router.use(authMiddleware);

// @route   GET /api/interview/readiness
// @desc    Get candidate's interview readiness metrics & skill progress
router.get('/readiness', async (req, res) => {
  try {
    const userId = req.user.id;
    const preps = await InterviewPrep.find({ user: userId });
    const analyses = await Analysis.find({ user: userId });
    const activeResume = await Resume.findOne({ user: userId, isActive: true });

    let totalQuestions = 0;
    let practicedCount = 0;
    const masteredSkillsSet = new Set();
    const improvementSkillsSet = new Set();

    preps.forEach((prep) => {
      const qCount =
        (prep.technicalQuestions?.length || 0) +
        (prep.hrQuestions?.length || 0) +
        (prep.situationalQuestions?.length || 0);
      totalQuestions += qCount;

      const practiced = prep.practicedQuestions?.length || 0;
      practicedCount += practiced;

      // Extract concepts from practiced technical questions
      if (prep.practicedQuestions && prep.practicedQuestions.length > 0) {
        prep.technicalQuestions?.forEach((tq) => {
          if (prep.practicedQuestions.includes(tq.question) && tq.keyConcepts) {
            tq.keyConcepts.forEach((c) => masteredSkillsSet.add(c));
          }
        });
      }
    });

    // Also include active resume skills as baseline mastered skills
    if (activeResume?.detectedSkills) {
      activeResume.detectedSkills.forEach((s) => masteredSkillsSet.add(s));
    }

    // Extract skill gaps from analyses
    analyses.forEach((a) => {
      a.missingSkills?.forEach((ms) => {
        // If not already mastered, list as needing improvement
        if (!masteredSkillsSet.has(ms.name)) {
          improvementSkillsSet.add(ms.name);
        }
      });
    });

    const readinessScore =
      totalQuestions > 0 ? Math.min(100, Math.round((practicedCount / totalQuestions) * 100)) : 0;

    const recentRoles = preps.slice(0, 5).map((p) => ({
      id: p._id,
      jobTitle: p.jobTitle,
      company: p.company,
      createdAt: p.createdAt,
      totalQuestions:
        (p.technicalQuestions?.length || 0) +
        (p.hrQuestions?.length || 0) +
        (p.situationalQuestions?.length || 0),
      practicedCount: p.practicedQuestions?.length || 0,
    }));

    return res.json({
      readiness: {
        totalInterviewsPrepared: preps.length,
        totalQuestions,
        practicedCount,
        readinessScore,
        masteredSkills: Array.from(masteredSkillsSet).slice(0, 15),
        improvementSkills: Array.from(improvementSkillsSet).slice(0, 15),
        recentRoles,
      },
    });
  } catch (error) {
    console.error('Fetch interview readiness error:', error);
    return res.status(500).json({ message: 'Failed to calculate interview readiness' });
  }
});

// @route   POST /api/interview/generate
// @desc    Generate interview questions kit
router.post('/generate', async (req, res) => {
  try {
    let { jobTitle, company, jobDescription, analysisId } = req.body;
    let linkedAnalysis = null;

    if (analysisId) {
      linkedAnalysis = await Analysis.findOne({ _id: analysisId, user: req.user.id });
      if (!linkedAnalysis) {
        return res.status(404).json({ message: 'Job analysis not found' });
      }
      jobTitle = jobTitle || linkedAnalysis.jobTitle;
      company = company || linkedAnalysis.company;
      jobDescription = jobDescription || linkedAnalysis.jobDescription;
    }

    if (!jobTitle) {
      return res.status(400).json({ message: 'Target job title is required' });
    }

    if (!jobDescription || jobDescription.trim().length < 20) {
      return res.status(400).json({
        message: 'A detailed job description is required to generate tailored questions',
      });
    }

    let resume = linkedAnalysis?.resume
      ? await Resume.findOne({ _id: linkedAnalysis.resume, user: req.user.id })
      : null;
    if (!resume) {
      resume = await Resume.findOne({ user: req.user.id, isActive: true });
    }
    if (!resume) {
      resume = await Resume.findOne({ user: req.user.id }).sort({ createdAt: -1 });
    }
    if (!resume?.extractedText?.trim()) {
      return res.status(400).json({
        message: 'Upload a resume with readable text before generating tailored interview questions.',
      });
    }

    const customKey = req.headers['x-gemini-api-key'];

    const aiResult = await generateInterviewQuestions(
      jobTitle.trim(),
      (company || '').trim(),
      jobDescription.trim(),
      resume.extractedText,
      customKey
    );

    const prepRecord = new InterviewPrep({
      user: req.user.id,
      analysis: linkedAnalysis?._id || null,
      jobTitle: jobTitle.trim(),
      company: (company || '').trim(),
      jobDescription: jobDescription.trim(),
      technicalQuestions: aiResult.technicalQuestions,
      hrQuestions: aiResult.hrQuestions,
      situationalQuestions: aiResult.situationalQuestions,
      generalTips: aiResult.generalTips,
      practicedQuestions: [],
    });

    await prepRecord.save();

    return res.status(201).json({
      message: 'Interview preparation guide generated successfully',
      prep: prepRecord,
    });
  } catch (error) {
    console.error('Interview prep generation error:', error);
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Failed to generate interview preparation kit',
    });
  }
});

// @route   GET /api/interview
// @desc    Get user's generated interview preps with question and practiced counts
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { user: req.user.id };

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ jobTitle: regex }, { company: regex }];
    }

    const preps = await InterviewPrep.find(filter)
      .select('jobTitle company createdAt technicalQuestions hrQuestions situationalQuestions practicedQuestions')
      .sort({ createdAt: -1 });

    const formatted = preps.map((p) => {
      const totalQ =
        (p.technicalQuestions?.length || 0) +
        (p.hrQuestions?.length || 0) +
        (p.situationalQuestions?.length || 0);
      const practicedQ = p.practicedQuestions?.length || 0;
      return {
        _id: p._id,
        jobTitle: p.jobTitle,
        company: p.company,
        createdAt: p.createdAt,
        totalQuestions: totalQ,
        practicedCount: practicedQ,
        progressPercent: totalQ > 0 ? Math.round((practicedQ / totalQ) * 100) : 0,
      };
    });

    return res.json({ preps: formatted });
  } catch (error) {
    console.error('Fetch interview preps error:', error);
    return res.status(500).json({ message: 'Failed to fetch interview preparations' });
  }
});

// @route   GET /api/interview/:id
// @desc    Get full details of a specific interview prep
router.get('/:id', async (req, res) => {
  try {
    const prep = await InterviewPrep.findOne({ _id: req.params.id, user: req.user.id });
    if (!prep) {
      return res.status(404).json({ message: 'Interview prep not found' });
    }
    return res.json({ prep });
  } catch (error) {
    console.error('Fetch interview prep error:', error);
    return res.status(500).json({ message: 'Failed to fetch interview prep' });
  }
});

// @route   PATCH /api/interview/:id/toggle-question
// @desc    Toggle question as practiced / mastered
router.patch('/:id/toggle-question', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ message: 'Question string is required' });
    }

    const prep = await InterviewPrep.findOne({ _id: req.params.id, user: req.user.id });
    if (!prep) {
      return res.status(404).json({ message: 'Interview prep not found' });
    }

    const existsIndex = prep.practicedQuestions.indexOf(question);
    if (existsIndex > -1) {
      prep.practicedQuestions.splice(existsIndex, 1);
    } else {
      prep.practicedQuestions.push(question);
    }

    await prep.save();

    return res.json({
      message: 'Question practice status updated',
      practicedQuestions: prep.practicedQuestions,
      isPracticed: existsIndex === -1,
    });
  } catch (error) {
    console.error('Toggle practiced question error:', error);
    return res.status(500).json({ message: 'Failed to update question status' });
  }
});

// @route   DELETE /api/interview/:id
// @desc    Delete an interview prep
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await InterviewPrep.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!deleted) {
      return res.status(404).json({ message: 'Interview prep not found' });
    }
    return res.json({ message: 'Interview prep deleted successfully' });
  } catch (error) {
    console.error('Delete interview prep error:', error);
    return res.status(500).json({ message: 'Failed to delete interview prep' });
  }
});

module.exports = router;
