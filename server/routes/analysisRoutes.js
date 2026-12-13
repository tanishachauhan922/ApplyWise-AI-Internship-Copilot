const express = require('express');
const router = express.Router();
const Analysis = require('../models/Analysis');
const Resume = require('../models/Resume');
const authMiddleware = require('../middleware/auth');
const { analyzeJobMatch } = require('../services/geminiService');

router.use(authMiddleware);

// @route   POST /api/analysis
// @desc    Analyze resume against job description (Match Score + Skill Gap Analysis)
router.post('/', async (req, res) => {
  try {
    const { resumeId, jobTitle, company, jobDescription, directResumeText } = req.body;

    if (!jobTitle || !jobDescription) {
      return res.status(400).json({ message: 'Job title and job description are required' });
    }

    let resumeText = directResumeText;
    let selectedResumeId = resumeId;

    if (!resumeText) {
      let resume;
      if (resumeId) {
        resume = await Resume.findOne({ _id: resumeId, user: req.user.id });
      } else {
        resume = await Resume.findOne({ user: req.user.id, isActive: true });
        if (!resume) {
          resume = await Resume.findOne({ user: req.user.id }).sort({ createdAt: -1 });
        }
      }

      if (!resume) {
        return res.status(400).json({
          message: 'No resume found. Please upload a PDF resume first or provide resume text.',
        });
      }

      resumeText = resume.extractedText;
      selectedResumeId = resume._id;
    }

    const customKey = req.headers['x-gemini-api-key'];

    // Call Gemini API to perform match analysis and skill gap detection
    const aiResult = await analyzeJobMatch(
      resumeText,
      jobTitle,
      jobDescription,
      customKey
    );

    const newAnalysis = new Analysis({
      user: req.user.id,
      resume: selectedResumeId,
      jobTitle: jobTitle.trim(),
      company: (company || '').trim(),
      jobDescription: jobDescription.trim(),
      matchScore: Math.min(100, Math.max(0, Math.round(aiResult.matchScore || 0))),
      scoreBreakdown: {
        technicalSkills: aiResult.scoreBreakdown?.technicalSkills || 0,
        experience: aiResult.scoreBreakdown?.experience || 0,
        softSkills: aiResult.scoreBreakdown?.softSkills || 0,
        education: aiResult.scoreBreakdown?.education || 0,
      },
      summaryVerdict: aiResult.summaryVerdict || '',
      matchedSkills: aiResult.matchedSkills || [],
      missingSkills: aiResult.missingSkills || [],
      improvementSuggestions: aiResult.improvementSuggestions || [],
      resumeBulletSuggestions: aiResult.resumeBulletSuggestions || [],
    });

    await newAnalysis.save();

    return res.status(201).json({
      message: 'Analysis completed successfully',
      analysis: newAnalysis,
    });
  } catch (error) {
    console.error('Job analysis error:', error);
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Failed to complete job description analysis',
    });
  }
});

// @route   GET /api/analysis
// @desc    Get user's previous analyses
router.get('/', async (req, res) => {
  try {
    const analyses = await Analysis.find({ user: req.user.id })
      .populate('resume', 'fileName createdAt')
      .sort({ createdAt: -1 });
    return res.json({ analyses });
  } catch (error) {
    console.error('Fetch analyses error:', error);
    return res.status(500).json({ message: 'Failed to fetch analyses' });
  }
});

// @route   GET /api/analysis/:id
// @desc    Get details of a specific analysis
router.get('/:id', async (req, res) => {
  try {
    const analysis = await Analysis.findOne({ _id: req.params.id, user: req.user.id }).populate(
      'resume',
      'fileName createdAt'
    );
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis record not found' });
    }
    return res.json({ analysis });
  } catch (error) {
    console.error('Fetch analysis error:', error);
    return res.status(500).json({ message: 'Failed to fetch analysis' });
  }
});

// @route   DELETE /api/analysis/:id
// @desc    Delete an analysis
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Analysis.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!deleted) {
      return res.status(404).json({ message: 'Analysis not found' });
    }
    return res.json({ message: 'Analysis deleted successfully' });
  } catch (error) {
    console.error('Delete analysis error:', error);
    return res.status(500).json({ message: 'Failed to delete analysis' });
  }
});

module.exports = router;
