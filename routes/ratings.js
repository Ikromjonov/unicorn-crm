const express = require('express');
const { getDb } = require('../database/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Add rating
router.post('/', authMiddleware, roleMiddleware('admin', 'mentor'), (req, res) => {
  try {
    const { student_id, category, score, comment } = req.body;
    if (!student_id || !category || score == null) return res.status(400).json({ error: 'Required fields missing' });
    const db = getDb();
    db.prepare('INSERT INTO ratings (student_id, mentor_id, category, score, comment) VALUES (?, ?, ?, ?, ?)').run(student_id, req.user.id, category, score, comment);

    // Update total score
    const avg = db.prepare('SELECT ROUND(AVG(score)) as avg_score FROM ratings WHERE student_id = ?').get(student_id);
    db.prepare('UPDATE students SET total_score = ? WHERE user_id = ?').run(avg.avg_score || 0, student_id);

    const io = req.app.get('io');
    if (io) io.emit('rating_update', { student_id, category, score });

    res.json({ message: 'Rating added' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get ratings
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { student_id } = req.query;
    const id = req.user.role === 'student' ? req.user.id : (student_id || null);
    let ratings;
    if (id) {
      ratings = db.prepare(`SELECT r.*, u.full_name as mentor_name FROM ratings r LEFT JOIN users u ON r.mentor_id = u.id WHERE r.student_id = ? ORDER BY r.created_at DESC`).all(id);
    } else {
      ratings = db.prepare(`SELECT r.*, u.full_name as student_name, m.full_name as mentor_name FROM ratings r JOIN users u ON r.student_id = u.id LEFT JOIN users m ON r.mentor_id = m.id ORDER BY r.created_at DESC LIMIT 100`).all();
    }
    res.json({ ratings });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Leaderboard
router.get('/leaderboard', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const leaderboard = db.prepare(`
      SELECT u.id, u.full_name, u.avatar, s.university, s.total_score, s.level,
        (SELECT COUNT(*) FROM achievements WHERE user_id = u.id) as achievement_count,
        (SELECT ROUND(AVG(score)) FROM ratings WHERE student_id = u.id) as avg_rating
      FROM users u
      JOIN students s ON u.id = s.user_id
      WHERE u.status = 'active' AND u.role = 'student'
      ORDER BY s.total_score DESC
      LIMIT 50
    `).all();
    res.json({ leaderboard });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
