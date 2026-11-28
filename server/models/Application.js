const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Role/position is required'],
      trim: true,
    },
    location: {
      type: String,
      default: 'Remote',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Applied', 'Interview', 'Shortlisted', 'Rejected'],
      default: 'Applied',
      index: true,
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    deadlineDate: {
      type: Date,
    },
    salary: {
      type: String,
      default: '',
    },
    jobUrl: {
      type: String,
      default: '',
    },
    jobDescription: {
      type: String,
      default: '',
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    notes: {
      type: String,
      default: '',
    },
    linkedResume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
    },
    linkedAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
    },
    interviewDate: {
      type: Date,
    },
    followUpDate: {
      type: Date,
    },
    followUpNote: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', applicationSchema);
