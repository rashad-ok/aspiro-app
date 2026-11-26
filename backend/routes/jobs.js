const express = require('express');
const db = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

const router = express.Router();

// GET /api/jobs — accessible to both students & staff
router.get('/', requireAuth, (req, res) => {
  const jobs = db.prepare(`
    SELECT j.*, u.name as posted_by_name,
      (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) as applicant_count,
      (SELECT status FROM applications a WHERE a.job_id = j.id AND a.user_id = ?) as my_status,
      (SELECT staff_note FROM applications a WHERE a.job_id = j.id AND a.user_id = ?) as my_note
    FROM jobs j
    LEFT JOIN users u ON j.posted_by = u.id
    ORDER BY j.created_at DESC
  `).all(req.userId, req.userId);

  const parsed = jobs.map((job) => ({
    ...job,
    required_skills: job.required_skills ? JSON.parse(job.required_skills) : [],
  }));
  res.json(parsed);
});

// POST /api/jobs — Staff ONLY can post placement roles
router.post('/', requireAuth, requireStaff, (req, res) => {
  const { company, role, location, salary, required_skills } = req.body;

  if (!company || !role) {
    return res.status(400).json({ error: 'Company and role are required.' });
  }

  const result = db.prepare(
    'INSERT INTO jobs (posted_by, company, role, location, salary, required_skills) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    req.userId,
    company.trim(),
    role.trim(),
    (location || 'Remote').trim(),
    (salary || 'Not disclosed').trim(),
    JSON.stringify(required_skills || [])
  );

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...job, required_skills: JSON.parse(job.required_skills), applicant_count: 0 });
});

// DELETE /api/jobs/:id — Staff ONLY can remove a job posting
router.delete('/:id', requireAuth, requireStaff, (req, res) => {
  db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

// POST /api/jobs/:id/apply — Students apply to a job
router.post('/:id/apply', requireAuth, (req, res) => {
  const jobId = Number(req.params.id);
  const { matchScore = 80 } = req.body;

  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job posting not found.' });
  }

  const existing = db.prepare('SELECT id FROM applications WHERE user_id = ? AND job_id = ?').get(req.userId, jobId);
  if (existing) {
    return res.status(409).json({ error: 'You have already applied to this role.' });
  }

  db.prepare('INSERT INTO applications (user_id, job_id, match_score, status) VALUES (?, ?, ?, ?)').run(req.userId, jobId, matchScore, 'Applied');
  db.prepare('UPDATE users SET xp = xp + 50 WHERE id = ?').run(req.userId);

  res.status(201).json({ applied: true, jobId });
});

// GET /api/jobs/:id/applicants — Staff ONLY can view student applicants
router.get('/:id/applicants', requireAuth, requireStaff, (req, res) => {
  const rows = db.prepare(`
    SELECT a.id, a.match_score, a.status, a.staff_note, a.applied_at,
           u.id as student_id, u.name, u.email, u.course_of_study, u.ats_score, u.xp
    FROM applications a
    JOIN users u ON a.user_id = u.id
    WHERE a.job_id = ?
    ORDER BY a.applied_at DESC
  `).all(req.params.id);

  res.json({ applicants: rows });
});

// PATCH /api/jobs/:id/applicants/:appId — Staff updates applicant decision (Shortlisted / Interview Scheduled / Selected / Rejected)
router.patch('/:id/applicants/:appId', requireAuth, requireStaff, (req, res) => {
  const { status, staffNote = '' } = req.body;
  const allowed = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  db.prepare('UPDATE applications SET status = ?, staff_note = ? WHERE id = ? AND job_id = ?').run(
    status,
    staffNote.trim() || null,
    Number(req.params.appId),
    Number(req.params.id)
  );

  res.json({ updated: true, status, staff_note: staffNote.trim() || null });
});

module.exports = router;
