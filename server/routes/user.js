import express from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { getActiveStreak, getWeeklyActivity } from '../utils/streak.js';
import { streamResourceFile } from '../utils/resourceStream.js';
import { computeCareerFit } from '../utils/careerFit.js';

const router = express.Router();

// Apply auth middleware to all user routes
router.use(authMiddleware);

function buildPersonalizedRoadmap(sessions = []) {
  const recommendations = [];
  const interviews = sessions.filter(s => s.type === 'interview');
  const quizzes = sessions.filter(s => s.type === 'quiz');
  const resumes = sessions.filter(s => s.type === 'resume');
  const stars = sessions.filter(s => s.type === 'star');

  // 1. Check Resume ATS gaps
  if (resumes.length === 0) {
    recommendations.push({
      id: 'resume-start',
      priority: 'high',
      title: 'Scan Your Resume for ATS Compatibility',
      reason: 'No resume scan recorded yet. Identify missing keywords and role-fit gaps before applying.',
      actionLabel: 'Open Resume ATS',
      targetTab: 'resume'
    });
  } else {
    const latestResume = resumes[resumes.length - 1];
    const missingSkills = latestResume?.data?.missingSkills || [];
    if (missingSkills.length > 0) {
      recommendations.push({
        id: 'resume-skills',
        priority: 'high',
        title: `Bridge Missing Skills: ${missingSkills.slice(0, 3).join(', ')}`,
        reason: `Your latest ATS scan (${latestResume.score || 0}%) flagged ${missingSkills.length} skill gap(s). Review guides in Study Hub or tailor your resume.`,
        actionLabel: 'Browse Study Hub',
        targetTab: 'study'
      });
    }
  }

  // 2. Check weakest quiz topic
  if (quizzes.length === 0) {
    recommendations.push({
      id: 'quiz-start',
      priority: 'medium',
      title: 'Benchmark Your Core Technical Knowledge',
      reason: 'Take a 5-question timed or untimed quiz to establish your topic baseline.',
      actionLabel: 'Take a Quiz',
      targetTab: 'quiz'
    });
  } else {
    const sortedQuizzes = [...quizzes]
      .filter(q => typeof q.score === 'number')
      .sort((a, b) => a.score - b.score);
    const weakestQuiz = sortedQuizzes[0];
    if (weakestQuiz && weakestQuiz.score < 75) {
      recommendations.push({
        id: 'quiz-weak',
        priority: 'high',
        title: `Strengthen ${weakestQuiz.data?.topic || weakestQuiz.title}`,
        reason: `Your recent quiz score was ${weakestQuiz.score}%. Retake a fresh set to push past 80%.`,
        actionLabel: 'Practice Quiz',
        targetTab: 'quiz'
      });
    }
  }

  // 3. Check Mock Interview & STAR readiness
  if (interviews.length === 0) {
    recommendations.push({
      id: 'interview-start',
      priority: 'medium',
      title: 'Complete Your First AI Mock Interview',
      reason: 'Practice speaking answers aloud and get STAR structure + exemplar feedback.',
      actionLabel: 'Start Interview',
      targetTab: 'interview'
    });
  } else {
    const sortedInterviews = [...interviews]
      .filter(i => typeof i.score === 'number')
      .sort((a, b) => a.score - b.score);
    const weakestInt = sortedInterviews[0];
    if (weakestInt && weakestInt.score < 75) {
      recommendations.push({
        id: 'interview-weak',
        priority: 'medium',
        title: `Improve Interview Depth (${weakestInt.data?.role || 'Target Role'})`,
        reason: `Lowest mock rating is ${weakestInt.score}%. Focus on metrics and structured storytelling.`,
        actionLabel: 'Practice Interview',
        targetTab: 'interview'
      });
    }
  }

  if (stars.length === 0 && recommendations.length < 3) {
    recommendations.push({
      id: 'star-start',
      priority: 'low',
      title: 'Craft a Polished Behavioral STAR Story',
      reason: 'Prepare at least one Situation-Task-Action-Result narrative for HR and leadership rounds.',
      actionLabel: 'Build STAR Story',
      targetTab: 'star'
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: 'keep-momentum',
      priority: 'low',
      title: 'Maintain Your Mastery & Cohort Rank',
      reason: 'Strong scores across modules! Challenge peers with a timed quiz or mock interview.',
      actionLabel: 'View Leaderboard',
      targetTab: 'compare'
    });
  }

  return recommendations.slice(0, 3);
}

