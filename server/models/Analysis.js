const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: false,
    },
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      default: '',
      trim: true,
    },
    jobDescription: {
      type: String,
      required: true,
    },
    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    scoreBreakdown: {
      technicalSkills: { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      softSkills: { type: Number, default: 0 },
      education: { type: Number, default: 0 },
    },
    summaryVerdict: {
      type: String,
      default: '',
    },
    matchedSkills: [
      {
        type: String,
      },
    ],
    missingSkills: [
      {
        name: { type: String, required: true },
        priority: {
          type: String,
          enum: ['Critical', 'Important', 'Nice to have'],
          default: 'Important',
        },
        recommendation: { type: String, default: '' },
      },
    ],
    improvementSuggestions: [
      {
        type: String,
      },
    ],
    resumeBulletSuggestions: [
      {
        type: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Analysis', analysisSchema);
