const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../database/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all users (admin)
router.get('/', authMiddleware, roleMiddleware('admin'), (req, res) => {
  try {
    const db = getDb();
    const { role, status, search, page = 1, limit = 20 } = req.query;
    let query = 'SELECT id, username, email, full_name, role, avatar, phone, status, created_at FROM users WHERE 1=1';
    const params = [];
    if (role) { query += ' AND role = ?'; params.push(role); }
    if (status) { query += ' AND status = ?'; params.push(status); }
    if (search) { query += ' AND (full_name LIKE ? OR username LIKE ? OR email LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    
    const countQ = query.replace('SELECT id, username, email, full_name, role, avatar, phone, status, created_at', 'SELECT COUNT(*) as total');
    const total = db.prepare(countQ).get(...params).total;

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), (Number(page) - 1) * Number(limit));

    const users = db.prepare(query).all(...params);
    res.json({ users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Approve/Block user
router.patch('/:id/status', authMiddleware, roleMiddleware('admin'), (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'pending', 'blocked'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const db = getDb();
    db.prepare('UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
    db.prepare('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)').run(req.params.id, 'Account Update', `Your account has been ${status}`, status === 'active' ? 'success' : 'warning');
    res.json({ message: `User ${status}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Update profile
router.put('/profile', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { full_name, phone, university, skills, technologies, github, portfolio, bio, specialization, experience_years } = req.body;
    
    if (full_name) db.prepare('UPDATE users SET full_name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(full_name, phone || null, req.user.id);
    
    if (req.user.role === 'student') {
      db.prepare('UPDATE students SET university = ?, skills = ?, technologies = ?, github = ?, portfolio = ?, bio = ? WHERE user_id = ?')
        .run(university, JSON.stringify(skills || []), JSON.stringify(technologies || []), github, portfolio, bio, req.user.id);
    } else if (req.user.role === 'mentor') {
      db.prepare('UPDATE mentors SET specialization = ?, experience_years = ?, bio = ? WHERE user_id = ?')
        .run(specialization, experience_years, bio, req.user.id);
    }
    res.json({ message: 'Profile updated' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete user (admin)
router.delete('/:id', authMiddleware, roleMiddleware('admin'), (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM users WHERE id = ? AND role != ?').run(req.params.id, 'admin');
    res.json({ message: 'User deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
