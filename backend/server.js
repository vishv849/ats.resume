const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Database connection
const connectDB = require('./config/database');
const Analysis = require('./models/Analysis');

// Error handling utilities
const {
  errorHandler,
  asyncHandler,
  validateRequiredFields,
  validateFileType,
  validateFileSize,
  FileError,
  ValidationError,
  DatabaseError,
  NotFoundError,
  RateLimitError,
  errorLogger
} = require('./utils/errors');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Rate limiting
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 uploads per windowMs
  message: 'Too many upload attempts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/', apiLimiter);

// Serve static files from ats-resume-analyzer-react/public
app.use(express.static(path.join(__dirname, '../ats-resume-analyzer-react/public')));

// Serve static files from root directory (for ats-analyzer files)
app.use(express.static(path.join(__dirname, '..')));

// Serve ats-analyzer.html at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../ats-analyzer.html'));
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (validTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new FileError('Only PDF, DOC, and DOCX files are allowed'), false);
    }
  }
});

// Routes

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Server is running', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Resume upload endpoint
app.post('/api/upload-resume', uploadLimiter, upload.single('resume'), asyncHandler(async (req, res) => {
  validateRequiredFields(['jobDescription'], req.body);
  validateFileType(req.file, [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]);
  validateFileSize(req.file, parseInt(process.env.MAX_FILE_SIZE) || 10485760); // 10MB default

  const { jobDescription } = req.body;

  // Mock AI analysis - in real app, you'd use AI/ML services
  const analysisData = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    fileSize: req.file.size,
    filePath: req.file.path,
    overallScore: Math.floor(Math.random() * 100) + 1,
    keywordScore: Math.floor(Math.random() * 100) + 1,
    formattingScore: Math.floor(Math.random() * 100) + 1,
    sectionsScore: Math.floor(Math.random() * 100) + 1,
    readabilityScore: Math.floor(Math.random() * 100) + 1,
    keywords: [
      { word: 'JavaScript', count: 5, relevance: 95 },
      { word: 'React', count: 3, relevance: 90 },
      { word: 'Node.js', count: 2, relevance: 85 },
      { word: 'Python', count: 4, relevance: 80 },
      { word: 'SQL', count: 2, relevance: 75 }
    ],
    matchedKeywords: ['JavaScript', 'React', 'Node.js', 'Python'],
    suggestions: [
      'Add more quantifiable achievements with metrics',
      'Include specific project outcomes and impact',
      'Optimize for ATS keywords: leadership, innovation, collaboration',
      'Add technical certifications and courses'
    ],
    strengths: [
      'Strong technical skills mentioned',
      'Good use of action verbs',
      'Clear career progression'
    ],
    improvements: [
      'Missing specific metrics for achievements',
      'Could benefit from more industry keywords',
      'Consider adding a summary section'
    ],
    jobDescription: jobDescription || ''
  };

  // Save analysis to database
  const analysis = new Analysis(analysisData);
  await analysis.save();

  res.json({ 
    success: true, 
    analysis: {
      id: analysis._id,
      filename: analysis.filename,
      originalName: analysis.originalName,
      size: analysis.fileSize,
      score: analysis.overallScore,
      keywords: analysis.keywords,
      suggestions: analysis.suggestions,
      strengths: analysis.strengths,
      improvements: analysis.improvements,
      uploadedAt: analysis.uploadedAt
    }
  });
}));

// Get all analyses
app.get('/api/analyses', asyncHandler(async (req, res) => {
  const analyses = await Analysis.find()
    .sort({ uploadedAt: -1 })
    .select('filename originalName fileSize overallScore keywords uploadedAt')
    .limit(50);

  res.json(analyses);
}));

// Get specific analysis by ID
app.get('/api/analyses/:id', asyncHandler(async (req, res) => {
  const analysis = await Analysis.findById(req.params.id);
  
  if (!analysis) {
    throw new NotFoundError('Analysis not found');
  }

  res.json(analysis);
}));

// Delete analysis by ID
app.delete('/api/analyses/:id', asyncHandler(async (req, res) => {
  const analysis = await Analysis.findByIdAndDelete(req.params.id);
  
  if (!analysis) {
    throw new NotFoundError('Analysis not found');
  }

  // Optionally delete the uploaded file
  const fs = require('fs').promises;
  try {
    await fs.unlink(analysis.filePath);
  } catch (fileError) {
    console.warn('Could not delete file:', fileError.message);
  }

  res.json({ success: true, message: 'Analysis deleted successfully' });
}));

// Get analyses statistics
app.get('/api/analytics/stats', asyncHandler(async (req, res) => {
  const totalAnalyses = await Analysis.countDocuments();
  const avgScore = await Analysis.aggregate([
    { $group: { _id: null, avgScore: { $avg: '$overallScore' } } }
  ]);
  
  const scoreDistribution = await Analysis.aggregate([
    {
      $bucket: {
        groupBy: '$overallScore',
        boundaries: [0, 60, 70, 80, 90, 101],
        default: 'Other',
        output: {
          count: { $sum: 1 }
        }
      }
    }
  ]);

  res.json({
    totalAnalyses,
    averageScore: avgScore[0]?.avgScore || 0,
    scoreDistribution
  });
}));

// Error handling middleware
app.use(errorHandler);

// Create uploads directory
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📁 Uploads directory: ${uploadsDir}`);
  console.log(`🗄️  Database: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/ats-resume-analyzer'}`);
});
