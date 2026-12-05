import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authMiddleware } from '../middleware/auth.js';
import { adminMiddleware } from '../middleware/admin.js';
import { db } from '../db.js';
import { isAdminEmail } from '../utils/adminConfig.js';
import { computeCareerFit } from '../utils/careerFit.js';
import { validateStudyAnnouncement } from '../utils/topicValidator.js';

const router = express.Router();
router.use(authMiddleware);
router.use(adminMiddleware);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer memory storage so files can be persisted to MongoDB GridFS (or disk fallback)
const uploadResource = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

function buildSystemHealth() {
  const mongoUp = db.isMongoConnected();
  const hasGemini = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const hasBrevo = Boolean((process.env.BREVO_API_KEY || '').trim() && (process.env.BREVO_SENDER_EMAIL || '').trim());
  const hasSmtp = Boolean((process.env.EMAIL_USER || '').trim() && (process.env.EMAIL_PASS || '').trim());

  return {
    status: 'online',
    isMongoConnected: mongoUp,
    databaseMode: mongoUp ? 'MongoDB Atlas Connected' : 'Local JSON Fallback',
    storageMode: mongoUp ? 'MongoDB GridFS (Persistent)' : 'Local Disk (/uploads)',
    aiEngine: hasGemini ? 'Gemini AI Active' : 'Smart Fallback Mode',
    emailService: hasBrevo ? 'Brevo API Active' : hasSmtp ? 'Gmail SMTP Fallback' : 'Email Not Configured',
    serverTime: new Date().toISOString()
  };
}

// 1. GET /api/admin/analytics
router.get('/analytics', async (req, res) => {
  try {
    const analytics = await db.getAdminAnalytics();
    res.json({
      ...analytics,
      systemHealth: buildSystemHealth()
    });
  } catch (err) {
    console.error('Admin analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch platform analytics' });
  }
});