// GET /api/user/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [sessions, announcements, resources, noteResourceIds] = await Promise.all([
      db.getUserSessions(req.user.id),
      db.getAnnouncements(),
      db.getResources(),
      db.getUserNoteResourceIds(req.user.id)
    ]);
    const userForStreak = req.user;
    const practiceStreakDays = getActiveStreak(userForStreak, sessions);
    const weeklyActivity = getWeeklyActivity(userForStreak, sessions);
    const roadmap = buildPersonalizedRoadmap(sessions);
    const careerFit = computeCareerFit({
      sessions,
      studyHistory: userForStreak.studyHistory || [],
      noteResourceIds,
      resources
    });
    
    const interviews = sessions.filter(s => s.type === 'interview');
    const quizzes = sessions.filter(s => s.type === 'quiz');
    const resumeReviews = sessions.filter(s => s.type === 'resume');
    const starStories = sessions.filter(s => s.type === 'star');

    const totalInterviews = interviews.length;
    const totalQuizzes = quizzes.length;
    
    const interviewScores = interviews.map(i => i.score).filter(s => typeof s === 'number');
    const avgInterviewScore = interviewScores.length > 0 
      ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length) 
      : 0;

    const quizScores = quizzes.map(q => q.score).filter(s => typeof s === 'number');
    const avgQuizScore = quizScores.length > 0
      ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
      : 0;

    res.json({
      metrics: {
        totalInterviews,
        totalQuizzes,
        totalResumes: resumeReviews.length,
        totalStarStories: starStories.length,
        avgInterviewScore,
        avgQuizScore,
        practiceStreakDays
      },
      recentSessions: sessions.slice(-10).reverse(),
      weeklyActivity,
      roadmap,
      careerFit,
      announcements: (announcements || []).slice(0, 5)
    });
  } catch (err) {
    console.error('Dashboard route error:', err);
    res.status(500).json({ error: 'Failed to fetch user dashboard metrics' });
  }
});

