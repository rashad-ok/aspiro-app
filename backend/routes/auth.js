const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

router.post('/signup', async (req, res) => {
  const { name, email, password, role = 'student', staffCode = '' } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are all required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedRole = role === 'staff' ? 'staff' : 'student';
  if (normalizedRole === 'staff') {
    const expectedCode = process.env.STAFF_ACCESS_CODE || 'ASPIRO-STAFF-2026';
    if (staffCode.trim() !== expectedCode) {
      return res.status(403).json({ error: 'Invalid Staff Access Code. Contact your department administrator or sign up as a Student.' });
    }
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), email.toLowerCase().trim(), passwordHash, normalizedRole);

  const userId = Number(result.lastInsertRowid);
  const token = jwt.sign({ userId, role: normalizedRole }, process.env.JWT_SECRET, { expiresIn: '30d' });

  res.status(201).json({
    token,
    user: { id: userId, name: name.trim(), email: email.toLowerCase().trim(), role: normalizedRole, xp: 0, streak: 1 },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const userRole = user.role || 'student';
  const token = jwt.sign({ userId: user.id, role: userRole }, process.env.JWT_SECRET, { expiresIn: '30d' });

  const { password_hash, ...safeUser } = user;
  res.json({
    token,
    user: { ...safeUser, role: userRole },
  });
});

module.exports = router;
