const express = require('express');
const { getDb } = require('../database/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Send feedback
router.post('/', authMiddleware, (req, res) => {
  try {
    const { to_user_id, type = 'general', message } = req.body;
    if (!to_user_id || !message) return res.status(400).json({ error: 'Recipient and message required' });
    const db = getDb();
    db.prepare('INSERT INTO feedbacks (from_user_id, to_user_id, type, message) VALUES (?, ?, ?, ?)').run(req.user.id, to_user_id, type, message);
    db.prepare('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)').run(to_user_id, 'New Feedback', `${req.user.full_name} sent you feedback`, 'info');

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${to_user_id}`).emit('new_feedback', { from: req.user.full_name, type, message });
      io.to(`user_${to_user_id}`).emit('notification', { title: 'New Feedback', message: `${req.user.full_name} sent you feedback` });
    }

    res.json({ message: 'Feedback sent' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get feedbacks
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const feedbacks = db.prepare(`
      SELECT f.*, sender.full_name as from_name, sender.avatar as from_avatar, receiver.full_name as to_name
      FROM feedbacks f
      JOIN users sender ON f.from_user_id = sender.id
      JOIN users receiver ON f.to_user_id = receiver.id
      WHERE f.to_user_id = ? OR f.from_user_id = ?
      ORDER BY f.created_at DESC LIMIT 50
    `).all(req.user.id, req.user.id);
    res.json({ feedbacks });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