// GET /api/user/performance-compare (Student Peer Performance & Leaderboard Comparison)
router.get('/performance-compare', async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const allUsers = await db.getAllUsers();
    const allSessions = await db.getAllSessions();

    // Filter out root admin account
    const students = allUsers.filter(u => 
      u.email?.toLowerCase() !== 'hiral2005gajjar@gmail.com' && u.role !== 'admin'
    );

    // Compute metrics for all students
    const studentStats = students.map(u => {
      const uId = u.id || (u._id ? u._id.toString() : '');
      const uSessions = allSessions.filter(s => s.userId === uId);
      const quizzes = uSessions.filter(s => s.type === 'quiz');
      const interviews = uSessions.filter(s => s.type === 'interview');

      const quizScores = quizzes.map(q => q.score).filter(s => typeof s === 'number');
      const interviewScores = interviews.map(i => i.score).filter(s => typeof s === 'number');
      const examScores = [...quizScores, ...interviewScores];

      const avgQuizScore = quizScores.length 
        ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length) 
        : 0;
      const avgInterviewScore = interviewScores.length 
        ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length) 
        : 0;
      const overallAvgScore = examScores.length 
        ? Math.round(examScores.reduce((a, b) => a + b, 0) / examScores.length) 
        : 0;

      return {
        id: uId,
        name: u.name || 'Student Candidate',
        email: u.email,
        totalExams: quizzes.length + interviews.length,
        totalQuizzes: quizzes.length,
        totalInterviews: interviews.length,
        avgQuizScore,
        avgInterviewScore,
        overallAvgScore,
        sessionsCount: uSessions.length,
        practiceStreak: getActiveStreak(u, uSessions)
      };
    });

    // Global cohort stats
    const studentIds = new Set(students.map(u => u.id || (u._id ? u._id.toString() : '')));
    const studentSessions = allSessions.filter(s => studentIds.has(s.userId));
    const allQuizzes = studentSessions.filter(s => s.type === 'quiz');
    const allInterviews = studentSessions.filter(s => s.type === 'interview');
    
    const allQuizScores = allQuizzes.map(q => q.score).filter(s => typeof s === 'number');
    const allInterviewScores = allInterviews.map(i => i.score).filter(s => typeof s === 'number');
    const allExamScores = [...allQuizScores, ...allInterviewScores];

    const cohortAvgQuiz = allQuizScores.length 
      ? Math.round(allQuizScores.reduce((a, b) => a + b, 0) / allQuizScores.length) 
      : 72;
    const cohortAvgInterview = allInterviewScores.length 
      ? Math.round(allInterviewScores.reduce((a, b) => a + b, 0) / allInterviewScores.length) 
      : 80;
    const cohortAvgExam = allExamScores.length 
      ? Math.round(allExamScores.reduce((a, b) => a + b, 0) / allExamScores.length) 
      : 76;

    // Leaderboard Ranking
    // Sort students by: overallAvgScore desc, then totalExams desc
    const rankedStudents = [...studentStats].sort((a, b) => {
      if (b.overallAvgScore !== a.overallAvgScore) {
        return b.overallAvgScore - a.overallAvgScore;
      }
      return b.totalExams - a.totalExams;
    });

    let currentUserRank = 1;
    const leaderboard = rankedStudents.map((s, idx) => {
      const rank = idx + 1;
      const isCurrentUser = s.id === currentUserId;
      if (isCurrentUser) currentUserRank = rank;

      let badge = 'Active Learner 📚';
      if (rank === 1) badge = 'Top Ranker 🏆';
      else if (rank === 2) badge = 'Elite Scholar 🥈';
      else if (rank === 3) badge = 'Bronze Star 🥉';
      else if (s.overallAvgScore >= 85) badge = 'Mastery Level ⚡';
      else if (s.overallAvgScore >= 70) badge = 'High Achiever 🚀';

      return {
        rank,
        id: s.id,
        name: isCurrentUser ? `${s.name} (You)` : s.name,
        isCurrentUser,
        totalExams: s.totalExams,
        totalQuizzes: s.totalQuizzes,
        totalInterviews: s.totalInterviews,
        avgQuizScore: s.avgQuizScore,
        avgInterviewScore: s.avgInterviewScore,
        overallAvgScore: s.overallAvgScore,
        practiceStreak: s.practiceStreak,
        badge
      };
    });

    const totalStudents = studentStats.length || 1;
    // Calculate Percentile (e.g. Top 10% = 90th percentile)
    const percentile = totalStudents > 1 
      ? Math.max(5, Math.min(99, Math.round(((totalStudents - currentUserRank + 0.5) / totalStudents) * 100))) 
      : 95;

    const currentUserStat = studentStats.find(s => s.id === currentUserId) || {
      totalExams: 0,
      totalQuizzes: 0,
      totalInterviews: 0,
      avgQuizScore: 0,
      avgInterviewScore: 0,
      overallAvgScore: 0,
      practiceStreak: 0
    };

    // Domain / Subject Breakdown Comparison (only subjects the current user has actually scored in)
    const extractSessionSubject = (s) => {
      if (s?.data?.topic && typeof s.data.topic === 'string' && s.data.topic.trim()) {
        return s.data.topic.trim();
      }
      if (s?.data?.role && typeof s.data.role === 'string' && s.data.role.trim()) {
        return s.data.role.trim();
      }
      const title = (s?.title || '').trim();
      if (!title) return '';
      if (s?.type === 'quiz') {
        return title.replace(/\s+Technical Quiz$/i, '').trim();
      }
      if (s?.type === 'interview') {
        return title.replace(/\s*\([^)]*\)\s*-\s*.*$/i, '').trim();
      }
      return '';
    };

    const scoredStudentExams = studentSessions.filter(
      (s) => (s.type === 'quiz' || s.type === 'interview') && typeof s.score === 'number'
    );

    const subjectGroups = new Map();
    for (const s of scoredStudentExams) {
      const subjectLabel = extractSessionSubject(s);
      if (!subjectLabel) continue;
      const key = subjectLabel.toLowerCase();
      if (!subjectGroups.has(key)) {
        subjectGroups.set(key, {
          topic: subjectLabel,
          cohortScores: [],
          userScores: []
        });
      }
      const group = subjectGroups.get(key);
      group.cohortScores.push(s.score);
      if (s.userId === currentUserId) {
        group.userScores.push(s.score);
      }
    }

    const domainComparison = Array.from(subjectGroups.values())
      .filter((g) => g.userScores.length > 0)
      .map((g) => {
        const userAvg = Math.round(
          g.userScores.reduce((a, b) => a + b, 0) / g.userScores.length
        );
        const cohortAvg = Math.round(
          g.cohortScores.reduce((a, b) => a + b, 0) / g.cohortScores.length
        );
        return {
          topic: g.topic,
          userScore: userAvg,
          cohortScore: cohortAvg,
          userAttempts: g.userScores.length,
          cohortAttempts: g.cohortScores.length
        };
      })
      .sort((a, b) => b.userScore - a.userScore || b.userAttempts - a.userAttempts);

    res.json({
      userMetrics: {
        rank: currentUserRank,
        totalStudents,
        percentile,
        totalExams: currentUserStat.totalExams,
        totalQuizzes: currentUserStat.totalQuizzes,
        totalInterviews: currentUserStat.totalInterviews,
        avgQuizScore: currentUserStat.avgQuizScore,
        avgInterviewScore: currentUserStat.avgInterviewScore,
        overallAvgScore: currentUserStat.overallAvgScore,
        practiceStreak: currentUserStat.practiceStreak
      },
      cohortMetrics: {
        totalStudents,
        avgQuizScore: cohortAvgQuiz,
        avgInterviewScore: cohortAvgInterview,
        overallAvgScore: cohortAvgExam,
        totalExams: allExamScores.length
      },
      domainComparison,
      leaderboard
    });
  } catch (err) {
    console.error('Performance compare route error:', err);
    res.status(500).json({ error: 'Failed to generate performance comparison' });
  }
});

