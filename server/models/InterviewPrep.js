const mongoose = require('mongoose');

const interviewPrepSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    analysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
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
      default: '',
    },
    technicalQuestions: [
      {
        question: { type: String, required: true },
        category: { type: String, default: 'Core Tech' },
        difficulty: {
          type: String,
          enum: ['Easy', 'Medium', 'Hard'],
          default: 'Medium',
        },
        keyConcepts: [{ type: String }],
        sampleAnswerOutline: { type: String, default: '' },
      },
    ],
    hrQuestions: [
      {
        question: { type: String, required: true },
        purpose: { type: String, default: 'Culture & Motivation' },
        starTip: { type: String, default: '' },
        sampleResponseGuidance: { type: String, default: '' },
      },
    ],
    situationalQuestions: [
      {
        scenario: { type: String, default: '' },
        question: { type: String, required: true },
        bestApproach: { type: String, default: '' },
      },
    ],
    generalTips: [{ type: String }],
    practicedQuestions: [
      {
        type: String,
      },
    ],
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewPrep', interviewPrepSchema);
