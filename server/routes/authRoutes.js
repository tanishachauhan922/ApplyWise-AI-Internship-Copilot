const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const InterviewPrep = require('../models/InterviewPrep');
const authMiddleware = require('../middleware/auth');

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'applywise_jwt_secret_token_key_internship_copilot_2026';
  return jwt.sign(
    { id: user._id, email: user.email, name: user.name },
    secret,
    { expiresIn: '7d' }
  );
};

// Validate password requirements
const validatePasswordCriteria = (password) => {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one digit (0-9).';
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
    return 'Password must include at least one special character (!@#$%^&*...).';
  }
  return null;
};

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const pwdError = validatePasswordCriteria(password);
    if (pwdError) {
      return res.status(400).json({ message: pwdError });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = new User({
      name: name.trim(),
      email: cleanEmail,
      password,
    });

    await user.save();

    const token = signToken(user);

    return res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'Internal server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide both email and password' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Internal server error during login' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({ user });
  } catch (error) {
    console.error('Auth verification error:', error);
    return res.status(500).json({ message: 'Failed to authenticate user' });
  }
});

// @route   GET /api/auth/usage
// @desc    Return current monthly AI usage for the authenticated user
router.get('/usage', authMiddleware, async (req, res) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const limit = Number(process.env.AI_MONTHLY_LIMIT) || 50;
    const [resumes, analyses, interviewGuides] = await Promise.all([
      Resume.countDocuments({ user: req.user.id, createdAt: { $gte: startOfMonth } }),
      Analysis.countDocuments({ user: req.user.id, createdAt: { $gte: startOfMonth } }),
      InterviewPrep.countDocuments({ user: req.user.id, createdAt: { $gte: startOfMonth } }),
    ]);
    const used = resumes + analyses + interviewGuides;

    return res.json({
      used,
      limit,
      remaining: Math.max(limit - used, 0),
      periodStart: startOfMonth,
      breakdown: {
        resumeUploads: resumes,
        jobAnalyses: analyses,
        interviewGuides,
      },
    });
  } catch (error) {
    console.error('Usage lookup error:', error);
    return res.status(500).json({ message: 'Failed to load usage information' });
  }
});

module.exports = router;
