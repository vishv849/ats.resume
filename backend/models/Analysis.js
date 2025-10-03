const mongoose = require('mongoose');

const keywordSchema = new mongoose.Schema({
  word: {
    type: String,
    required: true
  },
  count: {
    type: Number,
    required: true
  },
  relevance: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  }
});

const analysisSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  overallScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  keywordScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  formattingScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  sectionsScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  readabilityScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  keywords: [keywordSchema],
  matchedKeywords: [String],
  suggestions: [String],
  strengths: [String],
  improvements: [String],
  jobDescription: {
    type: String,
    default: ''
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  analysisDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better query performance
analysisSchema.index({ userId: 1, uploadedAt: -1 });
analysisSchema.index({ filename: 1 });
analysisSchema.index({ overallScore: -1 });

module.exports = mongoose.model('Analysis', analysisSchema);
