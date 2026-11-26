const express = require('express');
const db = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

const router = express.Router();

function computeUserAnalytics(userId) {
  const user = db.prepare(
    'SELECT id, name, email, role, course_of_study, year, goal, interests, favorite_subjects, work_style, strengths, weaknesses, ats_score, xp, streak, created_at FROM users WHERE id = ?'
  ).get(userId);
  if (!user) return null;

  const quizzes = db.prepare(
    'SELECT id, video_id, video_title, module, score, total, percentage, completed_at FROM quiz_results WHERE user_id = ? ORDER BY completed_at DESC'
  ).all(userId);

  const interviews = db.prepare(
    'SELECT id, mode, question, score, technical_accuracy, confidence, communication, completed_at FROM interview_results WHERE user_id = ? ORDER BY completed_at DESC'
  ).all(userId);

  const applications = db.prepare(
    'SELECT job_id, match_score, status, applied_at FROM applications WHERE user_id = ?'
  ).all(userId);

  // Best score per video
  const bestQuizByVideo = {};
  for (const q of quizzes) {
    if (!bestQuizByVideo[q.video_id] || q.percentage > bestQuizByVideo[q.video_id]) {
      bestQuizByVideo[q.video_id] = q.percentage;
    }
  }
  const bestScores = Object.values(bestQuizByVideo);
  const avgQuiz = bestScores.length > 0
    ? Math.round(bestScores.reduce((a, b) => a + b, 0) / bestScores.length)
    : null;

  // Interview averages by category
  const avg = (arr) => (arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);

  const avgInterviewOverall = avg(interviews.map((i) => i.score));
  const avgTechAccuracy = avg(interviews.map((i) => i.technical_accuracy));
  const avgConfidence = avg(interviews.map((i) => i.confidence));
  const avgCommunication = avg(interviews.map((i) => i.communication));

  const codingInterviews = interviews.filter((i) => i.mode === 'Coding' || i.mode === 'System Design');
  const hrInterviews = interviews.filter((i) => i.mode === 'HR');
  const techInterviews = interviews.filter((i) => i.mode === 'Technical');

  const problemSolvingScore = avg(codingInterviews.map((i) => i.score)) ?? avgTechAccuracy ?? 0;
  const domainMasteryScore = avgQuiz ?? avg(techInterviews.map((i) => i.technical_accuracy)) ?? 0;
  const communicationScore = avgCommunication ?? avg(hrInterviews.map((i) => i.communication)) ?? 0;
  const confidenceScore = avgConfidence ?? 0;
  const resumeScore = user.ats_score ?? 0;
  const interviewReadinessScore = avgInterviewOverall ?? 0;

  const hasAnyAssessment = bestScores.length > 0 || interviews.length > 0 || user.ats_score !== null;

  // Weighted Placement Readiness Score — starts as null until user completes at least 1 quiz, interview, or ATS check
  let placementReadiness = null;
  if (hasAnyAssessment) {
    const components = [];
    if (avgQuiz !== null) components.push({ val: avgQuiz, weight: 0.35 });
    if (avgInterviewOverall !== null) components.push({ val: avgInterviewOverall, weight: 0.40 });
    if (user.ats_score !== null) components.push({ val: user.ats_score, weight: 0.25 });
    const totalWeight = components.reduce((acc, c) => acc + c.weight, 0);
    placementReadiness = Math.round(
      components.reduce((acc, c) => acc + c.val * (c.weight / totalWeight), 0)
    );
  }

  const competencyRadar = [
    { subject: 'Domain Mastery', score: domainMasteryScore, fullMark: 100 },
    { subject: 'Problem Solving', score: problemSolvingScore, fullMark: 100 },
    { subject: 'Communication', score: communicationScore, fullMark: 100 },
    { subject: 'ATS Resume', score: resumeScore, fullMark: 100 },
    { subject: 'Interview Depth', score: interviewReadinessScore, fullMark: 100 },
    { subject: 'Delivery & Poise', score: confidenceScore, fullMark: 100 },
  ];

  // Auto-derived checklist state from real backend actions
  const checklist = [
    {
      id: 'quiz',
      title: 'Complete at least 1 Lecture MCQ Assessment',
      completed: bestScores.length > 0,
      xp: 75,
      detail: bestScores.length > 0 ? `${bestScores.length} lecture(s) assessed • Avg ${avgQuiz}%` : 'Pending'
    },
    {
      id: 'interview',
      title: 'Complete a Mock Interview Evaluation',
      completed: interviews.length > 0,
      xp: 100,
      detail: interviews.length > 0 ? `${interviews.length} session(s) • Avg ${avgInterviewOverall}%` : 'Pending'
    },
    {
      id: 'resume',
      title: 'Run an ATS Audit on Your Resume',
      completed: user.ats_score !== null,
      xp: 75,
      detail: user.ats_score !== null ? `Latest ATS Score: ${user.ats_score}/100` : 'Pending'
    },
    {
      id: 'apply',
      title: 'Apply to a Placement Role',
      completed: applications.length > 0,
      xp: 50,
      detail: applications.length > 0 ? `${applications.length} application(s) submitted` : 'Pending'
    }
  ];

  return {
    user,
    analytics: {
      placementReadiness,
      hasAnyAssessment,
      avgQuiz,
      avgInterviewOverall,
      quizzesCompleted: bestScores.length,
      interviewsCompleted: interviews.length,
      bestQuizByVideo,
      recentInterviews: interviews.slice(0, 6),
      competencyRadar,
      checklist,
      appliedJobIds: applications.map((a) => a.job_id),
    }
  };
}

