const express = require('express');
const router = express.Router();
const fs = require('fs');
const Resume = require('../models/Resume');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const { extractTextFromPDF } = require('../services/pdfService');
const { extractSkillsFromResume } = require('../services/geminiService');

// All resume routes require authentication
router.use(authMiddleware);

// @route   POST /api/resumes/upload
// @desc    Upload PDF resume, extract text and save
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No PDF file was uploaded' });
    }

    const filePath = req.file.path;
    const { text, numPages, charCount } = await extractTextFromPDF(filePath);

    if (!text || text.length < 50) {
      return res.status(400).json({
        message: 'Could not extract sufficient readable text from this PDF. Please ensure it is not an image-only scan.',
      });
    }

    // Try extracting structured skills with Gemini if API key is present
    let detectedSkills = [];
    let experienceSummary = '';
    const customKey = req.headers['x-gemini-api-key'];

    try {
      if (customKey || process.env.GEMINI_API_KEY) {
        const aiExtracted = await extractSkillsFromResume(text, customKey);
        detectedSkills = aiExtracted.detectedSkills || [];
        experienceSummary = aiExtracted.experienceSummary || '';
      }
    } catch (aiErr) {
      if (aiErr.code === 'GEMINI_TIMEOUT') {
        throw aiErr;
      }
      console.warn('AI skill extraction skipped/failed, continuing with raw text:', aiErr.message);
    }

    // Mark previous resumes as inactive
    await Resume.updateMany({ user: req.user.id }, { isActive: false });

    const newResume = new Resume({
      user: req.user.id,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      filePath: req.file.path,
      extractedText: text,
      detectedSkills,
      experienceSummary,
      isActive: true,
    });

    await newResume.save();

    return res.status(201).json({
      message: 'Resume uploaded and processed successfully',
      resume: newResume,
      numPages,
      charCount,
    });
  } catch (error) {
    console.error('Resume upload error:', error);
    // Cleanup file if error occurred
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (uErr) {}
    }
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Failed to process resume',
    });
  }
});

// @route   GET /api/resumes
// @desc    Get all resumes of the user
router.get('/', async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ resumes });
  } catch (error) {
    console.error('Fetch resumes error:', error);
    return res.status(500).json({ message: 'Failed to fetch resumes' });
  }
});

// @route   GET /api/resumes/active
// @desc    Get the active resume
router.get('/active', async (req, res) => {
  try {
    let resume = await Resume.findOne({ user: req.user.id, isActive: true });
    if (!resume) {
      // Fallback to most recent
      resume = await Resume.findOne({ user: req.user.id }).sort({ createdAt: -1 });
    }
    return res.json({ resume });
  } catch (error) {
    console.error('Fetch active resume error:', error);
    return res.status(500).json({ message: 'Failed to fetch active resume' });
  }
});

// @route   PUT /api/resumes/:id/activate
// @desc    Set a resume as active
router.put('/:id/activate', async (req, res) => {
  try {
    await Resume.updateMany({ user: req.user.id }, { isActive: false });
    const updated = await Resume.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { isActive: true },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    return res.json({ message: 'Resume set to active', resume: updated });
  } catch (error) {
    console.error('Activate resume error:', error);
    return res.status(500).json({ message: 'Failed to activate resume' });
  }
});

// @route   POST /api/resumes/:id/extract-skills
// @desc    Extract or refresh skills from an uploaded resume using Gemini
router.post('/:id/extract-skills', async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    if (!resume.extractedText?.trim()) {
      return res.status(400).json({ message: 'Resume has no readable extracted text' });
    }

    const customKey = req.headers['x-gemini-api-key'];
    const aiExtracted = await extractSkillsFromResume(resume.extractedText, customKey);
    resume.detectedSkills = aiExtracted.detectedSkills || [];
    if (aiExtracted.experienceSummary) {
      resume.experienceSummary = aiExtracted.experienceSummary;
    }
    await resume.save();

    return res.json({
      message: 'Resume skills extracted successfully',
      resume,
    });
  } catch (error) {
    console.error('Resume skill extraction error:', error);
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Failed to extract skills from resume',
    });
  }
});

// @route   DELETE /api/resumes/:id
// @desc    Delete a resume
router.delete('/:id', async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    if (fs.existsSync(resume.filePath)) {
      try {
        fs.unlinkSync(resume.filePath);
      } catch (err) {}
    }

    await resume.deleteOne();

    return res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Delete resume error:', error);
    return res.status(500).json({ message: 'Failed to delete resume' });
  }
});

module.exports = router;
