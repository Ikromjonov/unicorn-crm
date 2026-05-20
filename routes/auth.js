const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../database/database');
const { generateToken, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Login
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.status === 'blocked') return res.status(403).json({ error: 'Account blocked' });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = generateToken(user);

    db.prepare('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)').run(user.id, 'login', 'User logged in');

    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Register
router.post('/register', (req, res) => {
  try {
    const { username, email, password, full_name, role = 'student' } = req.body;
    if (!username || !email || !password || !full_name) return res.status(400).json({ error: 'All fields required' });

    const db = getDb();
    const exists = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (exists) return res.status(409).json({ error: 'User already exists' });

    const hashed = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, email, password, full_name, role, status) VALUES (?, ?, ?, ?, ?, ?)').run(username, email, hashed, full_name, role, role === 'admin' ? 'active' : 'pending');

    if (role === 'student') {
      db.prepare('INSERT INTO students (user_id) VALUES (?)').run(result.lastInsertRowid);
    } else if (role === 'mentor') {
      db.prepare('INSERT INTO mentors (user_id) VALUES (?)').run(result.lastInsertRowid);
    }

    db.prepare('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)').run(1, 'New Registration', `${full_name} registered as ${role}`, 'info');

    res.status(201).json({ message: 'Registered successfully. Awaiting approval.' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get current user
router.get('/me', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT id, username, email, full_name, role, avatar, phone, status, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let profile = {};
    if (user.role === 'student') {
      profile = db.prepare('SELECT * FROM students WHERE user_id = ?').get(user.id) || {};
    } else if (user.role === 'mentor') {
      profile = db.prepare('SELECT * FROM mentors WHERE user_id = ?').get(user.id) || {};
    }

    res.json({ ...user, profile });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