// POST /api/user/save-session
router.post('/save-session', async (req, res) => {
  try {
    const { type, title, score, data } = req.body;
    
    if (!type || !title) {
      return res.status(400).json({ error: 'Session type and title are required' });
    }

    const saved = await db.saveSession({
      userId: req.user.id,
      type,
      title,
      score: score || 0,
      data: data || {}
    });

    await db.recordUserActivity(req.user.id);

    res.status(201).json({ message: 'Session saved successfully', session: saved });
  } catch (err) {
    console.error('Save session error:', err);
    res.status(500).json({ error: 'Failed to save practice session' });
  }
});

// GET /api/user/resources (Student Study Hub)
router.get('/resources', async (req, res) => {
  try {
    const resources = await db.getResources();
    res.json({ resources });
  } catch (err) {
    console.error('Fetch student resources error:', err);
    res.status(500).json({ error: 'Failed to fetch learning resources' });
  }
});

// GET /api/user/resources/:id/download
router.get('/resources/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    const resource = await db.getResourceById(id);
    if (!resource) {
      return res.status(404).json({ error: 'Study material not found' });
    }
    streamResourceFile(resource, res, { inline: req.query.inline === '1' });
  } catch (err) {
    console.error('Download resource error:', err);
    res.status(500).json({ error: 'Failed to download study guide' });
  }
});

// POST /api/user/resources/:id/study (Track Study Hub guide opens for Career Fit)
router.post('/resources/:id/study', async (req, res) => {
  try {
    const resource = await db.getResourceById(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: 'Study material not found' });
    }
    await Promise.all([
      db.recordResourceStudy(req.user.id, resource),
      db.recordUserActivity(req.user.id)
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Record study view error:', err);
    res.status(500).json({ error: 'Failed to record study activity' });
  }
});

// GET /api/user/resources/:id/note
router.get('/resources/:id/note', async (req, res) => {
  try {
    const content = await db.getUserNote(req.user.id, req.params.id);
    res.json({ content });
  } catch (err) {
    console.error('Fetch study note error:', err);
    res.status(500).json({ error: 'Failed to fetch study note' });
  }
});

// PUT /api/user/resources/:id/note
router.put('/resources/:id/note', async (req, res) => {
  try {
    const { content } = req.body;
    const saved = await db.saveUserNote(req.user.id, req.params.id, content || '');
    res.json({ message: 'Note synced to your account', content: saved });
  } catch (err) {
    console.error('Save study note error:', err);
    res.status(500).json({ error: 'Failed to save study note' });
  }
});

// GET /api/user/announcements
router.get('/announcements', async (req, res) => {
  try {
    const announcements = await db.getAnnouncements();
    res.json({ announcements: announcements.slice(0, 5) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

export default router;