// GET /api/users/me
router.get('/me', requireAuth, (req, res) => {
  const payload = computeUserAnalytics(req.userId);
  if (!payload) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json(payload);
});

// PUT /api/users/me
router.put('/me', requireAuth, (req, res) => {
  const {
    course_of_study = null,
    year = null,
    goal = null,
    interests = null,
    favorite_subjects = null,
    work_style = null,
    strengths = null,
    weaknesses = null,
    ats_score = null,
  } = req.body;

  db.prepare(`
    UPDATE users SET
      course_of_study = COALESCE(?, course_of_study),
      year = COALESCE(?, year),
      goal = COALESCE(?, goal),
      interests = COALESCE(?, interests),
      favorite_subjects = COALESCE(?, favorite_subjects),
      work_style = COALESCE(?, work_style),
      strengths = COALESCE(?, strengths),
      weaknesses = COALESCE(?, weaknesses),
      ats_score = COALESCE(?, ats_score)
    WHERE id = ?
  `).run(course_of_study, year, goal, interests, favorite_subjects, work_style, strengths, weaknesses, ats_score, req.userId);

  if (ats_score !== null) {
    db.prepare('UPDATE users SET xp = xp + 50 WHERE id = ?').run(req.userId);
  }

  res.json(computeUserAnalytics(req.userId));
});

// POST /api/users/me/quiz-result — persists every lecture MCQ assessment & updates XP + competency radar
router.post('/me/quiz-result', requireAuth, (req, res) => {
  const { videoId, videoTitle, module = 'Circuit Analysis', score, total } = req.body;
  if (!videoId || typeof score !== 'number' || typeof total !== 'number' || total <= 0) {
    return res.status(400).json({ error: 'Valid videoId, score, and total are required.' });
  }

  const percentage = Math.round((score / total) * 100);
  db.prepare(
    'INSERT INTO quiz_results (user_id, video_id, video_title, module, score, total, percentage) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(req.userId, videoId, videoTitle || 'Lecture Assessment', module, score, total, percentage);

  const earnedXp = percentage >= 60 ? score * 25 : 15;
  db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(earnedXp, req.userId);

  res.status(201).json(computeUserAnalytics(req.userId));
});

// POST /api/users/me/interview-result — persists every mock interview & updates XP + competency radar
router.post('/me/interview-result', requireAuth, (req, res) => {
  const { mode, question, score, technicalAccuracy, confidence, communication } = req.body;
  if (!mode || typeof score !== 'number') {
    return res.status(400).json({ error: 'Valid interview mode and score are required.' });
  }

  db.prepare(
    'INSERT INTO interview_results (user_id, mode, question, score, technical_accuracy, confidence, communication) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    req.userId,
    mode,
    question || '',
    Math.round(score),
    Math.round(technicalAccuracy ?? score),
    Math.round(confidence ?? score),
    Math.round(communication ?? score)
  );

  const earnedXp = score >= 60 ? 60 : 20;
  db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(earnedXp, req.userId);

  res.status(201).json(computeUserAnalytics(req.userId));
});

// GET /api/users/cohort — Staff-only overview of all students' progress, quiz averages, and interview readiness
router.get('/cohort', requireAuth, requireStaff, (req, res) => {
  const students = db.prepare(
    "SELECT id, name, email, course_of_study, year, goal, ats_score, xp, created_at FROM users WHERE role = 'student' ORDER BY xp DESC"
  ).all();

  const enriched = students.map((s) => {
    const qRow = db.prepare('SELECT COUNT(DISTINCT video_id) as count, ROUND(AVG(percentage)) as avgQuiz FROM quiz_results WHERE user_id = ?').get(s.id);
    const iRow = db.prepare('SELECT COUNT(*) as count, ROUND(AVG(score)) as avgInt FROM interview_results WHERE user_id = ?').get(s.id);
    const aRow = db.prepare('SELECT COUNT(*) as count FROM applications WHERE user_id = ?').get(s.id);
    return {
      ...s,
      quizzesCompleted: qRow?.count || 0,
      avgQuizScore: qRow?.avgQuiz ?? null,
      interviewsCompleted: iRow?.count || 0,
      avgInterviewScore: iRow?.avgInt ?? null,
      applicationsCount: aRow?.count || 0,
    };
  });

  res.json({ students: enriched });
});

module.exports = router;