// 2. User Directory Management
router.get('/users', async (req, res) => {
  try {
    const users = await db.getAllUsersWithMetrics();
    res.json({ users });
  } catch (err) {
    console.error('Fetch admin users error:', err);
    res.status(500).json({ error: 'Failed to fetch users directory' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const targetUser = await db.findUserById(id);
    if (targetUser && isAdminEmail(targetUser.email)) {
      return res.status(403).json({ error: 'Cannot delete the root administrator account.' });
    }
    await db.deleteUser(id);
    res.json({ message: 'User account deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// GET /api/admin/users/:id/progress (Admin inspection of student detailed progress)
router.get('/users/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.findUserById(id);
    if (!user) {
      return res.status(404).json({ error: 'Student account not found' });
    }

    const [sessions, noteResourceIds, resources] = await Promise.all([
      db.getUserSessions(id),
      db.getUserNoteResourceIds(id),
      db.getResources()
    ]);
    const careerFit = computeCareerFit({
      sessions,
      studyHistory: user.studyHistory || [],
      noteResourceIds,
      resources
    });
    
    // Categorize sessions
    const quizzes = sessions.filter(s => s.type === 'quiz');
    const interviews = sessions.filter(s => s.type === 'interview');
    const resumes = sessions.filter(s => s.type === 'resume');
    const stars = sessions.filter(s => s.type === 'star');

    const quizScores = quizzes.map(q => q.score).filter(s => typeof s === 'number');
    const interviewScores = interviews.map(i => i.score).filter(s => typeof s === 'number');
    const resumeScores = resumes.map(r => r.score).filter(s => typeof s === 'number');
    const allExamScores = [...quizScores, ...interviewScores];

    const avgQuizScore = quizScores.length 
      ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length) 
      : 0;
    const highestQuizScore = quizScores.length ? Math.max(...quizScores) : 0;

    const avgInterviewScore = interviewScores.length 
      ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length) 
      : 0;
    const highestInterviewScore = interviewScores.length ? Math.max(...interviewScores) : 0;

    const avgResumeScore = resumeScores.length 
      ? Math.round(resumeScores.reduce((a, b) => a + b, 0) / resumeScores.length) 
      : 0;

    const overallScore = allExamScores.length 
      ? Math.round(allExamScores.reduce((a, b) => a + b, 0) / allExamScores.length)
      : (avgResumeScore || 0);

    // Placement Readiness Assessment
    let readinessTier = 'Needs Practice';
    let readinessBadge = 'developing';
    if (overallScore >= 85) {
      readinessTier = 'Tier-1 Placement Ready 🚀';
      readinessBadge = 'elite';
    } else if (overallScore >= 70) {
      readinessTier = 'Placement Proficient ⭐';
      readinessBadge = 'proficient';
    } else if (overallScore >= 50) {
      readinessTier = 'Developing Competency 📈';
      readinessBadge = 'developing';
    } else {
      readinessTier = 'Early Stage Preparation 📚';
      readinessBadge = 'early';
    }

    // Chronological Score Timeline for trajectory chart
    const timeline = sessions
      .filter(s => typeof s.score === 'number' && s.score > 0)
      .map(s => ({
        id: s.id,
        title: s.title,
        type: s.type,
        score: s.score,
        date: s.timestamp ? new Date(s.timestamp).toLocaleDateString() : 'N/A',
        timestamp: s.timestamp
      }));

    // Strengths & Weaknesses analysis from actual evaluations
    const strengths = [];
    const improvements = [];
    interviews.forEach(inv => {
      if (inv.data?.evaluations) {
        Object.values(inv.data.evaluations).forEach(ev => {
          if (Array.isArray(ev.strengths)) strengths.push(...ev.strengths);
          if (Array.isArray(ev.improvements)) improvements.push(...ev.improvements);
        });
      }
    });

    res.json({
      student: {
        id: user.id || (user._id ? user._id.toString() : ''),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      },
      summary: {
        totalSessions: sessions.length,
        totalQuizzes: quizzes.length,
        avgQuizScore,
        highestQuizScore,
        totalInterviews: interviews.length,
        avgInterviewScore,
        highestInterviewScore,
        totalResumes: resumes.length,
        avgResumeScore,
        totalStars: stars.length,
        overallScore,
        readinessTier,
        readinessBadge
      },
      timeline,
      careerFit,
      insights: {
        keyStrengths: strengths.slice(0, 5),
        areasForImprovement: improvements.slice(0, 5)
      },
      sessions: [...sessions].reverse() // Newest first
    });
  } catch (err) {
    console.error('Fetch student progress error:', err);
    res.status(500).json({ error: 'Failed to fetch student progress details' });
  }
});

// 3. Resource Upload & Management
router.get('/resources', async (req, res) => {
  try {
    const resources = await db.getResources();
    res.json({ resources });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resources' });
  }
});

router.post('/resources', uploadResource.single('resourceFile'), async (req, res) => {
  try {
    const { title, description, subject } = req.body;
    if (!title || !req.file) {
      return res.status(400).json({ error: 'Title and resource file are required' });
    }

    let gridFsId = '';
    let fileUrl = '';
    const mimeType = req.file.mimetype || 'application/pdf';

    if (db.isMongoConnected()) {
      const ext = path.extname(req.file.originalname) || '.pdf';
      const storageName = `res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}${ext}`;
      gridFsId = (await db.saveResourceFile({
        buffer: req.file.buffer,
        filename: storageName,
        contentType: mimeType
      })) || '';
      fileUrl = '/api/resources/pending/download?inline=1';
    } else {
      const ext = path.extname(req.file.originalname) || '.pdf';
      const diskName = `res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, diskName), req.file.buffer);
      fileUrl = `/uploads/${diskName}`;
    }

    const resource = await db.createResource({
      title: title.trim(),
      description: description ? description.trim() : '',
      subject: subject ? subject.trim() : 'General',
      fileUrl,
      fileName: req.file.originalname,
      fileSize: req.file.size || 0,
      mimeType,
      gridFsId,
      uploadedBy: req.user.name || 'Admin'
    });
    res.status(201).json({ message: 'Resource uploaded successfully', resource });
  } catch (err) {
    console.error('Resource upload error:', err);
    res.status(500).json({ error: 'Failed to upload resource' });
  }
});

router.delete('/resources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resource = await db.getResourceById(id);
    if (resource?.gridFsId) {
      await db.deleteResourceFile(resource.gridFsId);
    }
    if (resource && resource.fileUrl && !resource.fileUrl.startsWith('/api/')) {
      const filename = path.basename(resource.fileUrl);
      const filePath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) { console.warn('Could not remove file from disk:', e); }
      }
    }
    await db.deleteResource(id);
    res.json({ message: 'Resource deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resource' });
  }
});

// 4. Platform Announcements
router.get('/announcements', async (req, res) => {
  try {
    const announcements = await db.getAnnouncements();
    res.json({ announcements });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

router.post('/announcements', async (req, res) => {
  try {
    const { title, message, type } = req.body;
    const check = validateStudyAnnouncement({ title, message });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }
    const allowedTypes = ['info', 'important', 'event'];
    const announcement = await db.createAnnouncement({
      title: title.trim(),
      message: message.trim(),
      type: allowedTypes.includes(type) ? type : 'info',
      createdBy: req.user.name || 'Admin'
    });
    res.status(201).json({ message: 'Announcement published', announcement });
  } catch (err) {
    console.error('Create announcement error:', err);
    res.status(500).json({ error: 'Failed to publish announcement' });
  }
});

router.delete('/announcements/:id', async (req, res) => {
  try {
    await db.deleteAnnouncement(req.params.id);
    res.json({ message: 'Announcement deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
});

export default router;
